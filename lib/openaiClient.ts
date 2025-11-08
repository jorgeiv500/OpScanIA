import OpenAI from "openai";
import {
  classificationJsonSchema,
  classificationSchema,
  type ClassificationResult,
  type ChatMessage,
} from "@/lib/schemas";
import {
  buildChatSystemPrompt,
  buildClassificationSystemPrompt,
  buildClassificationUserPrompt,
} from "@/lib/prompts";

let client: OpenAI | null = null;

function getClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }
  if (!client) {
    client = new OpenAI({ apiKey });
  }
  return client;
}

export async function classifyDocument(text: string): Promise<ClassificationResult> {
  const openai = getClient();
  const response = await openai.responses.create({
    model: process.env.OPENAI_CLASSIFIER_MODEL ?? "gpt-4.1-mini",
    input: [
      { role: "system", content: buildClassificationSystemPrompt() },
      { role: "user", content: buildClassificationUserPrompt(text) },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "ocr_document_classification",
        schema: classificationJsonSchema,
        strict: true,
      },
    },
  });

  const parsed = parseResponseJson(response);
  return classificationSchema.parse(parsed);
}

export async function startChatStream(params: {
  textOCR: string;
  messages: ChatMessage[];
}) {
  const openai = getClient();
  const limitedHistory = params.messages.slice(-15);
  return openai.responses.stream({
    model: process.env.OPENAI_CHAT_MODEL ?? "gpt-4.1-mini", // streaming capable
    input: [
      { role: "system", content: buildChatSystemPrompt(params.textOCR) },
      ...limitedHistory,
    ],
  });
}

type OpenAIResponse = {
  output?: Array<{
    content?: Array<{ type?: string; text?: string }>;
  }>;
};

function parseResponseJson(response: OpenAIResponse) {
  const content = response.output?.[0]?.content?.[0];
  if (content && content.type === "output_text" && content.text) {
    try {
      return JSON.parse(content.text);
    } catch (error) {
      throw new Error("No se pudo convertir la clasificación a JSON");
    }
  }
  throw new Error("Respuesta incompleta del modelo");
}
