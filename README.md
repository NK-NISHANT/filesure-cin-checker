# FileSure CIN Checker

Client-side bulk structural validator and decoder for domestic Indian **CIN** (Corporate Identity Number) and **LLPIN** (Limited Liability Partnership Identification Number) identifiers.

## Live Application

- **Production URL:** [https://filesure-cin-checker-bice.vercel.app](https://filesure-cin-checker-bice.vercel.app)
- **GitHub Repository:** [https://github.com/NK-NISHANT/filesure-cin-checker](https://github.com/NK-NISHANT/filesure-cin-checker)

## Validation Disclaimer

FileSure CIN Checker performs **structural format validation and recognised code decoding only**. A format-valid result does **not** verify company existence, Ministry of Corporate Affairs (MCA) registration, active status, or current listing status.

A CIN's `L` / `U` character is an **encoded listing marker** inside the identifier, not live stock-exchange listing verification. Foreign entity identifiers (FCRN / FLLPIN) are outside domestic CIN/LLPIN validation scope.

For authoritative entity verification, consult the official MCA services:

- [MCA Master Data](https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html)
- [MCA Find LLPIN](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html)

## Features

- Bulk multiline paste (one identifier per physical line) with a live nonblank-entry counter
- Automatic detection of domestic CIN, domestic LLPIN, foreign-shaped hints (FCRN/FLLPIN), and unrecognised strings
- Structural validation and partial-safe decoding (all 6 CIN segments when length is 21; prefix, serial number, and formatted ID for LLPIN)
- Segment-level diagnostics with exact error and review codes (`invalid > review > valid` precedence)
- Distinct statuses: **Format valid**, **Invalid**, and **Needs review** (unknown codes, pre-1850 years, all-zero NIC/ROC/LLPIN serial)
- Provenance-aware state/UT and company-type badges (`Legacy`, `Alias`, `Secondary`) — `LA` (Ladakh) intentionally omitted pending evidence; `FLC` preserved per MoSPI ASI Manual
- Duplicate preservation and original 1-based physical line numbers across ignored blank lines
- Hard **5,000 nonblank-entry limit** (`BATCH_LIMIT_EXCEEDED` rejects oversized batches with zero partial results)
- **50 results per page** pagination (resetting to page 1 on re-validation)
- **Load Sample Batch** and **Clear** controls
- Responsive layout: 9-column desktop table (`>= 1280px`) and stacked cards (`< 1280px`, tested down to `360px`)
- 100% browser-local processing with no backend, database, authentication, external API, or AI dependency during validation

## Architecture

The validation engine is strictly decoupled from React so every rule can be tested headlessly in Node with Vitest:

- **UI:** React 19 + Vite + Tailwind CSS v4 (design tokens mapped via `@theme` in `src/index.css`) + Lucide React
- **Type safety:** TypeScript strict mode (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`)
- **Validation engine (`src/lib/`):** Pure, deterministic functions accepting an injected `referenceYear` (supplied by the UI via `getIndiaReferenceYear()` using `Asia/Kolkata`)
- **Reference data (`src/data/`):** Prototype-safe `ReadonlyMap` dictionaries with explicit source provenance metadata
- **Tests (`src/tests/`):** Vitest suite (`62` tests across `8` files: `47` Phase 2 validation-engine tests + `15` additive UI batch-helper tests) covering normalization, detection, segment slicing, CIN/LLPIN validation, reference provenance, batch limits, timezone boundaries, Unicode/homoglyphs, stress tests, and UI display helpers
- **CI:** GitHub Actions ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml)) running `npm ci`, `npm test`, `npx tsc --noEmit`, and `npm run build` on pushes and pull requests to `main`
- **Hosting:** Vercel static production deployment (`dist/`) with security headers in `vercel.json`

```text
filesure-cin-checker/
├── .github/
│   └── workflows/
│       └── ci.yml
├── ai-chats/
│   ├── README.md
│   ├── 01-chatgpt-spec-session.md
│   ├── 02-antigravity-main-session.md
│   └── 03-stitch-design-session.md
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── BatchErrorBanner.tsx
│   │   ├── BatchSummary.tsx
│   │   ├── DisclaimerFooter.tsx
│   │   ├── EmptyOverview.tsx
│   │   ├── Header.tsx
│   │   ├── InputPanel.tsx
│   │   ├── ResultDiagnostics.tsx
│   │   ├── ResultsSection.tsx
│   │   └── StatusBadges.tsx
│   ├── data/
│   │   ├── companyTypes.ts
│   │   ├── referenceMetadata.ts
│   │   └── stateCodes.ts
│   ├── lib/
│   │   ├── decodeCIN.ts
│   │   ├── detectIdentifier.ts
│   │   ├── normalizeInput.ts
│   │   ├── parseCINSegments.ts
│   │   ├── processBatch.ts
│   │   ├── validateCIN.ts
│   │   └── validateLLPIN.ts
│   ├── tests/
│   │   ├── batchHelpers.test.ts
│   │   ├── detectIdentifier.test.ts
│   │   ├── normalizeInput.test.ts
│   │   ├── parseCINSegments.test.ts
│   │   ├── processBatch.test.ts
│   │   ├── referenceData.test.ts
│   │   ├── validateCIN.test.ts
│   │   └── validateLLPIN.test.ts
│   ├── types/
│   │   └── identifier.ts
│   ├── utils/
│   │   └── batchHelpers.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── SPEC.md
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

## Local Setup

```bash
git clone https://github.com/NK-NISHANT/filesure-cin-checker.git
cd filesure-cin-checker
npm install
npm test
npx tsc --noEmit
npm run build
npm run dev
```

## AI Conversation Archive

Unedited Markdown transcripts of the AI conversations used to plan, design, build, and test this project are stored in [`ai-chats/`](./ai-chats/):

- [`01-chatgpt-spec-session.md`](./ai-chats/01-chatgpt-spec-session.md) — ChatGPT specification and review session ([public share link](https://chatgpt.com/share/6b3527a4-0a3c-83ec-b133-95648d003486))
- [`02-antigravity-main-session.md`](./ai-chats/02-antigravity-main-session.md) — Antigravity implementation, testing, CI, and deployment session
- [`03-stitch-design-session.md`](./ai-chats/03-stitch-design-session.md) — Google Stitch UI design session

See [`ai-chats/README.md`](./ai-chats/README.md) for details.
