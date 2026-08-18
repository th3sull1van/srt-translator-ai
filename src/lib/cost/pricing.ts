export interface ModelPricing { inputPerMillion: number; outputPerMillion: number; cachedInputPerMillion?: number; }

export function estimateCost(inputTokens:number, outputTokens:number, pricing?: ModelPricing | null){
  if (!pricing) return { totalCost: 0, inputCost: 0, outputCost: 0 };
  const inputCost = inputTokens/1_000_000 * pricing.inputPerMillion;
  const outputCost = outputTokens/1_000_000 * pricing.outputPerMillion;
  return { inputCost, outputCost, totalCost: inputCost+outputCost };
}
