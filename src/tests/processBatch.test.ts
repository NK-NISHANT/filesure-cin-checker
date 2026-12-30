import { describe, expect, it } from "vitest";
import { getIndiaReferenceYear, processBatch } from "../lib/processBatch.ts";
import { MAX_BATCH_LINES } from "../types/identifier.ts";

const REF = { referenceYear: 2026 };

describe("processBatch — integration & stress matrix", () => {
  it("returns empty summary for empty, space-only, or blank-line-only input (IN-01..03)", () => {
    for (const input of ["", "   \t  ", "\n\r\n   \n"]) {
      const batch = processBatch(input, REF);
      expect(batch.results).toEqual([]);
      expect(batch.batchError).toBeNull();
      expect(batch.summary).toEqual({
        processed: 0,
        valid: 0,
        invalid: 0,
        review: 0,
        cin: 0,
        llpin: 0,
        unknown: 0,
      });
    }
  });

  it("matches SPEC §7.1 sample summary exactly", () => {
    const input = [
      "L17110MH1973PLC019786",
      "AAA-1234",
      "INVALID",
      "U74900DL2015PTC282029",
      "ABC-12A4",
    ].join("\n");
    const batch = processBatch(input, REF);
    expect(batch.summary).toEqual({
      processed: 5,
      valid: 3,
      invalid: 2,
      review: 0,
      cin: 2,
      llpin: 2,
      unknown: 1,
    });
  });

  it("keeps normalizedInput separate from LLPIN formattedIdentifier and normalizes lowercase", () => {
    const batch = processBatch("  aaa1234  \n  u74900dl2015ptc282029  ", REF);
    const llp = batch.results[0];
    const cin = batch.results[1];
    expect(llp?.entityType).toBe("LLPIN");
    if (llp?.entityType === "LLPIN") {
      expect(llp.originalInput).toBe("  aaa1234  ");
      expect(llp.normalizedInput).toBe("AAA1234");
      expect(llp.decoded?.formattedIdentifier).toBe("AAA-1234");
    }
    expect(cin?.entityType).toBe("CIN");
    if (cin?.entityType === "CIN") {
      expect(cin.status).toBe("valid");
      expect(cin.normalizedInput).toBe("U74900DL2015PTC282029");
    }
  });

  it("preserves duplicates as independent rows with deterministic line-based IDs", () => {
    const input = "L17110MH1973PLC019786\n\nL17110MH1973PLC019786\nAAA-1234\nAAA-1234\n";
    const a = processBatch(input, REF);
    const b = processBatch(input, REF);
    expect(a).toEqual(b);
    expect(a.results.map((r) => ({ id: r.id, line: r.lineNumber }))).toEqual([
      { id: "line-1", line: 1 },
      { id: "line-3", line: 3 },
      { id: "line-4", line: 4 },
      { id: "line-5", line: 5 },
    ]);
  });

  it("flags invisible Unicode without silently stripping it", () => {
    const input = [
      "\uFEFFL17110MH1973PLC019786",
      "L17110\u200BMH1973PLC019786",
      "\u00A0AAA-1234\u00A0",
    ].join("\n");
    const batch = processBatch(input, REF);
    expect(batch.results).toHaveLength(3);
    for (const row of batch.results) {
      expect(row.status).toBe("invalid");
      expect(row.issues.some((i) => i.code === "INVISIBLE_UNICODE")).toBe(true);
    }
  });

  it("distinguishes foreign FCRN/FLLPIN hints and CSV-quoted/comma-suffixed CINs", () => {
    const batch = processBatch(
      'F04662\n"L17110MH1973PLC019786"\nL17110MH1973PLC019786,',
      REF,
    );
    const fcrn = batch.results[0];
    expect(fcrn?.entityType).toBe("UNKNOWN");
    expect(fcrn?.status).toBe("invalid");
    expect(fcrn?.issues[0]?.code).toBe("FOREIGN_IDENTIFIER_UNSUPPORTED");

    expect(batch.results[1]?.entityType).toBe("CIN");
    expect(batch.results[1]?.status).toBe("invalid");
    expect(batch.results[2]?.entityType).toBe("CIN");
    expect(batch.results[2]?.status).toBe("invalid");
  });

  it("handles 100,000-character lines, all-invalid batches, and 1,000-line stress batches", () => {
    const huge = processBatch("X".repeat(100_000), REF);
    expect(huge.results[0]?.entityType).toBe("UNKNOWN");
    expect(huge.results[0]?.status).toBe("invalid");
    expect(huge.results[0]?.issues[0]?.code).toBe("LINE_TOO_LONG");

    const allBad = processBatch("BAD\n123\nX17110MH1973PLC019786", REF);
    expect(allBad.summary.valid).toBe(0);
    expect(allBad.summary.invalid).toBe(3);

    const lines1k = Array.from({ length: 1000 }, (_, i) =>
      i % 2 === 0 ? "L17110MH1973PLC019786" : "AAA-1234",
    ).join("\n");
    const stress = processBatch(lines1k, REF);
    expect(stress.summary.processed).toBe(1000);
    expect(stress.summary.valid).toBe(1000);
  });

  it("processes exactly MAX_BATCH_LINES (5,000) entries without error", () => {
    const lines = Array.from({ length: MAX_BATCH_LINES }, (_, i) =>
      i % 2 === 0 ? "L17110MH1973PLC019786" : "AAA-1234",
    ).join("\n");
    const batch = processBatch(lines, REF);
    expect(batch.batchError).toBeNull();
    expect(batch.totalEntriesFound).toBe(MAX_BATCH_LINES);
    expect(batch.results).toHaveLength(MAX_BATCH_LINES);
    expect(batch.summary.processed).toBe(MAX_BATCH_LINES);
    expect(batch.summary.valid).toBe(MAX_BATCH_LINES);
  });

  it("rejects 5,001 entries with BATCH_LIMIT_EXCEEDED and zero partial results", () => {
    const lines = Array.from({ length: MAX_BATCH_LINES + 1 }, () => "AAA-1234").join("\n");
    const batch = processBatch(lines, REF);
    expect(batch.batchError).not.toBeNull();
    expect(batch.batchError?.code).toBe("BATCH_LIMIT_EXCEEDED");
    expect(batch.batchError?.severity).toBe("error");
    expect(batch.batchError?.message).toMatch(/5001/);
    expect(batch.totalEntriesFound).toBe(MAX_BATCH_LINES + 1);
    expect(batch.results).toEqual([]);
    expect(batch.summary.processed).toBe(0);
    expect(batch.summary.valid).toBe(0);
  });

  it("computes reference year using Asia/Kolkata across UTC New Year boundary", () => {
    // 2026-12-31 18:29:59.999 UTC == 2026-12-31 23:59:59.999 IST
    expect(getIndiaReferenceYear(new Date("2026-12-31T18:29:59.999Z"))).toBe(2026);
    // 2026-12-31 18:30:00.000 UTC == 2027-01-01 00:00:00.000 IST
    expect(getIndiaReferenceYear(new Date("2026-12-31T18:30:00.000Z"))).toBe(2027);
    expect(getIndiaReferenceYear(new Date("2026-06-15T00:00:00.000Z"))).toBe(2026);
    expect(() => getIndiaReferenceYear(new Date("invalid"))).toThrow(RangeError);
  });
});
