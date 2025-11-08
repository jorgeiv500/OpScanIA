"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";

type ImageUploaderProps = {
  onImageReady: (payload: { file: File; previewUrl: string }) => void;
  isProcessing: boolean;
  onReset: () => void;
};

const MAX_BYTES = 5 * 1024 * 1024;

export function ImageUploader({ onImageReady, isProcessing, onReset }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<string>("Selecciona o captura un documento");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setMessage("Comprimiendo imagen…");

    if (!file.type.startsWith("image/")) {
      setError("Formato no soportado. Usa JPG o PNG");
      return;
    }

    try {
      const optimized = await compressImage(file);
      if (optimized.size > MAX_BYTES) {
        setError("No pudimos reducir la imagen por debajo de 5 MB.");
        return;
      }

      const nextUrl = URL.createObjectURL(optimized);
      setPreviewUrl(nextUrl);
      setMessage(`${(optimized.size / 1024).toFixed(0)} KB listos para OCR`);

      const normalized = new File([optimized], file.name || "captura.jpg", {
        type: optimized.type || file.type,
        lastModified: Date.now(),
      });

      onImageReady({ file: normalized, previewUrl: nextUrl });
    } catch (fileError) {
      console.error(fileError);
      setError("Ocurrió un problema al procesar la imagen");
    }
  };

  const triggerInput = () => {
    inputRef.current?.click();
  };

  const resetSelection = () => {
    setPreviewUrl(null);
    setMessage("Selecciona o captura un documento");
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
    onReset();
  };

  return (
    <section className="flex w-full flex-col gap-4 rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-4 shadow-sm">
      <div className="flex flex-col gap-2 text-sm text-zinc-600">
        <p className="font-semibold text-zinc-800">Sube o captura un documento</p>
        <p>{message}</p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <button
          type="button"
          onClick={triggerInput}
          disabled={isProcessing}
          className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-center text-sm font-medium text-zinc-700 shadow-inner transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {previewUrl ? "Subir nueva imagen" : "Elegir archivo o usar cámara"}
        </button>
        {previewUrl && (
          <button
            type="button"
            onClick={resetSelection}
            className="w-full rounded-xl border border-transparent bg-rose-50 px-4 py-3 text-center text-sm font-medium text-rose-600 transition hover:bg-rose-100"
          >
            Reiniciar
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        className="hidden"
      />

      {previewUrl && (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Vista previa del documento"
            className="h-64 w-full rounded-lg object-contain"
            loading="lazy"
          />
        </div>
      )}

      {error && <p className="text-sm text-rose-600" role="alert">{error}</p>}
    </section>
  );
}

async function compressImage(file: File) {
  if (!globalThis.createImageBitmap) {
    return file;
  }

  const imageBitmap = await createImageBitmap(file);
  const maxWidth = 1600;
  const maxHeight = 1600;
  let { width, height } = imageBitmap;

  if (width > maxWidth || height > maxHeight) {
    const ratio = Math.min(maxWidth / width, maxHeight / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(imageBitmap, 0, 0, width, height);

  const quality = width > 1000 ? 0.8 : 0.9;
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((value) => resolve(value), "image/jpeg", quality),
  );

  if (!blob) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" });
}
