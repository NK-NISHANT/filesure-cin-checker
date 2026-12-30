import { lookupCompanyType } from "../data/companyTypes.ts";
import { lookupStateCode } from "../data/stateCodes.ts";
import type {
  IdentifierResult,
  ValidationIssue,
} from "../types/identifier.ts";
import { truncateDisplay } from "../utils/batchHelpers.ts";
import { ProvenanceTag } from "./StatusBadges.tsx";

interface ResultDiagnosticsProps {
  result: IdentifierResult;
}

const ACCENT_BORDER_BY_STATUS = {
  valid: "border-l-valid-dot",
  invalid: "border-l-invalid-dot",
  review: "border-l-review-dot",
} as const;

const ISSUE_BADGE_STYLE = {
  error: "border-invalid-border bg-invalid-bg text-invalid-text",
  review: "border-review-border bg-review-bg text-review-text",
  warning: "border-border bg-muted text-ink-secondary",
} as const;

function SegmentTile({
  label,
  value,
  sublabel,
  tone,
  tag,
}: {
  label: string;
  value: string;
  sublabel?: string | undefined;
  tone: "ok" | "review" | "error";
  tag?: React.ReactNode | undefined;
}) {
  const toneClass =
    tone === "error"
      ? "border-invalid-border bg-invalid-bg/70 text-invalid-text"
      : tone === "review"
        ? "border-review-border bg-review-bg/70 text-review-text"
        : "border-border bg-surface text-ink-primary";

  return (
    <div className={`min-w-0 rounded-lg border px-3 py-2 ${toneClass}`}>
      <div className="flex items-center justify-between gap-1.5">
        <span className="truncate text-[11px] font-medium text-ink-muted">
          {label}
        </span>
        {tag}
      </div>
      <p className="mt-0.5 break-all font-mono text-[13px] font-medium">
        {value}
      </p>
      {sublabel && (
        <p className="mt-0.5 break-words text-[11px] text-ink-secondary">
          {sublabel}
        </p>
      )}
    </div>
  );
}

function IssueRow({ issue }: { issue: ValidationIssue }) {
  return (
    <li className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-2.5">
      <span
        className={`inline-flex w-fit shrink-0 items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.03em] ${ISSUE_BADGE_STYLE[issue.severity]}`}
      >
        {issue.severity}
      </span>
      <div className="min-w-0 text-[12px] leading-relaxed text-ink-body">
        <span className="break-all font-mono text-[11px] font-semibold text-ink-primary">
          {issue.code}
        </span>
        <span className="mx-1.5 text-ink-muted">—</span>
        <span className="break-words">{issue.message}</span>
      </div>
    </li>
  );
}

export function ResultDiagnostics({ result }: ResultDiagnosticsProps) {
  const accentBorder = ACCENT_BORDER_BY_STATUS[result.status];

  const stateProvenance =
    result.entityType === "CIN" && result.decoded?.stateCode
      ? lookupStateCode(result.decoded.stateCode)?.provenance
      : undefined;
  const companyProvenance =
    result.entityType === "CIN" && result.decoded?.companyTypeCode
      ? lookupCompanyType(result.decoded.companyTypeCode)?.provenance
      : undefined;

  return (
    <div
      className={`min-w-0 rounded-lg border border-border border-l-4 bg-canvas p-3.5 sm:p-4 ${accentBorder}`}
    >
      <div className="mb-3 grid grid-cols-1 gap-2 text-[12px] sm:grid-cols-2">
        <div className="min-w-0">
          <span className="text-ink-muted">Original input: </span>
          <span className="break-all font-mono text-ink-primary">
            {truncateDisplay(result.originalInput, 200)}
          </span>
        </div>
        <div className="min-w-0">
          <span className="text-ink-muted">Normalized input: </span>
          <span className="break-all font-mono text-ink-primary">
            {result.normalizedInput.length > 0
              ? truncateDisplay(result.normalizedInput, 200)
              : "—"}
          </span>
        </div>
      </div>

      {result.entityType === "CIN" && result.decoded !== null && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <SegmentTile
            label="Listing marker (1)"
            value={result.decoded.listingCode ?? "— (invalid)"}
            sublabel={
              result.decoded.listingStatus
                ? `${result.decoded.listingStatus} marker`
                : "Expected L or U"
            }
            tone={result.decoded.listingCode === null ? "error" : "ok"}
          />
          <SegmentTile
            label="Industry / NIC (2–6)"
            value={result.decoded.industryCode ?? "— (invalid)"}
            sublabel={
              result.decoded.industryCode === "00000"
                ? "All-zero NIC (review)"
                : result.decoded.industryCode
                  ? "5-digit numeric"
                  : "Expected 5 digits"
            }
            tone={
              result.decoded.industryCode === null
                ? "error"
                : result.decoded.industryCode === "00000"
                  ? "review"
                  : "ok"
            }
          />
          <SegmentTile
            label="State / UT (7–8)"
            value={result.decoded.stateCode ?? "— (invalid)"}
            sublabel={
              result.decoded.stateCodeStatus === "invalid_format"
                ? "Expected 2 ASCII letters"
                : result.decoded.stateName ?? "Unknown (review)"
            }
            tone={
              result.decoded.stateCodeStatus === "invalid_format"
                ? "error"
                : result.decoded.stateCodeStatus === "unknown"
                  ? "review"
                  : "ok"
            }
            tag={<ProvenanceTag status={result.decoded.stateCodeStatus} />}
          />
          <SegmentTile
            label="Inc. year (9–12)"
            value={result.decoded.incorporationYear ?? "— (invalid)"}
            sublabel={
              result.decoded.incorporationYear === null
                ? "See issue details"
                : Number.parseInt(result.decoded.incorporationYear, 10) < 1850
                  ? "Pre-1850 (review)"
                  : "4-digit year"
            }
            tone={
              result.decoded.incorporationYear === null
                ? "error"
                : Number.parseInt(result.decoded.incorporationYear, 10) < 1850
                  ? "review"
                  : "ok"
            }
          />
          <SegmentTile
            label="Company type (13–15)"
            value={result.decoded.companyTypeCode ?? "— (invalid)"}
            sublabel={
              result.decoded.companyTypeStatus === "invalid_format"
                ? "Expected 3 ASCII letters"
                : result.decoded.companyTypeName ?? "Unknown (review)"
            }
            tone={
              result.decoded.companyTypeStatus === "invalid_format"
                ? "error"
                : result.decoded.companyTypeStatus === "unknown"
                  ? "review"
                  : "ok"
            }
            tag={<ProvenanceTag status={result.decoded.companyTypeStatus} />}
          />
          <SegmentTile
            label="ROC reg. no. (16–21)"
            value={result.decoded.rocRegistrationNumber ?? "— (invalid)"}
            sublabel={
              result.decoded.rocRegistrationNumber === "000000"
                ? "All-zero ROC (review)"
                : result.decoded.rocRegistrationNumber
                  ? "6-digit sequence"
                  : "Expected 6 digits"
            }
            tone={
              result.decoded.rocRegistrationNumber === null
                ? "error"
                : result.decoded.rocRegistrationNumber === "000000"
                  ? "review"
                  : "ok"
            }
          />
        </div>
      )}

      {result.entityType === "CIN" && result.decoded === null && (
        <p className="rounded-lg border border-border bg-surface px-3 py-2 text-[12px] text-ink-secondary">
          Segment breakdown unavailable because the input length is not 21
          characters (segment positions are not reliable).
        </p>
      )}

      {result.entityType === "LLPIN" && result.decoded !== null && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <SegmentTile
              label="Prefix (chars 1–3)"
              value={result.decoded.prefix}
              tone="ok"
            />
            <SegmentTile
              label="Serial number (chars 4–7)"
              value={result.decoded.serialNumber}
              sublabel={
                result.decoded.serialNumber === "0000"
                  ? "All-zero serial (review)"
                  : undefined
              }
              tone={result.decoded.serialNumber === "0000" ? "review" : "ok"}
            />
            <SegmentTile
              label="Formatted identifier"
              value={result.decoded.formattedIdentifier}
              tone="ok"
            />
          </div>
          <p className="text-[12px] text-ink-muted">
            Listing marker, state, incorporation year, and company type are{" "}
            <span className="font-medium text-ink-secondary">
              Not applicable (LLP)
            </span>{" "}
            — LLPIN does not encode these fields.
          </p>
        </div>
      )}

      {result.entityType === "LLPIN" && result.decoded === null && (
        <p className="rounded-lg border border-border bg-surface px-3 py-2 text-[12px] text-ink-secondary">
          LLPIN fields could not be decoded cleanly because the identifier failed
          structural or hidden-character checks.
        </p>
      )}

      {result.entityType === "CIN" &&
        (stateProvenance &&
          result.decoded?.stateCodeStatus !== "current" ||
          (companyProvenance &&
            result.decoded?.companyTypeStatus === "legacy")) && (
          <div className="mt-3 space-y-1 rounded-lg border border-border bg-surface px-3 py-2 text-[11px] leading-relaxed text-ink-secondary">
            {stateProvenance &&
              result.decoded?.stateCodeStatus !== "current" && (
                <p>
                  <span className="font-semibold text-ink-primary">
                    State code note ({result.decoded?.stateCode}):
                  </span>{" "}
                  {stateProvenance.note}
                </p>
              )}
            {companyProvenance &&
              result.decoded?.companyTypeStatus === "legacy" && (
                <p>
                  <span className="font-semibold text-ink-primary">
                    Company type note ({result.decoded?.companyTypeCode}):
                  </span>{" "}
                  {companyProvenance.note}
                </p>
              )}
          </div>
        )}

      <div className="mt-3 border-t border-border pt-3">
        {result.issues.length > 0 ? (
          <ul className="space-y-2">
            {result.issues.map((issue, idx) => (
              <IssueRow key={`${result.id}-${issue.code}-${idx}`} issue={issue} />
            ))}
          </ul>
        ) : (
          <p className="text-[12px] text-ink-secondary">
            No structural issues found. Format validity does not confirm MCA
            registration, active status, or live listing status.
          </p>
        )}
      </div>
    </div>
  );
}
