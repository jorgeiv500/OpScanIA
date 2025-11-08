import { NextRequest, NextResponse } from "next/server";
import { runDeepSeekOcr } from "@/lib/hfClient";
import { getClientIp, rateLimit } from "@/lib/rateLimiter";
import { ocrTaskSchema } from "@/lib/schemas";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const rate = rateLimit({ id: `${ip}:ocr`, limit: 4, windowMs: 60_000 });
    if (!rate.success) {
      return NextResponse.json(
        { error: "Demasiadas solicitudes. Intenta nuevamente en unos segundos." },
        { status: 429, headers: { "retry-after": String(rate.retryAfter ?? 60) } },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Imagen inválida" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "La imagen supera el límite de 5 MB incluso después de la compresión." },
        { status: 413 },
      );
    }

    const payload = ocrTaskSchema.safeParse({
      taskType: formData.get("taskType"),
      modelSize: formData.get("modelSize"),
    });

    if (!payload.success) {
      return NextResponse.json({ error: "Parámetros de OCR inválidos" }, { status: 400 });
    }

    const result = await runDeepSeekOcr({
      file,
      taskType: payload.data.taskType,
      modelSize: payload.data.modelSize,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("/api/ocr error", error);
    return NextResponse.json(
      { error: "No pudimos extraer texto en este momento. Intenta nuevamente." },
      { status: 500 },
    );
  }
}
