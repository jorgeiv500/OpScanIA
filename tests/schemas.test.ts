import { describe, expect, it } from "vitest";
import { classificationSchema, documentCategories, urgencyLevels } from "@/lib/schemas";

const basePayload = {
  category: documentCategories[0],
  language: "es",
  topic: "Pagos pendientes",
  urgency: urgencyLevels[0],
  rationale: "Menciona un adeudo y fecha límite",
  summary: "Factura de servicio con monto y fecha límite.",
};

describe("classification schema", () => {
  it("accepts valid payloads", () => {
    const parsed = classificationSchema.parse(basePayload);
    expect(parsed.category).toBe(documentCategories[0]);
  });

  it("rejects unknown categories", () => {
    expect(() =>
      classificationSchema.parse({
        ...basePayload,
        category: "Desconocido",
      }),
    ).toThrow();
  });
});
