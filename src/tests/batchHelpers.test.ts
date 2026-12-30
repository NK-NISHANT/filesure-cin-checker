import { describe, expect, it } from "vitest";
import { normalizeBatchInput } from "../lib/normalizeInput.ts";
import { processBatch } from "../lib/processBatch.ts";
import {
  MAX_BATCH_LINES,
  MAX_LINE_LENGTH,
  type ValidationIssue,
} from "../types/identifier.ts";
import {
  SAMPLE_BATCH,
  SAMPLE_PLACEHOLDER,
  countNonBlankEntries,
  shortCompanyType,
  summarizeIssues,
  truncateDisplay,
} from "../utils/batchHelpers.ts";

/**
 * Additive unit tests covering the actual exports of src/utils/batchHelpers.ts.
 * Note: Summary counting and pagination math live in src/lib/processBatch.ts
 * (covered by processBatch.test.ts) and src/components/ResultsSection.tsx;
 * this suite tests only the UI helper module without modifying it.
 */
describe("batchHelpers", () => {
  describe("SAMPLE_BATCH and SAMPLE_PLACEHOLDER", () => {
    it("provides 5 nonblank example lines in SAMPLE_PLACEHOLDER", () => {
      expect(countNonBlankEntries(SAMPLE_PLACEHOLDER)).toBe(5);
    });

    it("provides 12 nonblank entries in SAMPLE_BATCH with blank lines ignored, duplicates kept, and line numbers preserved", () => {
      expect(countNonBlankEntries(SAMPLE_BATCH)).toBe(12);

      const batch = processBatch(SAMPLE_BATCH, { referenceYear: 2026 });
      expect(batch.batchError).toBeNull();
      expect(batch.summary.processed).toBe(12);
      expect(batch.summary.valid).toBe(7);
      expect(batch.summary.invalid).toBe(3);
      expect(batch.summary.review).toBe(2);

      // Physical lines 3 and 8 are blank; lines 1 and 9 are duplicates.
      expect(batch.results.map((r) => r.lineNumber)).toEqual([
        1, 2, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14,
      ]);
      expect(batch.results[0]?.originalInput).toBe("L17110MH1973PLC019786");
      expect(batch.results[6]?.originalInput).toBe("L17110MH1973PLC019786");
      expect(batch.results[0]?.id).toBe("line-1");
      expect(batch.results[6]?.id).toBe("line-9");
    });
  });

  describe("countNonBlankEntries", () => {
    it("returns 0 for empty or ASCII whitespace-only input", () => {
      expect(countNonBlankEntries("")).toBe(0);
      expect(countNonBlankEntries("   \t  \r\n \n\t")).toBe(0);
    });

    it("ignores blank lines and retains duplicate entries across line-ending variants", () => {
      const input = "\n  AAA-1234  \r\n\r\nAAA-1234\rU72200MH2020PTC000001\u2028\u2029AAB-3882\n";
      expect(countNonBlankEntries(input)).toBe(4);
      expect(countNonBlankEntries(input)).toBe(
        normalizeBatchInput(input).totalEntriesFound,
      );
    });

    it("counts non-ASCII invisible whitespace lines as nonblank (matching ASCII-only trimming)", () => {
      const input = "\u00A0\n\u200B\n\uFEFF";
      expect(countNonBlankEntries(input)).toBe(3);
      expect(countNonBlankEntries(input)).toBe(
        normalizeBatchInput(input).totalEntriesFound,
      );
    });

    it("counts lines longer than MAX_LINE_LENGTH as nonblank even when composed of spaces", () => {
      const overlongSpaces = " ".repeat(MAX_LINE_LENGTH + 1);
      expect(countNonBlankEntries(overlongSpaces)).toBe(1);
      expect(countNonBlankEntries(overlongSpaces)).toBe(
        normalizeBatchInput(overlongSpaces).totalEntriesFound,
      );
    });

    it("matches normalizeBatchInput counts at 5,000 and 5,001 entries", () => {
      const atLimit = Array.from({ length: MAX_BATCH_LINES }, () => "AAA-1234").join("\n");
      const overLimit = `${atLimit}\nAAA-1234`;
      expect(countNonBlankEntries(atLimit)).toBe(MAX_BATCH_LINES);
      expect(countNonBlankEntries(atLimit)).toBe(
        normalizeBatchInput(atLimit).totalEntriesFound,
      );
      expect(countNonBlankEntries(overLimit)).toBe(MAX_BATCH_LINES + 1);
      expect(countNonBlankEntries(overLimit)).toBe(
        normalizeBatchInput(overLimit).totalEntriesFound,
      );
    });
  });

  describe("truncateDisplay", () => {
    it("returns strings unchanged when shorter than or equal to maxLength", () => {
      expect(truncateDisplay("", 10)).toBe("");
      expect(truncateDisplay("L17110MH1973PLC019786", 21)).toBe("L17110MH1973PLC019786");
      expect(truncateDisplay("AAA-1234", 20)).toBe("AAA-1234");
    });

    it("truncates strings longer than maxLength and appends Indian-grouped character count", () => {
      expect(truncateDisplay("ABCDEFGHIJ", 4)).toBe("ABCD… (10 chars)");
      const giant = "A".repeat(100_000);
      expect(truncateDisplay(giant, 6)).toBe("AAAAAA… (1,00,000 chars)");
    });
  });

  describe("summarizeIssues", () => {
    it("returns 'None' when there are no issues", () => {
      expect(summarizeIssues([])).toBe("None");
    });

    it("returns dedicated labels for single foreign-ID or line-too-long issues", () => {
      const foreign: ValidationIssue[] = [
        {
          code: "FOREIGN_IDENTIFIER_UNSUPPORTED",
          segment: "format",
          message: "Foreign ID",
          severity: "error",
        },
      ];
      const tooLong: ValidationIssue[] = [
        {
          code: "LINE_TOO_LONG",
          segment: "length",
          message: "Too long",
          severity: "error",
        },
      ];
      expect(summarizeIssues(foreign)).toBe("Foreign ID unsupported");
      expect(summarizeIssues(tooLong)).toBe("Line too long");
    });

    it("formats singular, plural, mixed error/review counts, and warning fallbacks", () => {
      const oneError: ValidationIssue[] = [
        {
          code: "CIN_INVALID_LENGTH",
          segment: "length",
          message: "Bad length",
          severity: "error",
        },
      ];
      const oneReview: ValidationIssue[] = [
        {
          code: "CIN_UNKNOWN_STATE_CODE",
          segment: "state",
          message: "Unknown state",
          severity: "review",
        },
      ];
      const mixed: ValidationIssue[] = [
        ...oneError,
        {
          code: "CIN_INVALID_LISTING_MARKER",
          segment: "listing",
          message: "Bad listing",
          severity: "error",
        },
        {
          code: "CIN_INVALID_ROC_NUMBER",
          segment: "rocNumber",
          message: "Bad ROC",
          severity: "error",
        },
        ...oneReview,
        {
          code: "CIN_UNKNOWN_COMPANY_TYPE_CODE",
          segment: "companyType",
          message: "Unknown type",
          severity: "review",
        },
      ];
      const multiWithForeign: ValidationIssue[] = [
        {
          code: "FOREIGN_IDENTIFIER_UNSUPPORTED",
          segment: "format",
          message: "Foreign ID",
          severity: "error",
        },
        {
          code: "INVISIBLE_UNICODE",
          segment: "input",
          message: "Invisible char",
          severity: "review",
        },
      ];
      const oneWarning: ValidationIssue[] = [
        {
          code: "INVISIBLE_UNICODE",
          segment: "input",
          message: "Warn 1",
          severity: "warning",
        },
      ];
      const twoWarnings: ValidationIssue[] = [
        ...oneWarning,
        {
          code: "INVISIBLE_UNICODE",
          segment: "input",
          message: "Warn 2",
          severity: "warning",
        },
      ];

      expect(summarizeIssues(oneError)).toBe("1 error");
      expect(summarizeIssues(oneReview)).toBe("1 review item");
      expect(summarizeIssues(mixed)).toBe("3 errors · 2 review items");
      expect(summarizeIssues(multiWithForeign)).toBe("1 error · 1 review item");
      expect(summarizeIssues(oneWarning)).toBe("1 warning");
      expect(summarizeIssues(twoWarnings)).toBe("2 warnings");
    });
  });

  describe("shortCompanyType", () => {
    it("returns an em dash when code is null or empty", () => {
      expect(shortCompanyType(null, null)).toBe("—");
      expect(shortCompanyType(null, "Public Limited Company")).toBe("—");
      expect(shortCompanyType("", "Something")).toBe("—");
    });

    it("maps all 12 known MoSPI company-type codes to concise labels", () => {
      expect(shortCompanyType("PLC", "ignored")).toBe("Public Ltd");
      expect(shortCompanyType("PTC", "ignored")).toBe("Private Ltd");
      expect(shortCompanyType("OPC", "ignored")).toBe("One Person Co.");
      expect(shortCompanyType("GOI", "ignored")).toBe("Union Govt. Co.");
      expect(shortCompanyType("SGC", "ignored")).toBe("State Govt. Co.");
      expect(shortCompanyType("FLC", "ignored")).toBe("Foreign Public Co.");
      expect(shortCompanyType("FTC", "ignored")).toBe("Foreign Private Co.");
      expect(shortCompanyType("ULL", "ignored")).toBe("Unlimited Public");
      expect(shortCompanyType("ULT", "ignored")).toBe("Unlimited Private");
      expect(shortCompanyType("GAP", "ignored")).toBe("Guarantee Public");
      expect(shortCompanyType("GAT", "ignored")).toBe("Guarantee Private");
      expect(shortCompanyType("NPL", "ignored")).toBe("Sec. 25 / Not-for-Profit");
    });

    it("falls back to fullName or Unknown (CODE) for unmapped codes", () => {
      expect(shortCompanyType("ZZZ", "Custom Entity Type")).toBe(
        "Custom Entity Type",
      );
      expect(shortCompanyType("XYZ", null)).toBe("Unknown (XYZ)");
    });
  });
});
