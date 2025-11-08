const CATEGORY_LIST = [
  "Factura/Recibo",
  "Documento legal",
  "Carta/Correo",
  "Nota informativa",
  "Otro",
];

export function buildClassificationSystemPrompt() {
  return [
    "Eres un analista experto en documentos escaneados.",
    "Tu tarea es clasificar, detectar idioma, tema, urgencia y redactar un resumen ejecutivo conciso.",
    `Las categorías válidas son: ${CATEGORY_LIST.join(", ")}.`,
    "La urgencia se clasifica como Alta, Media o Baja.",
    "Responde únicamente usando el JSON del esquema solicitado, sin texto adicional.",
  ].join(" ");
}

export function buildClassificationUserPrompt(text: string) {
  const trimmed = text.length > 8000 ? `${text.slice(0, 8000)}…` : text;
  return `Texto OCR:\n${trimmed}`;
}

export function buildChatSystemPrompt(textOCR: string) {
  const trimmed = textOCR.length > 8000 ? `${textOCR.slice(0, 8000)}…` : textOCR;
  return `Eres un asistente especializado en documentos escaneados. Usa el siguiente contexto OCR para responder con precisión, mantén el idioma detectado y aporta pasos accionables cuando sea útil.\n\n== CONTEXTO OCR ==\n${trimmed}`;
}

export function buildAnalysisPrompt(text: string) {
  const trimmed = text.length > 8000 ? `${text.slice(0, 8000)}…` : text;
  return `Genera un análisis ejecutivo y un resumen de máximo 120 palabras para el siguiente texto OCR:\n${trimmed}`;
}
