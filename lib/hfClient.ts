import OpenAI from "openai";
import { Buffer } from "node:buffer";
import { ocrTaskSchema, type OCRTaskInput } from "@/lib/schemas";

export type ModelSize = OCRTaskInput["modelSize"];

type ModelPreset = {
  base_size: number;
  image_size: number;
  crop_mode?: boolean;
  gpt_mode?: boolean;
};

export const MODEL_PRESETS: Record<ModelSize, ModelPreset> = {
  Tiny: { base_size: 512, image_size: 448 },
  Small: { base_size: 768, image_size: 512 },
  Base: { base_size: 896, image_size: 576 },
  Large: { base_size: 1152, image_size: 640 },
  Gundam: { base_size: 1024, image_size: 640, crop_mode: true },
};

export type OcrResult = {
  text: string;
  markdown?: string;
  annotatedImage?: string | null;
};

const HF_ROUTER_BASE_URL = process.env.HF_ROUTER_BASE_URL ?? "https://router.huggingface.co/v1";
const HF_DEEPSEEK_MODEL = process.env.HF_DEEPSEEK_MODEL ?? "deepseek-ai/DeepSeek-OCR:novita";

let hfRouterClient: OpenAI | null = null;

function getHfRouterClient() {
  const apiKey = process.env.HUGGINGFACE_API_TOKEN;
  if (!apiKey) {
    throw new Error("HUGGINGFACE_API_TOKEN is not configured");
  }
  if (!hfRouterClient) {
    hfRouterClient = new OpenAI({
      apiKey,
      baseURL: HF_ROUTER_BASE_URL,
    });
  }
  return hfRouterClient;
}

export async function runDeepSeekOcr(input: {
  file: File;
  taskType: OCRTaskInput["taskType"];
  modelSize: ModelSize;
}): Promise<OcrResult> {
  const { modelSize, taskType } = ocrTaskSchema.pick({ modelSize: true, taskType: true }).parse({
    modelSize: input.modelSize,
    taskType: input.taskType,
  });

  const client = getHfRouterClient();
  const prompt = buildPrompt(taskType, modelSize);
  const imageDataUrl = await fileToDataUrl(input.file);

  const completion = await client.chat.completions.create({
    model: HF_DEEPSEEK_MODEL,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: prompt,
          },
          convertToImagePart(imageDataUrl),
        ],
      },
    ],
  });

  const choice = completion.choices[0]?.message;
  const { text, markdown, annotatedImage } = parseCompletion(choice, taskType);

  if (!text) {
    throw new Error("El modelo no devolvió contenido legible");
  }

  return {
    text,
    markdown,
    annotatedImage,
  };
}

async function fileToDataUrl(file: File) {
  const arrayBuffer = await file.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const mime = file.type || "image/png";
  return `data:${mime};base64,${base64}`;
}

function convertToImagePart(dataUrl: string) {
  return {
    type: "image_url" as const,
    image_url: {
      url: dataUrl,
    },
  };
}

function buildPrompt(taskType: OCRTaskInput["taskType"], modelSize: ModelSize) {
  const preset = MODEL_PRESETS[modelSize];
  const presetHint = `Preset: base_size=${preset.base_size}, image_size=${preset.image_size}${preset.crop_mode ? ", crop_mode=true" : ""}`;
  const shared = [
    "Eres DeepSeek-OCR. Extrae todo el contenido textual del documento.",
    presetHint,
    "Devuelve dos bloques: el texto plano (text) y, si corresponde, el contenido en markdown (markdown).",
    "Si no puedes generar markdown, deja ese bloque vacío.",
  ];

  if (taskType === "Convert to Markdown") {
    shared.push("Convierte el documento completo a Markdown estructurado usando encabezados, listas y tablas.");
  } else {
    shared.push("Ofrece una transcripción limpia conservando saltos de línea relevantes.");
  }

  return shared.join("\n");
}

type ChatMessageContent =
  | string
  | Array<{
    type?: string;
    text?: string;
    image_url?: {
      url?: string;
    };
  }>;

type ChatMessage = {
  content?: ChatMessageContent;
};

function parseCompletion(message: ChatMessage | undefined, taskType: OCRTaskInput["taskType"]) {
  if (!message?.content) {
    return { text: null, markdown: null, annotatedImage: null };
  }

  const { content } = message;
  if (typeof content === "string") {
    const trimmed = content.trim();
    return {
      text: trimmed,
      markdown: taskType === "Convert to Markdown" ? trimmed : undefined,
      annotatedImage: null,
    };
  }

  const textChunks: string[] = [];
  let potentialImage: string | undefined;

  for (const part of content) {
    if (part?.type === "text" && part.text) {
      textChunks.push(part.text.trim());
    }
    if (part?.type === "image_url" && part.image_url?.url) {
      potentialImage = part.image_url.url;
    }
  }

  const joined = textChunks.join("\n\n").trim() || null;
  return {
    text: joined,
    markdown: taskType === "Convert to Markdown" ? joined : undefined,
    annotatedImage: potentialImage ?? null,
  };
}
