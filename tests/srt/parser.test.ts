import { describe, it, expect } from "vitest";
import { parseSrt } from "@/lib/srt/parser";
import { parseTimecode, formatTimecode } from "@/lib/srt/time";

describe("SRT Parser & Timecode", () => {
  it("should parse standard SRT formatted subtitles", () => {
    const srt = `1
00:00:01,000 --> 00:00:04,000
Hello world

2
00:00:05,500 --> 00:00:08,200
Second subtitle line
Another line`;

    const result = parseSrt(srt);
    expect(result.hasFatal).toBe(false);
    expect(result.entries).toHaveLength(2);
    expect(result.entries[0].sequence).toBe(1);
    expect(result.entries[0].startTime).toBe(1000);
    expect(result.entries[0].endTime).toBe(4000);
    expect(result.entries[0].rawText).toBe("Hello world");
    expect(result.entries[1].sequence).toBe(2);
    expect(result.entries[1].startTime).toBe(5500);
    expect(result.entries[1].endTime).toBe(8200);
    expect(result.entries[1].rawText).toBe("Second subtitle line\nAnother line");
  });

  it("should handle UTF-8 BOM and CRLF line endings", () => {
    const srt = "\uFEFF1\r\n00:00:01,000 --> 00:00:02,000\r\nBOM and CRLF\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nLine 2\r\n";
    const result = parseSrt(srt);
    expect(result.hasFatal).toBe(false);
    expect(result.entries).toHaveLength(2);
    expect(result.entries[0].rawText).toBe("BOM and CRLF");
  });

  it("should parse subtitles with whitespace on empty lines", () => {
    const srt = "1\n00:00:01,000 --> 00:00:02,000\nFirst\n   \n2\n00:00:03,000 --> 00:00:04,000\nSecond\n\t\n3\n00:00:05,000 --> 00:00:06,000\nThird";
    const result = parseSrt(srt);
    expect(result.hasFatal).toBe(false);
    expect(result.entries).toHaveLength(3);
    expect(result.entries[0].rawText).toBe("First");
    expect(result.entries[1].rawText).toBe("Second");
    expect(result.entries[2].rawText).toBe("Third");
  });

  it("should correctly convert timecodes back and forth", () => {
    expect(parseTimecode("00:01:23,456")).toBe(83456);
    expect(parseTimecode("01:00:00.000")).toBe(3600000);
    expect(formatTimecode(83456)).toBe("00:01:23,456");
    expect(formatTimecode(3600000)).toBe("01:00:00,000");
  });

  it("should report fatal error on empty input", () => {
    const result = parseSrt("   \n\n  ");
    expect(result.hasFatal).toBe(true);
    expect(result.entries).toHaveLength(0);
  });
});
