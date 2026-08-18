import { describe, it, expect } from "vitest";
import { splitMarkup, extractTranslatable, rebuildWithTranslation, balancedTags, extractPlaceholders, restorePlaceholders } from "@/lib/srt/markup";

describe("SRT Markup & Tag Processing", () => {
  it("should split markup and text segments correctly", () => {
    const input = "<i>Hello</i> <b>world</b>!";
    const segs = splitMarkup(input);
    expect(segs).toHaveLength(8);
    expect(segs[0]).toEqual({ type: "tag", value: "<i>" });
    expect(segs[1]).toEqual({ type: "text", value: "Hello" });
    expect(segs[2]).toEqual({ type: "tag", value: "</i>" });
    expect(segs[3]).toEqual({ type: "text", value: " " });
    expect(segs[4]).toEqual({ type: "tag", value: "<b>" });
    expect(segs[5]).toEqual({ type: "text", value: "world" });
    expect(segs[6]).toEqual({ type: "tag", value: "</b>" });
    expect(segs[7]).toEqual({ type: "text", value: "!" });
  });

  it("should validate balanced HTML tags", () => {
    expect(balancedTags("<i>Italic</i> and <b>Bold</b>")).toBe(true);
    expect(balancedTags("<i>Unclosed tag")).toBe(false);
    expect(balancedTags("<i><b>Mismatched</b></i>")).toBe(true);
    expect(balancedTags("<i><b>Wrong order</i></b>")).toBe(false);
  });

  it("should protect ASS and template placeholders with sentinelas", () => {
    const text = "{\\an8}Welcome to {{siteName}}, %s!";
    const { safe, map } = extractPlaceholders(text);
    expect(safe).toContain("⟦PH_");
    expect(safe).not.toContain("{\\an8}");
    
    const restored = restorePlaceholders(safe, map);
    expect(restored).toBe(text);
  });

  it("should correctly reconstruct translations wrapping simple tags", () => {
    const original = "<i>Hello world</i>";
    const translated = "Olá mundo";
    const result = rebuildWithTranslation(original, translated);
    expect(result).toBe("<i>Olá mundo</i>");
  });
});
