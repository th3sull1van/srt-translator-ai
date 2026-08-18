import { describe, it, expect } from "vitest";
import { serializeSrt, buildExportFilename } from "@/lib/srt/serializer";
import type { SubtitleEntry } from "@/types";

describe("SRT Serializer", () => {
  const entries: SubtitleEntry[] = [
    {
      id: "sub-1",
      sequence: 1,
      startTime: 1000,
      endTime: 3000,
      rawText: "Original 1",
      translatedText: "Tradução 1",
      status: "TRANSLATED",
      metadata: { charCount: 10, lineCount: 1, charsPerSecond: 5, hasTags: false, hasMusic: false, hasSDH: false }
    },
    {
      id: "sub-2",
      sequence: 2,
      startTime: 3500,
      endTime: 6000,
      rawText: "Original 2",
      translatedText: "Tradução 2",
      status: "TRANSLATED",
      metadata: { charCount: 10, lineCount: 1, charsPerSecond: 4, hasTags: false, hasMusic: false, hasSDH: false }
    }
  ];

  it("should serialize entries with translation", () => {
    const srt = serializeSrt(entries, { useTranslated: true });
    expect(srt).toContain("1\n00:00:01,000 --> 00:00:03,000\nTradução 1\n");
    expect(srt).toContain("2\n00:00:03,500 --> 00:00:06,000\nTradução 2\n");
  });

  it("should respect utf8-bom encoding option", () => {
    const srt = serializeSrt(entries, { useTranslated: true, encoding: "utf8-bom" });
    expect(srt.startsWith("\uFEFF")).toBe(true);
  });

  it("should construct export filename properly", () => {
    expect(buildExportFilename("movie.srt", "pt-BR", "en")).toBe("movie.en-pt-BR.srt");
    expect(buildExportFilename("video.srt", "pt-BR", "auto")).toBe("video.pt-BR.srt");
  });
});
