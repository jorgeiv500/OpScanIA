import { describe, expect, it } from "vitest";
import { buildChatSystemPrompt, buildClassificationSystemPrompt } from "@/lib/prompts";

describe("prompts", () => {
  it("mentions every category in classification prompt", () => {
    const prompt = buildClassificationSystemPrompt();
    ["Factura/Recibo", "Documento legal", "Carta/Correo", "Nota informativa", "Otro"].forEach((category) => {
      expect(prompt).toContain(category);
    });
  });

  it("clips OCR context when too long", () => {
    const longText = "a".repeat(9000);
    const prompt = buildChatSystemPrompt(longText);
    expect(prompt.length).toBeLessThan(9200);
    expect(prompt).toContain("…");
  });
});
