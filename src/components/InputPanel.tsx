import { AlertCircle } from "lucide-react";
import type { KeyboardEvent, RefObject } from "react";
import { MAX_BATCH_LINES } from "../types/identifier.ts";
import { SAMPLE_PLACEHOLDER } from "../utils/batchHelpers.ts";

interface InputPanelProps {
  rawInput: string;
  entryCount: number;
  emptySubmitMessage: string | null;
  textareaRef?: RefObject<HTMLTextAreaElement | null> | undefined;
  onChange: (value: string) => void;
  onLoadSample: () => void;
  onClear: () => void;
  onValidate: () => void;
}

function getShortcutLabel(): string {
  if (typeof navigator === "undefined") {
    return "Ctrl+Enter";
  }
  const platform =
    navigator.platform || navigator.userAgent || "";
  return /mac/i.test(platform) ? "⌘Enter" : "Ctrl+Enter";
}

export function InputPanel({
  rawInput,
  entryCount,
  emptySubmitMessage,
  textareaRef,
  onChange,
  onLoadSample,
  onClear,
  onValidate,
}: InputPanelProps) {
  const isOverLimit = entryCount > MAX_BATCH_LINES;
  const counterClass = isOverLimit
    ? "border-invalid-border bg-invalid-bg text-invalid-text"
    : "border-border bg-canvas text-ink-secondary";
  const shortcutLabel = getShortcutLabel();

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229 || event.repeat) {
      return;
    }
    if (
      event.key === "Enter" &&
      (event.ctrlKey || event.metaKey) &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      onValidate();
    }
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-4 shadow-[var(--shadow-card)] sm:p-6">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="identifier-input"
          className="text-[13px] font-medium text-ink-primary"
        >
          Paste CIN or LLPIN identifiers
        </label>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-medium tabular-nums ${counterClass}`}
        >
          {entryCount.toLocaleString("en-IN")} /{" "}
          {MAX_BATCH_LINES.toLocaleString("en-IN")} nonblank entries
        </span>
      </div>

      <textarea
        ref={textareaRef}
        id="identifier-input"
        value={rawInput}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        aria-describedby="identifier-input-help"
        aria-keyshortcuts="Control+Enter Meta+Enter"
        placeholder={SAMPLE_PLACEHOLDER}
        rows={9}
        spellCheck={false}
        autoCapitalize="characters"
        autoCorrect="off"
        className="w-full min-w-0 resize-y rounded-lg border border-border-strong bg-surface px-3.5 py-3 font-mono text-[13px] leading-relaxed text-ink-primary placeholder:text-ink-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      />

      <p
        id="identifier-input-help"
        className="mt-2 text-[12px] leading-relaxed text-ink-muted"
      >
        One identifier per line. Blank lines are ignored and duplicate entries
        are retained as separate results. Press{" "}
        <kbd className="rounded border border-border bg-canvas px-1 py-0.5 font-mono text-[11px] text-ink-secondary">
          {shortcutLabel}
        </kbd>{" "}
        to validate.
      </p>

      {isOverLimit && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-invalid-border bg-invalid-bg px-3 py-2 text-[12px] text-invalid-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            This batch has {entryCount.toLocaleString("en-IN")} nonblank entries
            (limit: {MAX_BATCH_LINES.toLocaleString("en-IN")}). Submitting now
            will return a batch-limit error with no partial results.
          </span>
        </div>
      )}

      {emptySubmitMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 flex items-start gap-2 rounded-lg border border-review-border bg-review-bg px-3 py-2 text-[12px] text-review-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{emptySubmitMessage}</span>
        </div>
      )}

      <div className="mt-4 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border-strong bg-surface px-4 text-[13px] font-medium text-ink-primary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-[40px]"
          >
            Load Sample Batch
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={rawInput.length === 0}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-transparent bg-transparent px-3 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-muted hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent sm:min-h-[40px]"
          >
            Clear
          </button>
        </div>

        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2.5">
          <span
            aria-hidden="true"
            className="hidden text-[11.5px] text-ink-muted sm:inline"
          >
            <kbd className="rounded border border-border bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary">
              {shortcutLabel}
            </kbd>
          </span>
          <button
            type="button"
            onClick={onValidate}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-5 text-[13px] font-medium text-white transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-[40px]"
          >
            Validate Identifiers
          </button>
        </div>
      </div>
    </section>
  );
}
