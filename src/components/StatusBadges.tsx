import type {
  CompanyTypeStatus,
  StateCodeStatus,
  ValidationStatus,
} from "../types/identifier.ts";

const STATUS_CONFIG: Readonly<
  Record<
    ValidationStatus,
    { label: string; badgeClass: string; dotClass: string }
  >
> = {
  valid: {
    label: "Format valid",
    badgeClass: "border-valid-border bg-valid-bg text-valid-text",
    dotClass: "bg-valid-dot",
  },
  invalid: {
    label: "Invalid",
    badgeClass: "border-invalid-border bg-invalid-bg text-invalid-text",
    dotClass: "bg-invalid-dot",
  },
  review: {
    label: "Needs review",
    badgeClass: "border-review-border bg-review-bg text-review-text",
    dotClass: "bg-review-dot",
  },
};

export function StatusBadge({ status }: { status: ValidationStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${cfg.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${cfg.dotClass}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

export function EntityBadge({
  entityType,
}: {
  entityType: "CIN" | "LLPIN" | "UNKNOWN";
}) {
  const label = entityType === "UNKNOWN" ? "Unknown" : entityType;
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded border border-border bg-canvas px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
      {label}
    </span>
  );
}

export function ProvenanceTag({
  status,
}: {
  status: StateCodeStatus | CompanyTypeStatus | "invalid_format" | "unknown";
}) {
  if (status === "legacy") {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded border border-review-border bg-review-bg px-1.5 py-px text-[10px] font-medium text-review-text">
        Legacy
      </span>
    );
  }
  if (status === "alias") {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded border border-border bg-muted px-1.5 py-px text-[10px] font-medium text-ink-secondary">
        Alias
      </span>
    );
  }
  if (status === "secondary_observation") {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded border border-accent-border bg-accent-tint px-1.5 py-px text-[10px] font-medium text-accent">
        Secondary
      </span>
    );
  }
  return null;
}
