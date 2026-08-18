import { describe, it, expect } from "vitest";
import { validateTranslationResponse } from "@/infrastructure/llm/validator";

describe("Translation Response Validator", () => {
  it("should accept valid translation response with all expected IDs", () => {
    const raw = {
      translations: [
        { id: "id-1", text: "Tradução 1" },
        { id: "id-2", text: "Tradução 2" },
      ]
    };
    const expected = ["id-1", "id-2"];
    const res = validateTranslationResponse(raw, expected);
    expect(res.ok).toBe(true);
    expect(res.errors).toHaveLength(0);
  });

  it("should fail when expected IDs are missing", () => {
    const raw = {
      translations: [
        { id: "id-1", text: "Tradução 1" }
      ]
    };
    const expected = ["id-1", "id-2"];
    const res = validateTranslationResponse(raw, expected);
    expect(res.ok).toBe(false);
    expect(res.errors.some(e => e.includes("ID faltando: id-2"))).toBe(true);
  });

  it("should fail on duplicate IDs in response", () => {
    const raw = {
      translations: [
        { id: "id-1", text: "Tradução 1" },
        { id: "id-1", text: "Tradução 1 repetida" },
        { id: "id-2", text: "Tradução 2" }
      ]
    };
    const expected = ["id-1", "id-2"];
    const res = validateTranslationResponse(raw, expected);
    expect(res.ok).toBe(false);
    expect(res.errors.some(e => e.includes("ID duplicado"))).toBe(true);
  });

  it("should fail when translated text is empty string", () => {
    const raw = {
      translations: [
        { id: "id-1", text: "   " },
        { id: "id-2", text: "Válido" }
      ]
    };
    const expected = ["id-1", "id-2"];
    const res = validateTranslationResponse(raw, expected);
    expect(res.ok).toBe(false);
    expect(res.errors.some(e => e.includes("Texto vazio"))).toBe(true);
  });
});
