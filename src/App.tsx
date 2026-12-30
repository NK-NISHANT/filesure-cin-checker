import { useEffect, useMemo, useRef, useState } from "react";
import { DisclaimerFooter } from "./components/DisclaimerFooter.tsx";
import { EmptyOverview } from "./components/EmptyOverview.tsx";
import { Header } from "./components/Header.tsx";
import { InputPanel } from "./components/InputPanel.tsx";
import { ResultsSection } from "./components/ResultsSection.tsx";
import { getIndiaReferenceYear, processBatch } from "./lib/processBatch.ts";
import type { BatchResult } from "./types/identifier.ts";
import { countNonBlankEntries, SAMPLE_BATCH } from "./utils/batchHelpers.ts";

export function App() {
  const [rawInput, setRawInput] = useState<string>("");
  const [batchResult, setBatchResult] = useState<BatchResult | null>(null);
  const [referenceYear, setReferenceYear] = useState<number>(() =>
    getIndiaReferenceYear(),
  );
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [emptySubmitMessage, setEmptySubmitMessage] = useState<string | null>(
    null,
  );
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const pendingFocusTargetRef = useRef<"results" | "input" | null>(null);

  useEffect(() => {
    const target = pendingFocusTargetRef.current;
    if (target === "results" && batchResult !== null) {
      pendingFocusTargetRef.current = null;
      resultsHeadingRef.current?.focus();
    } else if (target === "input" && batchResult === null) {
      pendingFocusTargetRef.current = null;
      textareaRef.current?.focus();
    }
  }, [batchResult]);

  const entryCount = useMemo(() => countNonBlankEntries(rawInput), [rawInput]);

  function handleInputChange(nextValue: string) {
    setRawInput(nextValue);
    if (emptySubmitMessage !== null) {
      setEmptySubmitMessage(null);
    }
  }

  function handleLoadSample() {
    setRawInput(SAMPLE_BATCH);
    setEmptySubmitMessage(null);
  }

  function handleClear() {
    setRawInput("");
    setBatchResult(null);
    setCurrentPage(1);
    setExpandedIds(new Set());
    setEmptySubmitMessage(null);
  }

  function handleValidate() {
    const year = getIndiaReferenceYear();
    setReferenceYear(year);
    const result = processBatch(rawInput, { referenceYear: year });
    setCurrentPage(1);
    setExpandedIds(new Set());

    if (result.batchError === null && result.results.length === 0) {
      setBatchResult(null);
      setEmptySubmitMessage(
        "No nonblank identifiers found. Paste one CIN or LLPIN per line, or click Load Sample Batch.",
      );
      return;
    }

    setEmptySubmitMessage(null);
    pendingFocusTargetRef.current = "results";
    setBatchResult(result);
  }

  function handleReturnToInput() {
    pendingFocusTargetRef.current = "input";
    setBatchResult(null);
  }

  function handleToggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <Header />

      {batchResult === null ? (
        <main className="mx-auto max-w-[920px] px-4 py-8 sm:px-6 sm:py-12">
          <div className="mb-6">
            <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink-primary sm:text-[32px]">
              Validate CINs &amp; LLPINs in bulk
            </h1>
            <p className="mt-2 max-w-[65ch] text-[15px] leading-relaxed text-ink-secondary">
              Check structural format and decode recognised domestic Indian CIN
              and LLPIN fields directly in your browser. All checks run locally
              with no live MCA lookup.
            </p>
          </div>

          <InputPanel
            rawInput={rawInput}
            entryCount={entryCount}
            emptySubmitMessage={emptySubmitMessage}
            textareaRef={textareaRef}
            onChange={handleInputChange}
            onLoadSample={handleLoadSample}
            onClear={handleClear}
            onValidate={handleValidate}
          />

          <EmptyOverview />
          <DisclaimerFooter />
        </main>
      ) : (
        <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8">
          <ResultsSection
            batchResult={batchResult}
            referenceYear={referenceYear}
            currentPage={currentPage}
            expandedIds={expandedIds}
            headingRef={resultsHeadingRef}
            onPageChange={setCurrentPage}
            onToggleExpand={handleToggleExpand}
            onReturnToInput={handleReturnToInput}
          />

          <DisclaimerFooter />
        </main>
      )}
    </div>
  );
}
