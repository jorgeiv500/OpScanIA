import { NextRequest, NextResponse } from "next/server";
import { classifyDocument } from "@/lib/openaiClient";
import { getClientIp, rateLimit } from "@/lib/rateLimiter";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const rate = rateLimit({ id: `${ip}:classify`, limit: 8, windowMs: 60_000 });
    if (!rate.success) {
      return NextResponse.json(
        { error: "Límite de clasificación alcanzado. Intenta de nuevo más tarde." },
        { status: 429, headers: { "retry-after": String(rate.retryAfter ?? 60) } },
      );
    }

    const body = await request.json().catch(() => null) as { text?: string } | null;
    if (!body?.text || body.text.trim().length < 10) {
      return NextResponse.json(
        { error: "Se requiere texto OCR válido para clasificar." },
        { status: 400 },
      );
    }

    const result = await classifyDocument(body.text);
    return NextResponse.json(result);
  } catch (error) {
    console.error("/api/classify error", error);
    return NextResponse.json(
      { error: "No pudimos clasificar el documento ahora mismo." },
      { status: 500 },
    );
  }
}
