import { describe, expect, it } from "vitest";
import {
  detectInvisibleUnicode,
  normalizeBatchInput,
  normalizeLine,
  splitPhysicalLines,
  toAsciiUpperCase,
} from "../lib/normalizeInput.ts";
import { MAX_BATCH_LINES, MAX_LINE_LENGTH } from "../types/identifier.ts";

describe("normalizeInput", () => {
  it("converts only ASCII lowercase characters to uppercase", () => {
    expect(toAsciiUpperCase("u74900dl2015ptc282029")).toBe("U74900DL2015PTC282029");
    expect(toAsciiUpperCase("аaa-1234")).toBe("аAA-1234");
    expect(toAsciiUpperCase("i̇stanbul")).toBe("İSTANBUL");
  });

  it("splits CRLF, LF, CR, and Unicode line separators cleanly", () => {
    expect(splitPhysicalLines("A\r\nB\nC\rD\u2028E\u2029F")).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
      "F",
    ]);
  });

  it("detects invisible Unicode characters before trimming", () => {
    expect(detectInvisibleUnicode("\uFEFFL17110MH1973PLC019786")).toContain("U+FEFF");
    expect(detectInvisibleUnicode("L17110\u200BMH1973PLC019786")).toContain("U+200B");
    expect(detectInvisibleUnicode("\u00A0AAA-1234\u00A0")).toContain("U+00A0");
    expect(detectInvisibleUnicode("L17110MH1973PLC019786")).toEqual([]);
  });

  it("trims ASCII outer whitespace without altering internal spaces or LLPIN separators", () => {
    const line = normalizeLine("  \t aaa1234 \t ", 3);
    expect(line.lineNumber).toBe(3);
    expect(line.originalInput).toBe("  \t aaa1234 \t ");
    expect(line.normalizedInput).toBe("AAA1234");
    expect(line.isBlank).toBe(false);

    const spaced = normalizeLine("  ABC 1234  ", 4);
    expect(spaced.normalizedInput).toBe("ABC 1234");

    const nbsp = normalizeLine("\u00A0AAA-1234\u00A0", 5);
    expect(nbsp.normalizedInput).toBe("\u00A0AAA-1234\u00A0");
    expect(nbsp.invisibleCharacters).toContain("U+00A0");
  });

  it("fails fast on lines exceeding MAX_LINE_LENGTH without scanning content", () => {
    const giant = "A".repeat(100_000);
    const line = normalizeLine(giant, 1);
    expect(line.tooLong).toBe(true);
    expect(line.originalInput.length).toBe(100_000);
    expect(line.isBlank).toBe(false);

    const exact = normalizeLine("A".repeat(MAX_LINE_LENGTH), 2);
    expect(exact.tooLong).toBe(false);
  });

  it("ignores blank lines and trailing newlines while preserving physical 1-based line numbers", () => {
    const batch = normalizeBatchInput("\n  \t \nL17110MH1973PLC019786\r\n\r\nAAA-1234\n");
    expect(batch.exceedsLimit).toBe(false);
    expect(batch.totalEntriesFound).toBe(2);
    expect(batch.lines.map((l) => l.lineNumber)).toEqual([3, 5]);
  });

  it("rejects batches exceeding MAX_BATCH_LINES without returning partial entries", () => {
    const inputExact = Array.from({ length: MAX_BATCH_LINES }, () => "AAA-1234").join("\n");
    const exact = normalizeBatchInput(inputExact);
    expect(exact.exceedsLimit).toBe(false);
    expect(exact.totalEntriesFound).toBe(MAX_BATCH_LINES);
    expect(exact.lines).toHaveLength(MAX_BATCH_LINES);

    const inputOver = Array.from({ length: MAX_BATCH_LINES + 1 }, () => "AAA-1234").join("\n");
    const over = normalizeBatchInput(inputOver);
    expect(over.exceedsLimit).toBe(true);
    expect(over.totalEntriesFound).toBe(MAX_BATCH_LINES + 1);
    expect(over.lines).toEqual([]);
  });

  it("flags 257-character lines as tooLong right above MAX_LINE_LENGTH", () => {
    const overByOne = normalizeLine("A".repeat(MAX_LINE_LENGTH + 1), 1);
    expect(overByOne.tooLong).toBe(true);
    expect(overByOne.originalInput.length).toBe(MAX_LINE_LENGTH + 1);
  });
});
