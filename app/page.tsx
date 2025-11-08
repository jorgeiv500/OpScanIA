"use client";

import { useState } from "react";
import { ImageUploader } from "@/components/ImageUploader";
import { OCRResultTabs } from "@/components/OCRResultTabs";
import { ClassificationBadge } from "@/components/ClassificationBadge";
import { ChatWindow } from "@/components/ChatWindow";
import type { ClassificationResult } from "@/lib/schemas";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type OcrPayload = {
  text: string;
  markdown?: string | null;
  annotatedImage?: string | null;
};

type ToastState = {
  message: string;
  type?: "error" | "success";
};

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
const TASK_TYPES: Array<{ value: "Free OCR" | "Convert to Markdown"; label: string }> = [
  { value: "Free OCR", label: "Free OCR" },
  { value: "Convert to Markdown", label: "Convert to Markdown" },
];
const MODEL_SIZES = ["Tiny", "Small", "Base", "Large", "Gundam"] as const;

export default function HomePage() {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [ocrResult, setOcrResult] = useState<OcrPayload | null>(null);
  const [classification, setClassification] = useState<ClassificationResult | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [taskType, setTaskType] = useState<(typeof TASK_TYPES)[number]["value"]>("Free OCR");
  const [modelSize, setModelSize] = useState<(typeof MODEL_SIZES)[number]>("Gundam");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const canProcess = Boolean(selectedImage) && !isProcessing;

  const showToast = (message: string, type: ToastState["type"] = "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2600);
  };

  const handleImageReady = ({ file }: { file: File }) => {
    setSelectedImage(file);
    setOcrResult(null);
    setClassification(null);
    setChatMessages([]);
  };

  const handleResetImage = () => {
    setSelectedImage(null);
    setOcrResult(null);
    setClassification(null);
    setChatMessages([]);
  };

  const handleProcess = async () => {
    if (!selectedImage) {
      showToast("Selecciona una imagen antes de procesar.");
      return;
    }
    setIsProcessing(true);
    setStatus("Extrayendo texto…");
    try {
      const form = new FormData();
      form.append("file", selectedImage);
      form.append("taskType", taskType);
      form.append("modelSize", modelSize);

      const ocrResponse = await fetch(`${API_BASE}/api/ocr`, {
        method: "POST",
        body: form,
      });

      if (!ocrResponse.ok) {
        const error = await safeJson(ocrResponse);
        throw new Error(error?.error ?? "No pudimos completar el OCR");
      }

      const data = (await ocrResponse.json()) as OcrPayload;
      setOcrResult(data);

      setStatus("Analizando…");
      const classifyResponse = await fetch(`${API_BASE}/api/classify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: data.text }),
      });

      if (!classifyResponse.ok) {
        const error = await safeJson(classifyResponse);
        throw new Error(error?.error ?? "No pudimos clasificar el documento.");
      }

      const classificationResult = (await classifyResponse.json()) as ClassificationResult;
      setClassification(classificationResult);
      showToast("Documento analizado con éxito", "success");
    } catch (error) {
      console.error(error);
      showToast(error instanceof Error ? error.message : "Ocurrió un error inesperado");
    } finally {
      setIsProcessing(false);
      setStatus(null);
    }
  };

  const handleChatReset = () => {
    setChatMessages([]);
  };

  const handleSendMessage = async (message: string) => {
    if (!ocrResult?.text) {
      showToast("Ejecuta OCR antes de iniciar el chat");
      return;
    }

    const userMessage = createMessage("user", message);
    const assistantMessage = createMessage("assistant", "");
    setChatMessages((prev) => [...prev, userMessage, assistantMessage]);
    setIsStreaming(true);

    try {
      const response = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textOCR: ocrResult.text,
          messages: [...chatMessages, userMessage].map(({ role, content }) => ({ role, content })),
        }),
      });

      if (!response.ok || !response.body) {
        const error = await safeJson(response);
        throw new Error(error?.error ?? "No pudimos abrir el stream");
      }

      await readChatStream(response.body, (delta) => {
        assistantMessage.content += delta;
        setChatMessages((prev) =>
          prev.map((msg) => (msg.id === assistantMessage.id ? { ...assistantMessage } : msg)),
        );
      });
    } catch (error) {
      console.error(error);
      setChatMessages((prev) => prev.filter((msg) => msg.id !== assistantMessage.id));
      showToast(error instanceof Error ? error.message : "El chat falló");
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#f5f5f5,_#e4e4e7)] pb-24">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
        <header className="space-y-3 text-center sm:text-left">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-zinc-500">OpScanIA</p>
          <h1 className="text-3xl font-semibold text-zinc-900 sm:text-4xl">OCR inteligente + análisis en segundos</h1>
          <p className="text-base text-zinc-600">
            Sube una foto o usa la cámara, obtén texto limpio, markdown, imagen anotada, clasificación y un chat contextual alimentado por OpenAI.
          </p>
        </header>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
          <div className="flex flex-col gap-6">
            <ImageUploader onImageReady={handleImageReady} onReset={handleResetImage} isProcessing={isProcessing} />

            <div className="rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm">
              <p className="text-sm font-semibold text-zinc-900">Configuración de OCR</p>
              <div className="mt-3 space-y-4 text-sm text-zinc-600">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Tarea</label>
                  <div className="grid grid-cols-2 gap-2">
                    {TASK_TYPES.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setTaskType(option.value)}
                        className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                          taskType === option.value
                            ? "border-zinc-900 bg-zinc-900 text-white"
                            : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Modelo</label>
                  <select
                    value={modelSize}
                    onChange={(event) => setModelSize(event.target.value as (typeof MODEL_SIZES)[number])}
                    className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 focus:border-zinc-400 focus:outline-none"
                  >
                    {MODEL_SIZES.map((option) => (
                      <option key={option} value={option}>
                        {option === "Gundam" ? `${option} (recomendado)` : option}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleProcess}
                  disabled={!canProcess}
                  className="flex w-full items-center justify-center gap-3 rounded-2xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-zinc-900/20 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isProcessing ? "Procesando…" : "Procesar OCR"}
                  {isProcessing && (
                    <span
                      className="inline-flex h-4 w-4 animate-spin rounded-full border-2 border-white border-b-transparent"
                      aria-hidden="true"
                    />
                  )}
                </button>

                {status && (
                  <p className="text-xs text-zinc-500" aria-live="polite">
                    {status}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <OCRResultTabs
              annotatedImage={ocrResult?.annotatedImage}
              markdown={ocrResult?.markdown}
              text={ocrResult?.text}
              isLoading={isProcessing && !ocrResult}
            />

            <ClassificationBadge result={classification} />

            <ChatWindow
              messages={chatMessages}
              onSend={handleSendMessage}
              onReset={handleChatReset}
              isStreaming={isStreaming}
            />
          </div>
        </section>
      </div>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full px-4 py-2 text-sm text-white shadow-lg transition ${
            toast.type === "success" ? "bg-emerald-500" : "bg-rose-500"
          }`}
        >
          {toast.message}
        </div>
      )}
    </main>
  );
}

function createMessage(role: ChatMessage["role"], content: string): ChatMessage {
  const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
  return { id, role, content };
}

async function safeJson(response: Response): Promise<{ error?: string } | null> {
  try {
    return await response.clone().json();
  } catch (error) {
    return null;
  }
}

async function readChatStream(stream: ReadableStream<Uint8Array>, onDelta: (delta: string) => void) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let done = false;

  while (!done) {
    const { value, done: readerDone } = await reader.read();
    done = readerDone;
    const chunk = decoder.decode(value ?? new Uint8Array(), { stream: !readerDone });
    buffer += chunk;
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";

    for (const eventChunk of events) {
      const parsed = parseSseEvent(eventChunk);
      if (!parsed) continue;
      if (parsed.event?.includes("response.error")) {
        throw new Error(parsed.data ?? "El stream se cerró inesperadamente");
      }
      if (
        parsed.event?.includes("output_text.done")
        || parsed.event?.includes("response.completed")
        || parsed.data === "[DONE]"
      ) {
        await reader.cancel();
        return;
      }
      if (parsed.event?.includes("output_text.delta")) {
        try {
          const payload = JSON.parse(parsed.data ?? "{}");
          if (payload.delta) {
            onDelta(payload.delta as string);
          }
        } catch (error) {
          // ignore malformed chunk
        }
      }
    }
  }
}

type SseEvent = {
  event?: string;
  data?: string;
};

function parseSseEvent(chunk: string): SseEvent | null {
  if (!chunk.trim()) return null;
  const lines = chunk.split("\n");
  const event: SseEvent = {};
  for (const line of lines) {
    if (line.startsWith("event:")) {
      event.event = line.replace("event:", "").trim();
    }
    if (line.startsWith("data:")) {
      const value = line.replace("data:", "").trim();
      event.data = event.data ? `${event.data}${value}` : value;
    }
  }
  return event;
}
