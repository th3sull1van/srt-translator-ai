import { describe, it, expect } from "vitest";
import { estimateTokens, estimateTokensForEntries, formatApprox } from "@/lib/tokens/estimate";
import { estimateCost } from "@/lib/cost/pricing";

describe("Token & Cost Estimation", () => {
  it("should estimate tokens for empty string as 0", () => {
    expect(estimateTokens("")).toBe(0);
  });

  it("should estimate tokens for latin text based on chars/4", () => {
    const text = "Hello world!"; // 12 chars -> ceil(12/4) = 3
    expect(estimateTokens(text)).toBe(3);
  });

  it("should format approximate tokens in pt-BR locale", () => {
    // The formatter is locale-aware and pure (no suffix); the UI appends the unit.
    expect(formatApprox(1200)).toBe("≈ 1.200");
    expect(formatApprox(1200, "en-US")).toBe("≈ 1,200");
  });

  it("should estimate cost correctly based on pricing per million", () => {
    const pricing = {
      inputPerMillion: 0.15,
      outputPerMillion: 0.60
    };
    const cost = estimateCost(1_000_000, 500_000, pricing);
    expect(cost.inputCost).toBeCloseTo(0.15);
    expect(cost.outputCost).toBeCloseTo(0.30);
    expect(cost.totalCost).toBeCloseTo(0.45);
  });
});
