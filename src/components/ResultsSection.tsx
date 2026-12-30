import { Fragment, useRef, type RefObject } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react";
import {
  RESULTS_PER_PAGE,
  type BatchResult,
  type IdentifierResult,
} from "../types/identifier.ts";
import {
  shortCompanyType,
  summarizeIssues,
  truncateDisplay,
} from "../utils/batchHelpers.ts";
import { BatchErrorBanner } from "./BatchErrorBanner.tsx";
import { BatchSummary } from "./BatchSummary.tsx";
import { ResultDiagnostics } from "./ResultDiagnostics.tsx";
import {
  EntityBadge,
  ProvenanceTag,
  StatusBadge,
} from "./StatusBadges.tsx";

interface ResultsSectionProps {
  batchResult: BatchResult;
  referenceYear: number;
  currentPage: number;
  expandedIds: ReadonlySet<string>;
  headingRef?: RefObject<HTMLHeadingElement | null> | undefined;
  onPageChange: (page: number) => void;
  onToggleExpand: (id: string) => void;
  onReturnToInput: () => void;
}

function getPageWindow(currentPage: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) {
    pages.push("ellipsis");
  }
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 1) {
    pages.push("ellipsis");
  }
  pages.push(totalPages);
  return pages;
}

function renderListingCell(result: IdentifierResult) {
  if (result.entityType === "LLPIN") {
    return (
      <span className="text-[12px] leading-snug text-ink-muted">
        Not applicable (LLP)
      </span>
    );
  }
  if (result.entityType === "CIN" && result.decoded?.listingCode) {
    return (
      <span className="whitespace-nowrap text-[13px] text-ink-body">
        <span className="font-mono font-medium text-ink-primary">
          {result.decoded.listingCode}
        </span>{" "}
        · {result.decoded.listingStatus} marker
      </span>
    );
  }
  return <span className="text-ink-muted">—</span>;
}

function renderStateCell(result: IdentifierResult) {
  if (result.entityType === "LLPIN") {
    return (
      <span className="text-[12px] leading-snug text-ink-muted">
        Not applicable (LLP)
      </span>
    );
  }
  if (result.entityType === "CIN" && result.decoded?.stateCode) {
    if (result.decoded.stateCodeStatus === "unknown") {
      return (
        <span className="text-[13px] text-review-text">
          Unknown ({result.decoded.stateCode})
        </span>
      );
    }
    return (
      <div className="flex flex-wrap items-center gap-1 text-[13px] text-ink-body">
        <span>{result.decoded.stateName}</span>
        <span className="font-mono text-[11px] text-ink-muted">
          ({result.decoded.stateCode})
        </span>
        <ProvenanceTag status={result.decoded.stateCodeStatus} />
      </div>
    );
  }
  return <span className="text-ink-muted">—</span>;
}

function renderYearCell(result: IdentifierResult) {
  if (result.entityType === "LLPIN") {
    return (
      <span className="text-[12px] leading-snug text-ink-muted">
        Not applicable (LLP)
      </span>
    );
  }
  if (result.entityType === "CIN" && result.decoded?.incorporationYear) {
    return (
      <span className="font-mono text-[13px] tabular-nums text-ink-body">
        {result.decoded.incorporationYear}
      </span>
    );
  }
  return <span className="text-ink-muted">—</span>;
}

function renderCompanyTypeCell(result: IdentifierResult) {
  if (result.entityType === "LLPIN") {
    return (
      <span className="text-[12px] leading-snug text-ink-muted">
        Not applicable (LLP)
      </span>
    );
  }
  if (result.entityType === "CIN" && result.decoded?.companyTypeCode) {
    if (result.decoded.companyTypeStatus === "unknown") {
      return (
        <span className="text-[13px] text-review-text">
          Unknown ({result.decoded.companyTypeCode})
        </span>
      );
    }
    return (
      <div className="flex flex-wrap items-center gap-1 text-[13px] text-ink-body">
        <span>
          {shortCompanyType(
            result.decoded.companyTypeCode,
            result.decoded.companyTypeName,
          )}
        </span>
        <span className="font-mono text-[11px] text-ink-muted">
          ({result.decoded.companyTypeCode})
        </span>
        <ProvenanceTag status={result.decoded.companyTypeStatus} />
      </div>
    );
  }
  return <span className="text-ink-muted">—</span>;
}

function mobileSummaryLine(result: IdentifierResult): string {
  if (result.entityType === "CIN" && result.decoded) {
    const parts: string[] = [];
    if (result.decoded.listingCode && result.decoded.listingStatus) {
      parts.push(`${result.decoded.listingCode} · ${result.decoded.listingStatus} marker`);
    }
    if (result.decoded.stateCode) {
      parts.push(
        result.decoded.stateName
          ? `${result.decoded.stateName} (${result.decoded.stateCode})`
          : `Unknown (${result.decoded.stateCode})`,
      );
    }
    if (result.decoded.incorporationYear) {
      parts.push(result.decoded.incorporationYear);
    }
    if (result.decoded.companyTypeCode) {
      parts.push(result.decoded.companyTypeCode);
    }
    return parts.length > 0 ? parts.join(" · ") : "Segment errors — expand for details";
  }
  if (result.entityType === "LLPIN" && result.decoded) {
    return `Prefix ${result.decoded.prefix} · Serial ${result.decoded.serialNumber}`;
  }
  return result.issues[0]?.message ?? "Unrecognised identifier";
}

function issueToneClass(result: IdentifierResult): string {
  if (result.status === "invalid") {
    return "text-invalid-text";
  }
  if (result.status === "review") {
    return "text-review-text";
  }
  return "text-ink-muted";
}

export function ResultsSection({
  batchResult,
  referenceYear,
  currentPage,
  expandedIds,
  headingRef,
  onPageChange,
  onToggleExpand,
  onReturnToInput,
}: ResultsSectionProps) {
  const rangeRef = useRef<HTMLParagraphElement | null>(null);

  function handlePageChangeWithFocus(nextPage: number) {
    onPageChange(nextPage);
    rangeRef.current?.focus();
  }

  if (batchResult.batchError !== null) {
    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="rounded text-[24px] font-semibold tracking-[-0.02em] text-ink-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-[30px]"
            >
              Validation stopped
            </h1>
            <p className="mt-1 text-[13px] text-ink-muted">
              Reference year: {referenceYear} (Asia/Kolkata) · Blank lines
              ignored · Duplicates retained
            </p>
          </div>
          <button
            type="button"
            onClick={onReturnToInput}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-4 text-[13px] font-medium text-ink-primary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-[40px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Batch / Return to Input
          </button>
        </div>
        <BatchErrorBanner
          error={batchResult.batchError}
          totalEntriesFound={batchResult.totalEntriesFound}
          maxBatchLines={batchResult.maxBatchLines}
          onReturnToInput={onReturnToInput}
        />
      </div>
    );
  }

  const total = batchResult.results.length;
  const totalPages = Math.max(1, Math.ceil(total / RESULTS_PER_PAGE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * RESULTS_PER_PAGE;
  const pageItems = batchResult.results.slice(
    startIndex,
    startIndex + RESULTS_PER_PAGE,
  );
  const rangeStart = startIndex + 1;
  const rangeEnd = Math.min(total, startIndex + pageItems.length);
  const pageWindow = getPageWindow(safePage, totalPages);

  const isAllInvalid =
    batchResult.summary.valid === 0 &&
    batchResult.summary.review === 0 &&
    batchResult.summary.invalid > 0;
  const isReviewOnlyBanner =
    batchResult.summary.invalid === 0 && batchResult.summary.review > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="rounded text-[24px] font-semibold tracking-[-0.02em] text-ink-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-[30px]"
          >
            Validation results
          </h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            Reference year: {referenceYear} (Asia/Kolkata) · Blank lines ignored
            · Duplicates retained
          </p>
          <p className="sr-only" role="status" aria-live="polite">
            Validated {batchResult.summary.processed.toLocaleString("en-IN")}{" "}
            {batchResult.summary.processed === 1 ? "entry" : "entries"}:{" "}
            {batchResult.summary.valid.toLocaleString("en-IN")} format valid,{" "}
            {batchResult.summary.invalid.toLocaleString("en-IN")} invalid,{" "}
            {batchResult.summary.review.toLocaleString("en-IN")} needs review.
          </p>
        </div>
        <button
          type="button"
          onClick={onReturnToInput}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-4 text-[13px] font-medium text-ink-primary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-[40px]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Edit Batch / Return to Input
        </button>
      </div>

      <BatchSummary summary={batchResult.summary} />

      {isAllInvalid && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2.5 rounded-xl border border-invalid-border bg-invalid-bg px-4 py-3 text-[13px] text-invalid-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            No entries passed structural format checks. Review the segment
            errors below or edit your batch.
          </p>
        </div>
      )}

      {isReviewOnlyBanner && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2.5 rounded-xl border border-review-border bg-review-bg px-4 py-3 text-[13px] text-review-text"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            One or more entries contain unrecognised codes or boundary anomalies
            requiring manual verification against MCA records.
          </p>
        </div>
      )}

      <section
        aria-label="Validation results list"
        className="overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-card)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3 sm:px-5">
          <p
            ref={rangeRef}
            tabIndex={-1}
            className="rounded text-[12px] font-medium text-ink-secondary tabular-nums focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Showing {rangeStart.toLocaleString("en-IN")}–
            {rangeEnd.toLocaleString("en-IN")} of {total.toLocaleString("en-IN")}{" "}
            results · Page {safePage} of {totalPages} ({RESULTS_PER_PAGE} per
            page)
          </p>
          <p className="text-[11px] text-ink-muted">
            Select any row to inspect segments and diagnostics
          </p>
        </div>

        {/* Desktop 9-column table (>= 1280px) */}
        <div className="hidden xl:block">
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-canvas text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
                <th scope="col" className="w-[54px] px-3 py-2.5">
                  Line
                </th>
                <th scope="col" className="w-[218px] px-3 py-2.5">
                  Identifier
                </th>
                <th scope="col" className="w-[82px] px-2.5 py-2.5">
                  Entity
                </th>
                <th scope="col" className="w-[126px] px-2.5 py-2.5">
                  Status
                </th>
                <th scope="col" className="w-[138px] px-2.5 py-2.5">
                  Listing marker
                </th>
                <th scope="col" className="w-[158px] px-2.5 py-2.5">
                  State
                </th>
                <th scope="col" className="w-[90px] px-2.5 py-2.5">
                  Inc. year
                </th>
                <th scope="col" className="w-[150px] px-2.5 py-2.5">
                  Company type
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Issues
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pageItems.map((result) => {
                const isExpanded = expandedIds.has(result.id);
                const panelId = `diag-desktop-${result.id}`;
                const displayId =
                  result.normalizedInput.length > 0
                    ? result.normalizedInput
                    : result.originalInput;
                return (
                  <Fragment key={result.id}>
                    <tr
                      onClick={() => onToggleExpand(result.id)}
                      className="cursor-pointer align-top transition-colors hover:bg-canvas"
                    >
                      <td className="px-3 py-3 font-mono text-[12px] tabular-nums text-ink-muted">
                        {result.lineNumber}
                      </td>
                      <td className="min-w-0 px-3 py-3">
                        <div className="break-all font-mono text-[12.5px] font-medium text-ink-primary">
                          {truncateDisplay(displayId, 28)}
                        </div>
                        {result.entityType === "LLPIN" &&
                          result.decoded &&
                          result.decoded.formattedIdentifier !==
                            result.normalizedInput && (
                            <div className="mt-0.5 font-mono text-[11px] text-ink-muted">
                              Formatted: {result.decoded.formattedIdentifier}
                            </div>
                          )}
                      </td>
                      <td className="px-2.5 py-3">
                        <EntityBadge entityType={result.entityType} />
                      </td>
                      <td className="px-2.5 py-3">
                        <StatusBadge status={result.status} />
                      </td>
                      <td className="px-2.5 py-3">{renderListingCell(result)}</td>
                      <td className="px-2.5 py-3">{renderStateCell(result)}</td>
                      <td className="px-2.5 py-3">{renderYearCell(result)}</td>
                      <td className="px-2.5 py-3">
                        {renderCompanyTypeCell(result)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`text-[12px] font-medium leading-snug ${issueToneClass(result)}`}
                          >
                            {summarizeIssues(result.issues)}
                          </span>
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-controls={isExpanded ? panelId : undefined}
                            aria-label={`${isExpanded ? "Hide" : "Show"} diagnostics for line ${result.lineNumber}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              onToggleExpand(result.id);
                            }}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-muted transition-colors hover:bg-muted hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-surface">
                        <td colSpan={9} className="px-4 pb-4 pt-1">
                          <div id={panelId}>
                            <ResultDiagnostics result={result} />
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Tablet & Mobile stacked cards (< 1280px) */}
        <div className="divide-y divide-border xl:hidden">
          {pageItems.map((result) => {
            const isExpanded = expandedIds.has(result.id);
            const panelId = `diag-mobile-${result.id}`;
            const displayId =
              result.normalizedInput.length > 0
                ? result.normalizedInput
                : result.originalInput;
            return (
              <article key={result.id} className="min-w-0 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] tabular-nums text-ink-muted">
                      Line {result.lineNumber}
                    </span>
                    <EntityBadge entityType={result.entityType} />
                  </div>
                  <StatusBadge status={result.status} />
                </div>

                <p className="mt-2 break-all font-mono text-[13px] font-medium text-ink-primary">
                  {truncateDisplay(displayId, 44)}
                </p>

                {result.entityType === "LLPIN" &&
                  result.decoded &&
                  result.decoded.formattedIdentifier !==
                    result.normalizedInput && (
                    <p className="mt-0.5 font-mono text-[11.5px] text-ink-muted">
                      Formatted: {result.decoded.formattedIdentifier}
                    </p>
                  )}

                <p className="mt-1.5 break-words text-[12.5px] leading-snug text-ink-secondary">
                  {mobileSummaryLine(result)}
                </p>

                {result.entityType === "LLPIN" && (
                  <p className="mt-1 text-[11.5px] text-ink-muted">
                    Listing, state, year &amp; company type: Not applicable (LLP)
                  </p>
                )}

                {result.entityType === "CIN" &&
                  result.decoded &&
                  (result.decoded.stateCodeStatus !== "current" ||
                    result.decoded.companyTypeStatus === "legacy") && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <ProvenanceTag status={result.decoded.stateCodeStatus} />
                      <ProvenanceTag status={result.decoded.companyTypeStatus} />
                    </div>
                  )}

                {result.issues.length > 0 && (
                  <p
                    className={`mt-1.5 text-[12px] font-medium ${issueToneClass(result)}`}
                  >
                    {summarizeIssues(result.issues)}
                  </p>
                )}

                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={isExpanded ? panelId : undefined}
                  onClick={() => onToggleExpand(result.id)}
                  className="mt-3 inline-flex min-h-[44px] w-full items-center justify-between rounded-lg border border-border bg-canvas px-3 text-[12.5px] font-medium text-ink-primary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span>
                    {isExpanded ? "Hide diagnostics" : "View segments & diagnostics"}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  )}
                </button>

                {isExpanded && (
                  <div id={panelId} className="mt-3">
                    <ResultDiagnostics result={result} />
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Pagination footer */}
        <nav
          aria-label="Results pagination"
          className="flex flex-col gap-3 border-t border-border bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
        >
          <p className="text-[12px] text-ink-muted tabular-nums">
            Showing {rangeStart.toLocaleString("en-IN")}–
            {rangeEnd.toLocaleString("en-IN")} of {total.toLocaleString("en-IN")}{" "}
            · {RESULTS_PER_PAGE} per page
          </p>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => handlePageChangeWithFocus(safePage - 1)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-border-strong bg-surface px-3 text-[12.5px] font-medium text-ink-primary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-surface sm:min-h-[34px]"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Previous
            </button>

            <span className="text-[12px] font-medium text-ink-secondary tabular-nums sm:hidden">
              Page {safePage} of {totalPages}
            </span>

            <div className="hidden items-center gap-1 sm:flex">
              {pageWindow.map((entry, idx) =>
                entry === "ellipsis" ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-1.5 text-[12px] text-ink-muted"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={entry}
                    type="button"
                    aria-current={entry === safePage ? "page" : undefined}
                    onClick={() => handlePageChangeWithFocus(entry)}
                    className={`inline-flex h-[34px] min-w-[34px] items-center justify-center rounded-lg border px-2 font-mono text-[12px] font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      entry === safePage
                        ? "border-accent bg-accent text-white"
                        : "border-border bg-surface text-ink-secondary hover:bg-muted hover:text-ink-primary"
                    }`}
                  >
                    {entry}
                  </button>
                ),
              )}
            </div>

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => handlePageChangeWithFocus(safePage + 1)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-border-strong bg-surface px-3 text-[12.5px] font-medium text-ink-primary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-surface sm:min-h-[34px]"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </nav>
      </section>
    </div>
  );
}
