import { describe, it, expect } from "vitest";
import { planBatches } from "@/domain/translation/batch-manager";

describe("Batch Manager", () => {
  it("should create batch plans respecting minSubtitles and maxSubtitles", () => {
    const entries = Array.from({ length: 50 }, (_, i) => ({
      id: `id-${i + 1}`,
      rawText: `Line ${i + 1} with some subtitle content to translate.`
    }));

    const config = { targetTokens: 200, minSubtitles: 5, maxSubtitles: 15 };
    const plan = planBatches(entries, config);

    expect(plan.batches.length).toBeGreaterThan(1);
    
    // Ensure all entries are accounted for without gaps or overlaps
    let totalIds = 0;
    for (const b of plan.batches) {
      expect(b.ids.length).toBeGreaterThanOrEqual(config.minSubtitles);
      expect(b.ids.length).toBeLessThanOrEqual(config.maxSubtitles);
      totalIds += b.ids.length;
    }
    expect(totalIds).toBe(50);
  });
});
