# FileSure CIN Checker

Deterministic, client-side format validator and decoder for domestic Indian **CIN** (Corporate Identity Number) and **LLPIN** (Limited Liability Partnership Identification Number) identifiers.

> **Disclaimer:** A format-valid result confirms structural compliance and recognised code lookup only. It does **not** verify company existence, MCA registration, active status, or current listing status. Verify entities through the [Ministry of Corporate Affairs (MCA)](https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html).

## Status

- **Phase 2 complete:** Pure TypeScript validation engine, provenance-tracked reference dictionaries, canonical [SPEC.md](./SPEC.md) v1.1, and Vitest TDD suite.
- **Phase 3 pending:** Responsive React interface (with `Load Sample Batch` control), browser audit, and deployment.

## Stack

- Vite, React, TypeScript (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`)
- Tailwind CSS v4
- Vitest

## Commands

```bash
npm install
npm test
npx tsc --noEmit
npm run build
npm run dev
```

## Project Layout

- `src/types/` — Discriminated TypeScript result contracts and operational constants
- `src/data/` — State/UT codes, company types, and evidence provenance metadata
- `src/lib/` — Framework-independent normalization, detection, parsing, validation, and batch processing
- `src/tests/` — Golden and edge-case Vitest unit tests
- `ai-chats/` — Unedited AI conversation transcripts (see `ai-chats/README.md`)
- `SPEC.md` — Canonical Technical Specification v1.1
