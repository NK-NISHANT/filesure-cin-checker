import {
  MAX_BATCH_LINES,
  MAX_LINE_LENGTH,
  type BatchResult,
  type BatchSummary,
  type IdentifierResult,
  type ValidationIssue,
  type ValidationOptions,
  type ValidationStatus,
} from "../types/identifier.ts";
import { detectIdentifier } from "./detectIdentifier.ts";
import { normalizeBatchInput } from "./normalizeInput.ts";
import { validateCIN } from "./validateCIN.ts";
import { validateLLPIN } from "./validateLLPIN.ts";

const INDIA_TIME_ZONE = "Asia/Kolkata";

export function getIndiaReferenceYear(date: Date = new Date()): number {
  if (Number.isNaN(date.getTime())) {
    throw new RangeError("date must be a valid Date instance.");
  }
  const formattedYear = new Intl.DateTimeFormat("en-US", {
    timeZone: INDIA_TIME_ZONE,
    year: "numeric",
  }).format(date);
  return Number.parseInt(formattedYear, 10);
}

export function deriveStatus(
  issues: readonly ValidationIssue[],
): ValidationStatus {
  if (issues.some((issue) => issue.severity === "error")) {
    return "invalid";
  }
  if (issues.some((issue) => issue.severity === "review")) {
    return "review";
  }
  return "valid";
}

function createInvisibleUnicodeIssue(codePoints: readonly string[]): ValidationIssue {
  return {
    code: "INVISIBLE_UNICODE",
    segment: "input",
    severity: "error",
    message: `Contains invisible or non-standard Unicode character(s): ${codePoints.join(", ")}. Remove hidden characters and re-validate.`,
  };
}

export function processBatch(
  rawInput: string,
  options: ValidationOptions,
): BatchResult {
  if (
    !Number.isInteger(options.referenceYear) ||
    options.referenceYear < 1 ||
    options.referenceYear > 9999
  ) {
    throw new RangeError(
      `referenceYear must be an integer between 1 and 9999; received ${String(options.referenceYear)}.`,
    );
  }

  const { lines, totalEntriesFound, exceedsLimit } = normalizeBatchInput(rawInput);
  const results: IdentifierResult[] = [];

  const summary: BatchSummary = {
    processed: 0,
    valid: 0,
    invalid: 0,
    review: 0,
    cin: 0,
    llpin: 0,
    unknown: 0,
  };

  if (exceedsLimit) {
    return {
      results,
      summary,
      batchError: {
        code: "BATCH_LIMIT_EXCEEDED",
        segment: "input",
        severity: "error",
        message: `Batch exceeds maximum supported limit of ${MAX_BATCH_LINES} identifiers (received ${totalEntriesFound}). Remove extra entries and retry; no entries were processed.`,
      },
      totalEntriesFound,
      maxBatchLines: MAX_BATCH_LINES,
    };
  }

  for (const line of lines) {
    const id = `line-${line.lineNumber}`;
    let result: IdentifierResult;

    if (line.tooLong) {
      result = {
        id,
        lineNumber: line.lineNumber,
        originalInput: line.originalInput,
        normalizedInput: "",
        entityType: "UNKNOWN",
        status: "invalid",
        decoded: null,
        issues: [
          {
            code: "LINE_TOO_LONG",
            segment: "length",
            severity: "error",
            message: `Line exceeds maximum supported length of ${MAX_LINE_LENGTH} characters (received ${line.originalInput.length}).`,
          },
        ],
      };
    } else {
      const invisibleIssues =
        line.invisibleCharacters.length > 0
          ? [createInvisibleUnicodeIssue(line.invisibleCharacters)]
          : [];
      const candidate = detectIdentifier(line.normalizedInput);

      if (candidate === "CIN") {
        const outcome = validateCIN(line.normalizedInput, options);
        const issues = [...invisibleIssues, ...outcome.issues];
        result = {
          id,
          lineNumber: line.lineNumber,
          originalInput: line.originalInput,
          normalizedInput: line.normalizedInput,
          entityType: "CIN",
          status: deriveStatus(issues),
          issues,
          decoded: outcome.decoded,
        };
      } else if (candidate === "LLPIN") {
        const outcome = validateLLPIN(line.normalizedInput);
        const issues = [...invisibleIssues, ...outcome.issues];
        result = {
          id,
          lineNumber: line.lineNumber,
          originalInput: line.originalInput,
          normalizedInput: line.normalizedInput,
          entityType: "LLPIN",
          status: deriveStatus(issues),
          issues,
          decoded: invisibleIssues.length > 0 ? null : outcome.decoded,
        };
      } else if (candidate === "FOREIGN") {
        const issues: ValidationIssue[] = [
          ...invisibleIssues,
          {
            code: "FOREIGN_IDENTIFIER_UNSUPPORTED",
            segment: "format",
            severity: "error",
            message:
              "Looks like a foreign entity identifier (FCRN/FLLPIN), not a domestic CIN or LLPIN. Foreign entity numbers are outside this tool's scope; verify via MCA Master Data.",
          },
        ];
        result = {
          id,
          lineNumber: line.lineNumber,
          originalInput: line.originalInput,
          normalizedInput: line.normalizedInput,
          entityType: "UNKNOWN",
          status: "invalid",
          issues,
          decoded: null,
        };
      } else {
        const issues: ValidationIssue[] = [
          ...invisibleIssues,
          {
            code: "UNRECOGNIZED_IDENTIFIER",
            segment: "format",
            severity: "error",
            message:
              "Value does not resemble a 21-character domestic CIN or an LLPIN (AAA-1234).",
          },
        ];
        result = {
          id,
          lineNumber: line.lineNumber,
          originalInput: line.originalInput,
          normalizedInput: line.normalizedInput,
          entityType: "UNKNOWN",
          status: "invalid",
          issues,
          decoded: null,
        };
      }
    }

    results.push(result);
    summary.processed += 1;
    summary[result.status] += 1;
    if (result.entityType === "CIN") {
      summary.cin += 1;
    } else if (result.entityType === "LLPIN") {
      summary.llpin += 1;
    } else {
      summary.unknown += 1;
    }
  }

  return {
    results,
    summary,
    batchError: null,
    totalEntriesFound,
    maxBatchLines: MAX_BATCH_LINES,
  };
}
