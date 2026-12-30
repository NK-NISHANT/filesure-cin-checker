import { ExternalLink } from "lucide-react";

export function DisclaimerFooter() {
  return (
    <footer className="mt-8 rounded-xl border border-border bg-surface px-4 py-4 sm:px-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <p className="max-w-[68ch] text-[12px] leading-relaxed text-ink-muted">
          Structural format validation and code decoding only. A CIN&apos;s{" "}
          <span className="font-mono text-ink-secondary">L</span>/
          <span className="font-mono text-ink-secondary">U</span> character is
          an encoded listing marker, not live listing verification. Does not
          verify company existence, MCA registration, active status, or current
          listing status.
        </p>
        <div className="flex flex-wrap items-center gap-4 text-[12px] font-medium text-ink-secondary">
          <a
            href="https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 underline decoration-border-strong underline-offset-4 transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            MCA Master Data
            <span className="sr-only"> (opens in a new tab)</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
          <a
            href="https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 underline decoration-border-strong underline-offset-4 transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            MCA Find LLPIN
            <span className="sr-only"> (opens in a new tab)</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
