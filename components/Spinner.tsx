export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-zinc-500" role="status" aria-live="polite">
      <span className="inline-flex h-4 w-4 animate-spin rounded-full border-2 border-current border-b-transparent" />
      {label && <span>{label}</span>}
    </div>
  );
}
