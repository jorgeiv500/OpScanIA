import { z } from "zod";

export const documentCategories = [
  "Factura/Recibo",
  "Documento legal",
  "Carta/Correo",
  "Nota informativa",
  "Otro",
] as const;

export const urgencyLevels = ["Alta", "Media", "Baja"] as const;

export const classificationSchema = z.object({
  category: z.enum(documentCategories),
  language: z.string().min(2),
  topic: z.string().min(2),
  urgency: z.enum(urgencyLevels),
  rationale: z.string().min(5),
  summary: z.string().min(5),
});

export type ClassificationResult = z.infer<typeof classificationSchema>;

export const classificationJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    category: { type: "string", enum: [...documentCategories] },
    language: { type: "string", minLength: 2 },
    topic: { type: "string", minLength: 2 },
    urgency: { type: "string", enum: [...urgencyLevels] },
    rationale: { type: "string", minLength: 5 },
    summary: { type: "string", minLength: 5 },
  },
  required: ["category", "language", "topic", "urgency", "rationale", "summary"],
} as const;

export const chatMessageSchema = z.object({
  role: z.enum(["system", "user", "assistant"]),
  content: z.string().min(1),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const chatRequestSchema = z.object({
  textOCR: z.string().min(1),
  messages: z.array(chatMessageSchema).max(50).default([]),
});

export const ocrTaskSchema = z.object({
  taskType: z.enum(["Free OCR", "Convert to Markdown"]),
  modelSize: z.enum(["Tiny", "Small", "Base", "Large", "Gundam"]),
});

export type OCRTaskInput = z.infer<typeof ocrTaskSchema>;
