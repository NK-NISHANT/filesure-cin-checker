import type { DetectedCandidate } from "../types/identifier.ts";

const CIN_DIGIT_PREFIX_PATTERN = /^[LU][0-9]/;
const CIN_TRUNCATED_PREFIX_PATTERN = /^[LU][0-9]{4,}/;
const FOREIGN_ID_PATTERN = /^F[0-9]{4,7}$/;
const LLPIN_EXACT_PATTERN = /^[A-Z]{3}-?[0-9]{4}$/;
const LLPIN_SEPARATOR_HINT_PATTERN = /[-_\s\u2010-\u2015\u2212]/;
const LLPIN_ALPHA_DIGIT_PATTERN = /^[A-Z]+[0-9][A-Z0-9]*$/;

export function detectIdentifier(normalizedInput: string): DetectedCandidate {
  const len = normalizedInput.length;

  // Route malformed CIN candidates before LLPIN so hyphenated/spaced CINs get CIN errors,
  // without hijacking L/U-prefixed LLPIN typos like LLP-123456.
  if (
    len >= 15 ||
    (CIN_DIGIT_PREFIX_PATTERN.test(normalizedInput) && len >= 10) ||
    CIN_TRUNCATED_PREFIX_PATTERN.test(normalizedInput)
  ) {
    return "CIN";
  }

  if (FOREIGN_ID_PATTERN.test(normalizedInput)) {
    return "FOREIGN";
  }

  if (LLPIN_EXACT_PATTERN.test(normalizedInput)) {
    return "LLPIN";
  }

  if (
    len >= 5 &&
    len <= 12 &&
    LLPIN_SEPARATOR_HINT_PATTERN.test(normalizedInput)
  ) {
    return "LLPIN";
  }

  if (len >= 6 && len <= 8 && LLPIN_ALPHA_DIGIT_PATTERN.test(normalizedInput)) {
    return "LLPIN";
  }

  return "UNKNOWN";
}
