import type { BatchSummary as BatchSummaryData } from "../types/identifier.ts";

interface BatchSummaryProps {
  summary: BatchSummaryData;
}

export function BatchSummary({ summary }: BatchSummaryProps) {
  const cards = [
    {
      label: "Processed",
      value: summary.processed,
      dotClass: "bg-ink-muted",
    },
    {
      label: "Format valid",
      value: summary.valid,
      dotClass: "bg-valid-dot",
    },
    {
      label: "Invalid",
      value: summary.invalid,
      dotClass: "bg-invalid-dot",
    },
    {
      label: "Needs review",
      value: summary.review,
      dotClass: "bg-review-dot",
    },
  ];

  return (
    <section
      aria-label="Validation summary"
      className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4"
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-xl border border-border bg-surface px-4 py-3.5 shadow-[var(--shadow-card)] sm:px-5 sm:py-4"
        >
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${card.dotClass}`}
              aria-hidden="true"
            />
            <span className="text-[12px] font-medium text-ink-secondary">
              {card.label}
            </span>
          </div>
          <p className="mt-1.5 font-mono text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink-primary tabular-nums">
            {card.value.toLocaleString("en-IN")}
          </p>
        </div>
      ))}
    </section>
  );
}
