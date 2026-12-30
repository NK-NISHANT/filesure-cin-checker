export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-surface">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-accent-border bg-accent-tint text-accent"
          >
            <svg
              viewBox="0 0 20 20"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="14" height="14" rx="2.5" />
              <line x1="6.5" y1="7.5" x2="13.5" y2="7.5" />
              <line x1="6.5" y1="10.5" x2="11.5" y2="10.5" />
              <line x1="6.5" y1="13.5" x2="9.5" y2="13.5" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink-primary">
            FileSure
          </span>
          <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />
          <span className="truncate text-[14px] text-ink-secondary">
            CIN Checker
          </span>
        </div>

        <span className="hidden shrink-0 rounded-full border border-border bg-canvas px-3 py-1 text-[12px] font-medium text-ink-secondary sm:inline-flex">
          Format Check Only · Runs Locally
        </span>
        <span className="inline-flex shrink-0 rounded-full border border-border bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink-secondary sm:hidden">
          Format only
        </span>
      </div>
    </header>
  );
}
