import { type ClassificationResult } from "@/lib/schemas";

type Props = {
  result?: ClassificationResult | null;
};

const urgencyColors: Record<ClassificationResult["urgency"], string> = {
  Alta: "bg-rose-100 text-rose-700",
  Media: "bg-amber-100 text-amber-700",
  Baja: "bg-emerald-100 text-emerald-700",
};

export function ClassificationBadge({ result }: Props) {
  if (!result) return null;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm">
      <header className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
          {result.category}
        </span>
        <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-600">
          {result.language}
        </span>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${urgencyColors[result.urgency]}`}>
          Urgencia {result.urgency}
        </span>
      </header>

      <div className="text-sm text-zinc-700">
        <p className="font-semibold text-zinc-900">Tema principal</p>
        <p>{result.topic}</p>
      </div>

      <div className="rounded-lg bg-zinc-50 p-3 text-sm text-zinc-700">
        <p className="mb-1 font-semibold text-zinc-900">Resumen</p>
        <p>{result.summary}</p>
      </div>

      <div className="text-sm text-zinc-600">
        <p className="font-semibold text-zinc-900">Razonamiento</p>
        <p>{result.rationale}</p>
      </div>
    </section>
  );
}
