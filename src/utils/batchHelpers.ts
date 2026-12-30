import { splitPhysicalLines, trimAsciiWhitespace } from "../lib/normalizeInput.ts";
import {
  MAX_LINE_LENGTH,
  type ValidationIssue,
} from "../types/identifier.ts";

export const SAMPLE_BATCH = [
  "L17110MH1973PLC019786",
  "U63030RJ2019OPC066391",
  "",
  "L85195TG1984PLC004507",
  "L31100OR2016PLC025892",
  "U45200CT2009PTC021276",
  "aaa1234",
  "",
  "L17110MH1973PLC019786",
  "U17110LA2020PTC123456",
  "X17110ZZ2027XYZ01A786",
  "L17110MH1973PLC01978",
  "F04662",
  "AAA-0000",
].join("\n");

export const SAMPLE_PLACEHOLDER = [
  "L17110MH1973PLC019786",
  "U74900DL2015PTC282029",
  "U63030RJ2019OPC066391",
  "AAA-1234",
  "AAB-3882",
].join("\n");

/**
 * Counts non-blank entries using the exact same physical line split and
 * ASCII trim rules as `normalizeBatchInput` in the Phase 2 engine.
 */
export function countNonBlankEntries(rawInput: string): number {
  const rawLines = splitPhysicalLines(rawInput);
  let count = 0;
  for (let i = 0; i < rawLines.length; i += 1) {
    const rawLine = rawLines[i] ?? "";
    if (rawLine.length > MAX_LINE_LENGTH || trimAsciiWhitespace(rawLine).length > 0) {
      count += 1;
    }
  }
  return count;
}

export function truncateDisplay(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength)}… (${value.length.toLocaleString("en-IN")} chars)`;
}

export function summarizeIssues(issues: readonly ValidationIssue[]): string {
  if (issues.length === 0) {
    return "None";
  }
  const foreign = issues.find((i) => i.code === "FOREIGN_IDENTIFIER_UNSUPPORTED");
  if (foreign && issues.length === 1) {
    return "Foreign ID unsupported";
  }
  const lineTooLong = issues.find((i) => i.code === "LINE_TOO_LONG");
  if (lineTooLong && issues.length === 1) {
    return "Line too long";
  }
  const errors = issues.filter((i) => i.severity === "error").length;
  const reviews = issues.filter((i) => i.severity === "review").length;
  const parts: string[] = [];
  if (errors > 0) {
    parts.push(`${errors} ${errors === 1 ? "error" : "errors"}`);
  }
  if (reviews > 0) {
    parts.push(`${reviews} ${reviews === 1 ? "review item" : "review items"}`);
  }
  if (parts.length === 0) {
    return `${issues.length} ${issues.length === 1 ? "warning" : "warnings"}`;
  }
  return parts.join(" · ");
}

const SHORT_COMPANY_TYPE_LABELS: Readonly<Record<string, string>> = {
  PLC: "Public Ltd",
  PTC: "Private Ltd",
  OPC: "One Person Co.",
  GOI: "Union Govt. Co.",
  SGC: "State Govt. Co.",
  FLC: "Foreign Public Co.",
  FTC: "Foreign Private Co.",
  ULL: "Unlimited Public",
  ULT: "Unlimited Private",
  GAP: "Guarantee Public",
  GAT: "Guarantee Private",
  NPL: "Sec. 25 / Not-for-Profit",
};

export function shortCompanyType(code: string | null, fullName: string | null): string {
  if (!code) {
    return "—";
  }
  const short = SHORT_COMPANY_TYPE_LABELS[code];
  if (short) {
    return short;
  }
  return fullName ?? `Unknown (${code})`;
}
