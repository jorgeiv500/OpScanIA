import { NextRequest, NextResponse } from "next/server";
import { startChatStream } from "@/lib/openaiClient";
import { chatRequestSchema } from "@/lib/schemas";
import { getClientIp, rateLimit } from "@/lib/rateLimiter";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const rate = rateLimit({ id: `${ip}:chat`, limit: 10, windowMs: 60_000 });
    if (!rate.success) {
      return NextResponse.json(
        { error: "Chat temporalmente limitado. Intenta nuevamente pronto." },
        { status: 429, headers: { "retry-after": String(rate.retryAfter ?? 60) } },
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Solicitud de chat inválida" }, { status: 400 });
    }

    const stream = await startChatStream(parsed.data);
    return new Response(stream.toReadableStream(), {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("/api/chat error", error);
    return NextResponse.json(
      { error: "El chat no está disponible ahora" },
      { status: 500 },
    );
  }
}
