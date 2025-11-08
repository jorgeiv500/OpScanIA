"use client";

import { useEffect, useRef } from "react";
import { ChatInput } from "@/components/ChatInput";
import { Spinner } from "@/components/Spinner";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type Props = {
  messages: ChatMessage[];
  onSend: (message: string) => Promise<void> | void;
  onReset: () => void;
  isStreaming: boolean;
};

export function ChatWindow({ messages, onSend, onReset, isStreaming }: Props) {
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-zinc-900">Chat contextual</p>
          <p className="text-xs text-zinc-500">El historial incluye el texto OCR</p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-600 transition hover:bg-zinc-50"
        >
          Reiniciar
        </button>
      </header>

      <div
        ref={listRef}
        className="flex h-64 flex-col gap-3 overflow-y-auto rounded-xl border border-zinc-100 bg-zinc-50/60 p-3"
      >
        {messages.length === 0 && (
          <p className="text-sm text-zinc-500">Haz una pregunta para iniciar la conversación.</p>
        )}
        {messages.map((message) => (
          <article
            key={message.id}
            className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm leading-relaxed shadow-sm ${
              message.role === "user"
                ? "self-end rounded-br-sm bg-zinc-900 text-white"
                : "self-start rounded-bl-sm bg-white text-zinc-800"
            }`}
          >
            {message.content}
          </article>
        ))}
        {isStreaming && <Spinner label="El asistente está escribiendo…" />}
      </div>

      <ChatInput onSend={onSend} disabled={isStreaming} />
    </section>
  );
}
