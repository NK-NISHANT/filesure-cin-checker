import { AlertCircle, ArrowLeft } from "lucide-react";
import type { ValidationIssue } from "../types/identifier.ts";

interface BatchErrorBannerProps {
  error: ValidationIssue;
  totalEntriesFound: number;
  maxBatchLines: number;
  onReturnToInput: () => void;
}

export function BatchErrorBanner({
  error,
  totalEntriesFound,
  maxBatchLines,
  onReturnToInput,
}: BatchErrorBannerProps) {
  const excess = Math.max(0, totalEntriesFound - maxBatchLines);

  return (
    <section
      role="alert"
      aria-live="assertive"
      className="rounded-xl border border-invalid-border bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-invalid-border bg-invalid-bg text-invalid-text">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[16px] font-semibold text-ink-primary">
              Batch limit exceeded
            </h2>
            <span className="rounded border border-invalid-border bg-invalid-bg px-1.5 py-0.5 font-mono text-[11px] font-medium text-invalid-text">
              {error.code}
            </span>
          </div>
          <p className="mt-2 max-w-[68ch] text-[14px] leading-relaxed text-ink-body">
            {error.message}
          </p>
          <p className="mt-2 font-mono text-[12px] text-ink-muted tabular-nums">
            Received: {totalEntriesFound.toLocaleString("en-IN")} · Limit:{" "}
            {maxBatchLines.toLocaleString("en-IN")}
            {excess > 0
              ? ` · Remove ${excess.toLocaleString("en-IN")} ${excess === 1 ? "entry" : "entries"}`
              : ""}
          </p>
          <div className="mt-4">
            <button
              type="button"
              onClick={onReturnToInput}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-4 text-[13px] font-medium text-ink-primary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-[40px]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Return to Input
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
