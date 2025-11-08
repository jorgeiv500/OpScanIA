"use client";

import ReactMarkdown from "react-markdown";
import { useState } from "react";
import { Spinner } from "@/components/Spinner";

type TabKey = "image" | "markdown" | "text";

type OCRResultTabsProps = {
  annotatedImage?: string | null;
  markdown?: string | null;
  text?: string | null;
  isLoading: boolean;
};

const tabs: { key: TabKey; label: string }[] = [
  { key: "image", label: "Imagen anotada" },
  { key: "markdown", label: "Markdown" },
  { key: "text", label: "Texto extraído" },
];

export function OCRResultTabs({ annotatedImage, markdown, text, isLoading }: OCRResultTabsProps) {
  const [active, setActive] = useState<TabKey>("image");
  const content = getContent(active, { annotatedImage, markdown, text });

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm">
      <header className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActive(tab.key)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              active === tab.key
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </header>

      <div className="min-h-[280px] rounded-xl border border-zinc-100 bg-zinc-50/70 p-4">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Spinner label="Procesando documento…" />
          </div>
        ) : (
          content ?? <p className="text-sm text-zinc-500">Aún no hay resultados.</p>
        )}
      </div>
    </section>
  );
}

function getContent(active: TabKey, data: { annotatedImage?: string | null; markdown?: string | null; text?: string | null }) {
  if (active === "image") {
    if (!data.annotatedImage) return <p className="text-sm text-zinc-500">El modelo no devolvió imagen anotada.</p>;
    return (
      <div className="h-full w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={data.annotatedImage} alt="OCR anotado" className="h-full w-full rounded-lg object-contain" />
      </div>
    );
  }

  if (active === "markdown") {
    if (!data.markdown) return <p className="text-sm text-zinc-500">Sin markdown disponible.</p>;
    return (
      <div className="space-y-3">
        <CopyButton value={data.markdown} label="Copiar markdown" />
        <article className="markdown-preview text-sm">
          <ReactMarkdown>{data.markdown}</ReactMarkdown>
        </article>
      </div>
    );
  }

  if (!data.text) return <p className="text-sm text-zinc-500">Sin texto.</p>;
  return (
    <div className="space-y-3">
      <CopyButton value={data.text} label="Copiar texto" />
      <pre className="max-h-80 overflow-y-auto rounded-lg bg-white p-3 text-xs text-zinc-800">
        <code>{data.text}</code>
      </pre>
    </div>
  );
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
    >
      {copied ? "Copiado" : label}
    </button>
  );
}
