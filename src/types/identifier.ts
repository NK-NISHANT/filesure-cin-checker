export const MAX_LINE_LENGTH = 256;
export const MAX_BATCH_LINES = 5000;
export const RESULTS_PER_PAGE = 50;
export const MIN_COMPANIES_ACT_YEAR = 1850;
export const CIN_LENGTH = 21;

export type ValidationStatus = "valid" | "invalid" | "review";
export type IssueSeverity = "error" | "review" | "warning";

export type IdentifierSegment =
  | "input"
  | "length"
  | "format"
  | "listing"
  | "industry"
  | "state"
  | "year"
  | "companyType"
  | "rocNumber"
  | "llpinPrefix"
  | "llpinSeparator"
  | "llpinSerial";

export type ValidationIssueCode =
  | "LINE_TOO_LONG"
  | "BATCH_LIMIT_EXCEEDED"
  | "INVISIBLE_UNICODE"
  | "FOREIGN_IDENTIFIER_UNSUPPORTED"
  | "UNRECOGNIZED_IDENTIFIER"
  | "CIN_INVALID_LENGTH"
  | "CIN_INVALID_LISTING_MARKER"
  | "CIN_INVALID_INDUSTRY_CODE"
  | "CIN_ALL_ZERO_NIC"
  | "CIN_INVALID_STATE_CODE_FORMAT"
  | "CIN_UNKNOWN_STATE_CODE"
  | "CIN_INVALID_YEAR_FORMAT"
  | "CIN_ZERO_YEAR"
  | "CIN_PRE_ACT_YEAR"
  | "CIN_FUTURE_YEAR"
  | "CIN_INVALID_COMPANY_TYPE_FORMAT"
  | "CIN_UNKNOWN_COMPANY_TYPE_CODE"
  | "CIN_INVALID_ROC_NUMBER"
  | "CIN_ALL_ZERO_ROC_NUMBER"
  | "LLPIN_INVALID_PREFIX"
  | "LLPIN_INVALID_SEPARATOR"
  | "LLPIN_INVALID_SUFFIX"
  | "LLPIN_ZERO_SERIAL";

export interface ValidationIssue {
  code: ValidationIssueCode;
  segment: IdentifierSegment;
  message: string;
  severity: IssueSeverity;
}

export type StateCodeStatus =
  | "current"
  | "legacy"
  | "alias"
  | "secondary_observation";

export type CompanyTypeStatus = "current" | "legacy";

export type EvidenceSourceId =
  | "mca_june_2024_table"
  | "mca_cdm_metadata"
  | "mospi_asi_manual"
  | "mca_incorporation_certificate"
  | "issuer_government_disclosure"
  | "secondary_registry_observation";

export interface ReferenceProvenance {
  sourceId: EvidenceSourceId;
  note: string;
  examples?: readonly string[];
}

export interface StateCodeEntry {
  code: string;
  name: string;
  status: StateCodeStatus;
  provenance: ReferenceProvenance;
}

export interface CompanyTypeEntry {
  code: string;
  name: string;
  status: CompanyTypeStatus;
  provenance: ReferenceProvenance;
}

export interface CINSegments {
  listingMarker: string;
  industryCode: string;
  stateCode: string;
  incorporationYear: string;
  companyTypeCode: string;
  rocRegistrationNumber: string;
}

export interface CINDecoded {
  listingCode: "L" | "U" | null;
  listingStatus: "Listed" | "Unlisted" | null;
  industryCode: string | null;
  stateCode: string | null;
  stateName: string | null;
  stateCodeStatus: StateCodeStatus | "invalid_format" | "unknown";
  incorporationYear: string | null;
  companyTypeCode: string | null;
  companyTypeName: string | null;
  companyTypeStatus: CompanyTypeStatus | "invalid_format" | "unknown";
  rocRegistrationNumber: string | null;
}

export interface LLPINDecoded {
  prefix: string;
  serialNumber: string;
  formattedIdentifier: string;
}

interface ResultBase {
  id: string;
  lineNumber: number;
  originalInput: string;
  normalizedInput: string;
  status: ValidationStatus;
  issues: ValidationIssue[];
}

export interface CINResult extends ResultBase {
  entityType: "CIN";
  decoded: CINDecoded | null;
}

export interface LLPINResult extends ResultBase {
  entityType: "LLPIN";
  decoded: LLPINDecoded | null;
}

export interface UnknownResult extends ResultBase {
  entityType: "UNKNOWN";
  decoded: null;
}

export type IdentifierResult = CINResult | LLPINResult | UnknownResult;

export interface BatchSummary {
  processed: number;
  valid: number;
  invalid: number;
  review: number;
  cin: number;
  llpin: number;
  unknown: number;
}

export interface BatchResult {
  results: IdentifierResult[];
  summary: BatchSummary;
  batchError: ValidationIssue | null;
  totalEntriesFound: number;
  maxBatchLines: number;
}

export interface ValidationOptions {
  referenceYear: number;
}

export interface NormalizedLine {
  lineNumber: number;
  originalInput: string;
  normalizedInput: string;
  isBlank: boolean;
  tooLong: boolean;
  invisibleCharacters: string[];
}

export type DetectedCandidate = "CIN" | "LLPIN" | "FOREIGN" | "UNKNOWN";

export interface ValidationOutcome<TDecoded> {
  status: ValidationStatus;
  issues: ValidationIssue[];
  decoded: TDecoded | null;
}
