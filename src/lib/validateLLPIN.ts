import type {
  LLPINDecoded,
  ValidationIssue,
  ValidationOutcome,
} from "../types/identifier.ts";

const LLPIN_EXACT_PATTERN = /^[A-Z]{3}-?[0-9]{4}$/;
const THREE_ASCII_LETTERS = /^[A-Z]{3}$/;
const FOUR_ASCII_DIGITS = /^[0-9]{4}$/;
const UNICODE_DASH_PATTERN = /[\u2010-\u2015\u2212]/;
const OTHER_INVALID_SEPARATOR_PATTERN = /[_\s]/;

function formatCodePoint(ch: string): string {
  return `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`;
}

export function validateLLPIN(
  normalizedInput: string,
): ValidationOutcome<LLPINDecoded> {
  if (LLPIN_EXACT_PATTERN.test(normalizedInput)) {
    const hasHyphen = normalizedInput.charAt(3) === "-";
    const prefix = normalizedInput.slice(0, 3);
    const serialNumber = hasHyphen
      ? normalizedInput.slice(4, 8)
      : normalizedInput.slice(3, 7);
    const decoded: LLPINDecoded = {
      prefix,
      serialNumber,
      formattedIdentifier: `${prefix}-${serialNumber}`,
    };

    if (serialNumber === "0000") {
      return {
        status: "review",
        decoded,
        issues: [
          {
            code: "LLPIN_ZERO_SERIAL",
            segment: "llpinSerial",
            severity: "review",
            message:
              "LLPIN serial suffix is 0000 and requires manual verification against MCA records.",
          },
        ],
      };
    }

    return {
      status: "valid",
      decoded,
      issues: [],
    };
  }

  const issues: ValidationIssue[] = [];

  const unicodeDashMatch = normalizedInput.match(UNICODE_DASH_PATTERN);
  if (unicodeDashMatch) {
    const dash = unicodeDashMatch[0];
    issues.push({
      code: "LLPIN_INVALID_SEPARATOR",
      segment: "llpinSeparator",
      severity: "error",
      message: `Invalid Unicode dash separator "${dash}" (${formatCodePoint(dash)}). Use a standard ASCII hyphen (-) or omit it.`,
    });
  } else if (OTHER_INVALID_SEPARATOR_PATTERN.test(normalizedInput)) {
    issues.push({
      code: "LLPIN_INVALID_SEPARATOR",
      segment: "llpinSeparator",
      severity: "error",
      message:
        "LLPIN cannot contain internal whitespace or underscores. Use a single ASCII hyphen (-) or omit it.",
    });
  }

  const hyphenParts = normalizedInput.split("-");
  if (
    hyphenParts.length > 2 ||
    normalizedInput.startsWith("-") ||
    normalizedInput.endsWith("-")
  ) {
    issues.push({
      code: "LLPIN_INVALID_SEPARATOR",
      segment: "llpinSeparator",
      severity: "error",
      message:
        "LLPIN may contain at most one ASCII hyphen between the 3-letter prefix and 4-digit suffix.",
    });
  } else if (hyphenParts.length === 2) {
    const prefix = hyphenParts[0] ?? "";
    const suffix = hyphenParts[1] ?? "";
    if (!THREE_ASCII_LETTERS.test(prefix)) {
      issues.push({
        code: "LLPIN_INVALID_PREFIX",
        segment: "llpinPrefix",
        severity: "error",
        message: `LLPIN prefix must contain exactly 3 ASCII letters (received "${prefix}").`,
      });
    }
    if (!FOUR_ASCII_DIGITS.test(suffix)) {
      issues.push({
        code: "LLPIN_INVALID_SUFFIX",
        segment: "llpinSerial",
        severity: "error",
        message: `LLPIN numeric suffix must contain exactly 4 ASCII digits (received "${suffix}").`,
      });
    }
  } else if (issues.length === 0) {
    const prefix = normalizedInput.slice(0, 3);
    const suffix = normalizedInput.slice(3);
    if (!THREE_ASCII_LETTERS.test(prefix)) {
      issues.push({
        code: "LLPIN_INVALID_PREFIX",
        segment: "llpinPrefix",
        severity: "error",
        message: `LLPIN prefix must contain exactly 3 ASCII letters (received "${prefix}").`,
      });
    }
    if (!FOUR_ASCII_DIGITS.test(suffix)) {
      issues.push({
        code: "LLPIN_INVALID_SUFFIX",
        segment: "llpinSerial",
        severity: "error",
        message: `LLPIN numeric suffix must contain exactly 4 ASCII digits (received "${suffix}").`,
      });
    }
  }

  if (issues.length === 0) {
    issues.push({
      code: "UNRECOGNIZED_IDENTIFIER",
      segment: "format",
      severity: "error",
      message: "Value does not match domestic LLPIN format (AAA-1234).",
    });
  }

  return {
    status: "invalid",
    decoded: null,
    issues,
  };
}
