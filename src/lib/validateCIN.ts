import {
  CIN_LENGTH,
  MIN_COMPANIES_ACT_YEAR,
  type CINDecoded,
  type ValidationIssue,
  type ValidationOptions,
  type ValidationOutcome,
  type ValidationStatus,
} from "../types/identifier.ts";
import { decodeCIN } from "./decodeCIN.ts";
import { parseCINSegments } from "./parseCINSegments.ts";

const FIVE_DIGITS = /^[0-9]{5}$/;
const TWO_LETTERS = /^[A-Z]{2}$/;
const FOUR_DIGITS = /^[0-9]{4}$/;
const THREE_LETTERS = /^[A-Z]{3}$/;
const SIX_DIGITS = /^[0-9]{6}$/;

function assertValidReferenceYear(referenceYear: number): void {
  if (!Number.isInteger(referenceYear) || referenceYear < 1 || referenceYear > 9999) {
    throw new RangeError(
      `referenceYear must be an integer between 1 and 9999; received ${String(referenceYear)}.`,
    );
  }
}

function statusFromIssues(issues: readonly ValidationIssue[]): ValidationStatus {
  if (issues.some((issue) => issue.severity === "error")) {
    return "invalid";
  }
  if (issues.some((issue) => issue.severity === "review")) {
    return "review";
  }
  return "valid";
}

export function validateCIN(
  normalizedInput: string,
  options: ValidationOptions,
): ValidationOutcome<CINDecoded> {
  assertValidReferenceYear(options.referenceYear);

  const segments = parseCINSegments(normalizedInput);
  if (!segments) {
    return {
      status: "invalid",
      decoded: null,
      issues: [
        {
          code: "CIN_INVALID_LENGTH",
          segment: "length",
          severity: "error",
          message: `CIN must contain exactly ${CIN_LENGTH} characters (received ${normalizedInput.length}).`,
        },
      ],
    };
  }

  const decoded = decodeCIN(segments);
  const issues: ValidationIssue[] = [];

  if (decoded.listingCode === null) {
    issues.push({
      code: "CIN_INVALID_LISTING_MARKER",
      segment: "listing",
      severity: "error",
      message: `Listing marker (character 1) must be L or U (received "${segments.listingMarker}").`,
    });
  }

  if (!FIVE_DIGITS.test(segments.industryCode)) {
    issues.push({
      code: "CIN_INVALID_INDUSTRY_CODE",
      segment: "industry",
      severity: "error",
      message: `Industry/NIC code (characters 2-6) must contain 5 digits (received "${segments.industryCode}").`,
    });
  } else if (segments.industryCode === "00000") {
    issues.push({
      code: "CIN_ALL_ZERO_NIC",
      segment: "industry",
      severity: "review",
      message:
        "Industry/NIC code is all zeros (00000) and requires manual verification against MCA records.",
    });
  }

  if (!TWO_LETTERS.test(segments.stateCode)) {
    issues.push({
      code: "CIN_INVALID_STATE_CODE_FORMAT",
      segment: "state",
      severity: "error",
      message: `State/UT code (characters 7-8) must contain 2 ASCII letters (received "${segments.stateCode}").`,
    });
  } else if (decoded.stateCodeStatus === "unknown") {
    issues.push({
      code: "CIN_UNKNOWN_STATE_CODE",
      segment: "state",
      severity: "review",
      message: `Unrecognised state/UT code: ${segments.stateCode}. The identifier requires further verification.`,
    });
  }

  if (!FOUR_DIGITS.test(segments.incorporationYear)) {
    issues.push({
      code: "CIN_INVALID_YEAR_FORMAT",
      segment: "year",
      severity: "error",
      message: `Incorporation year (characters 9-12) must contain 4 digits (received "${segments.incorporationYear}").`,
    });
  } else if (segments.incorporationYear === "0000") {
    decoded.incorporationYear = null;
    issues.push({
      code: "CIN_ZERO_YEAR",
      segment: "year",
      severity: "error",
      message: "Incorporation year cannot be 0000.",
    });
  } else {
    const numericYear = Number.parseInt(segments.incorporationYear, 10);
    if (numericYear > options.referenceYear) {
      decoded.incorporationYear = null;
      issues.push({
        code: "CIN_FUTURE_YEAR",
        segment: "year",
        severity: "error",
        message: `Incorporation year ${segments.incorporationYear} is in the future (reference year ${options.referenceYear}).`,
      });
    } else if (numericYear < MIN_COMPANIES_ACT_YEAR) {
      issues.push({
        code: "CIN_PRE_ACT_YEAR",
        segment: "year",
        severity: "review",
        message: `Incorporation year ${segments.incorporationYear} precedes ${MIN_COMPANIES_ACT_YEAR} and requires manual verification.`,
      });
    }
  }

  if (!THREE_LETTERS.test(segments.companyTypeCode)) {
    issues.push({
      code: "CIN_INVALID_COMPANY_TYPE_FORMAT",
      segment: "companyType",
      severity: "error",
      message: `Company type code (characters 13-15) must contain 3 ASCII letters (received "${segments.companyTypeCode}").`,
    });
  } else if (decoded.companyTypeStatus === "unknown") {
    issues.push({
      code: "CIN_UNKNOWN_COMPANY_TYPE_CODE",
      segment: "companyType",
      severity: "review",
      message: `Unrecognised company type code: ${segments.companyTypeCode}. The identifier requires further verification.`,
    });
  }

  if (!SIX_DIGITS.test(segments.rocRegistrationNumber)) {
    issues.push({
      code: "CIN_INVALID_ROC_NUMBER",
      segment: "rocNumber",
      severity: "error",
      message: `ROC registration number (characters 16-21) must contain 6 digits (received "${segments.rocRegistrationNumber}").`,
    });
  } else if (segments.rocRegistrationNumber === "000000") {
    issues.push({
      code: "CIN_ALL_ZERO_ROC_NUMBER",
      segment: "rocNumber",
      severity: "review",
      message:
        "ROC registration number is all zeros (000000) and requires manual verification against MCA records.",
    });
  }

  // Cross-segment pairs such as L+OPC or L+PTC are intentionally not rejected (Part C).

  return {
    status: statusFromIssues(issues),
    issues,
    decoded,
  };
}
