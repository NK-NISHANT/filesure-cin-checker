# FileSure CIN Checker — Technical Specification v1.1

**Status:** Canonical & frozen for Phase 2 (Pure Validation Engine)  
**Date:** 30 December 2026  
**Original raw v1.0 draft:** Preserved byte-for-byte in [`SPEC.v1.0.raw.md`](./SPEC.v1.0.raw.md) *(SHA-256: `241159A9B3AC11D6011984227F7E033F24C863781DA3408E71D59B6150E9F3A7`; partial ChatGPT export, missing user prompts — see `ai-chats/README.md`)*.

> **Scope & Truthfulness Notice:** This tool performs **deterministic, client-side structural format validation and code decoding** for domestic Indian **CIN** and **LLPIN** identifiers. **A format-valid result does NOT confirm the existence, MCA registration, active status, or current listing/classification status of any entity.** Foreign identifiers (**FCRN** / **FLLPIN**) are outside domestic CIN/LLPIN validation scope.

---

## 1. Product Requirements

### 1.1 Target Users & Core Flow
Professionals — CAs, Company Secretaries, lawyers, business owners, and compliance teams — paste CINs and/or LLPINs (one per line) and receive independent, line-by-line format validation, decoded attributes, and precise segment-level diagnostics.

### 1.2 Functional Requirements (MVP)
| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Accept multiline input | Must |
| FR-02 | Identify domestic CIN candidates automatically | Must |
| FR-03 | Identify domestic LLPIN candidates automatically | Must |
| FR-04 | Validate CIN length and all 6 segments independently when 21 chars | Must |
| FR-05 | Validate LLPIN prefix, optional ASCII hyphen, and 4-digit suffix | Must |
| FR-06 | Decode CIN listing marker (`listingCode` + `listingStatus`) | Must |
| FR-07 | Decode CIN state/UT code (with provenance metadata) | Must |
| FR-08 | Decode CIN incorporation year (4-digit string, leading zeros preserved) | Must |
| FR-09 | Decode CIN company type code (with provenance metadata) | Must |
| FR-10 | Display precise segment-level validation issues | Must |
| FR-11 | Process every line independently (one bad line never affects another) | Must |
| FR-12 | Responsive desktop & mobile layout (360px+) | Must |
| FR-13 | Useful empty, invalid, all-invalid, and oversized-input states | Must |
| FR-14 | Handle batches up to `MAX_BATCH_LINES = 5000` without freezing (50/page pagination) | Must |
| FR-15 | **Approved optional UI (Phase 3):** Single **Load Sample Batch** control | Optional (Approved) |

### 1.3 Explicitly Out of Scope (MVP)
- Live MCA company/LLP master-data verification, directors, financials, filings
- Accounts, auth, database persistence, external API calls, AI-driven validation
- CSV export, PDF/Excel export, advanced filters, duplicate-management UI *(deferred per decision Part E)*
- Validation of foreign entity identifiers (FCRN / FLLPIN) — recognized heuristically only to give a clear unsupported-scope message

---

## 2. Constants & Operational Limits

```ts
export const MAX_LINE_LENGTH = 256;
export const MAX_BATCH_LINES = 5000;
export const RESULTS_PER_PAGE = 50;
export const MIN_COMPANIES_ACT_YEAR = 1850; // India's first Joint Stock Companies Act (1850); pre-1850 -> review, not invalid
```

- `MAX_LINE_LENGTH` is checked against the **raw physical line length** before regex or Unicode scans (fail-fast against adversarial 100,000-character lines).
- `MAX_BATCH_LINES` counts **non-blank entries**. Exactly `5000` entries process normally; `5001+` entries fail the batch with `batchError` (`BATCH_LIMIT_EXCEEDED`), returning `results: []` and `summary.processed: 0` (no silent partial processing).
- `RESULTS_PER_PAGE = 50` is reserved for Phase 3 pagination (resetting to page 1 on every re-validation).

---

## 3. Normalisation & Physical Line Handling

1. Split input on `\r\n`, `\n`, `\r`, `\u2028`, or `\u2029`.
2. Track 1-based **physical** `lineNumber` across all lines (including blank lines).
3. Blank lines (empty or containing only ASCII whitespace `' '`, `'\t'`) are ignored; trailing newlines never produce a phantom result.
4. Preserve `originalInput` verbatim (exact substring of that physical line).
5. Check `originalInput.length > MAX_LINE_LENGTH` first → emit `entityType: "UNKNOWN"`, `status: "invalid"`, issue `LINE_TOO_LONG` (with expected `<= 256` and received length).
6. **Detect invisible Unicode characters** (`\uFEFF` BOM, `\u200B`–`\u200F`, `\u202A`–`\u202E`, `\u2060`–`\u2064`, `\u00A0` NBSP, `\u1680`, `\u180E`, `\u2000`–`\u200A`, `\u202F`, `\u205F`, `\u3000`, `\u00AD` soft hyphen) on the raw line **before** trimming, so hidden chars from PDF/Excel/WhatsApp copy-paste are **never** silently stripped and instead produce an explicit `INVISIBLE_UNICODE` error issue with the offending code point(s).
7. Compute `normalizedInput`:
   - Trim **ASCII** leading/trailing whitespace (`' '`, `'\t'`) only.
   - Convert **ASCII lowercase (`a`–`z`) only** to uppercase (`A`–`Z`). Non-ASCII letters (e.g., Cyrillic `А`) remain untouched so homoglyphs cannot masquerade as ASCII.
   - **Never** remove internal spaces or punctuation.
   - **Never** silently insert LLPIN hyphens (`"aaa1234"` → `normalizedInput: "AAA1234"`, while `LLPINDecoded.formattedIdentifier: "AAA-1234"`).
8. Duplicates are preserved as distinct rows (`id: \`line-${lineNumber}\``).

---

## 4. Candidate Detection (`detectIdentifier`)

Order matters — **malformed CIN candidates MUST be detected before LLPIN routing**:

1. **CIN candidate:**
   - Normalized length is `20`–`22`, OR
   - Normalized length is `>= 15`, OR
   - Starts with `L` or `U` followed by an ASCII digit and has length `>= 10` (catches hyphenated/spaced CINs like `L17110-MH1973-PLC019786` or `U74900 DL 2015` without hijacking L/U-prefixed malformed LLPINs like `LLP-123456`), OR
   - Starts with `L` or `U` followed by at least 4 digits (e.g. truncated `U17110MH`).
2. **Foreign identifier hint (kept `UNKNOWN`, never validated as domestic):**
   - Matches `^F\d{4,7}$` (heuristic only — exact official FCRN/FLLPIN digit counts are unverified assumptions, see §11) → `UNKNOWN` with `FOREIGN_IDENTIFIER_UNSUPPORTED` issue explaining domestic CIN/LLPIN scope.
3. **LLPIN candidate:**
   - Matches domestic LLPIN shape `^[A-Z]{3}-?[0-9]{4}$`, OR
   - Normalized length is `5`–`12` and contains an ASCII hyphen `-`, Unicode dash (`\u2010`–`\u2015`, `\u2212`), underscore `_`, or internal space `' '` between two alphanumeric blocks (e.g., `AA-1234`, `ABC-12345`, `ABC--1234`, `ABC-1234-`, `ABC 1234`, `ABC_1234`, `ABC–1234`, `12A-1234`, `-AAA1234`), OR
   - Normalized length is `6`–`8` and starts with ASCII letters followed by ASCII digits (e.g., `ABC123A`, `ABC123`, `AA1234`).
4. **Everything else:** `UNKNOWN` with `UNRECOGNIZED_IDENTIFIER`.

---

## 5. Validation Rules

### 5.1 Status Precedence
- Any issue with `severity: "error"` → `status: "invalid"`
- Else any issue with `severity: "review"` → `status: "review"`
- Else → `status: "valid"` *(note: `warning` severity does not downgrade `valid`)*

### 5.2 Domestic CIN Structure & Rules
Official structure per MCA Corporate Data Management metadata (`mcacdm.nic.in/docs/metadata.pdf`):

| Segment | Positions (1-based) | Slice (0-based) | Length | Rule |
|---|---|---|---|---|
| Listing marker | 1 | `0..1` | 1 | `L` (Listed) or `U` (Unlisted); else `error` (`CIN_INVALID_LISTING_MARKER`) |
| Industry / NIC code | 2–6 | `1..6` | 5 | 5 ASCII digits (leading zeros preserved as string); non-digits → `error` (`CIN_INVALID_INDUSTRY_CODE`); `00000` → `review` (`CIN_ALL_ZERO_NIC`) |
| State / UT code | 7–8 | `6..8` | 2 | 2 ASCII letters; non-letters → `error` (`CIN_INVALID_STATE_CODE_FORMAT`); unknown code → `review` (`CIN_UNKNOWN_STATE_CODE`) |
| Incorporation year | 9–12 | `8..12` | 4 | 4 ASCII digits; non-digits → `error` (`CIN_INVALID_YEAR_FORMAT`); `0000` → `error` (`CIN_ZERO_YEAR`); `> referenceYear` → `error` (`CIN_FUTURE_YEAR`); `0001`–`1849` → `review` (`CIN_PRE_ACT_YEAR`) |
| Company type | 13–15 | `12..15` | 3 | 3 ASCII letters; non-letters → `error` (`CIN_INVALID_COMPANY_TYPE_FORMAT`); unknown code → `review` (`CIN_UNKNOWN_COMPANY_TYPE_CODE`) |
| ROC registration no. | 16–21 | `15..21` | 6 | 6 ASCII digits (leading zeros preserved as string); non-digits → `error` (`CIN_INVALID_ROC_NUMBER`); `000000` → `review` (`CIN_ALL_ZERO_ROC_NUMBER`) |

**Canonical structural regex (anchored, $O(n)$):** `^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$`

**Error-cascade & partial-decoding rules:**
- If `normalizedInput.length !== 21`: emit `CIN_INVALID_LENGTH` (expected 21, received *N*), set `decoded: null`, and **do not** run segment checks (positions are misaligned).
  - Exception: if invisible Unicode was already detected, keep `INVISIBLE_UNICODE` alongside `CIN_INVALID_LENGTH` so the user immediately sees why a visually 21-char string had length 22.
- If `normalizedInput.length === 21`: run **all 6 segment checks independently** via one shared `parseCINSegments()` helper, and return a **partial `CINDecoded`** object where reliably valid segments are populated and error-invalid segments (including non-numeric, `0000`, and future years) are `null` (`stateName` / `companyTypeName` are `null` when unknown or format-invalid; exact rejected values stay in `issues[].message`).
- **Cross-segment policy (Part C):** Do **NOT** reject or flag `L` + `OPC` or `L` + `PTC` (no unverified cross-segment assumptions).
- **Determinism & timezone:** `referenceYear` is injected via `processBatch(rawInput, { referenceYear })` and `validateCIN(normalizedInput, { referenceYear })`. Phase 3 UI must compute `referenceYear` using `Asia/Kolkata` via `getIndiaReferenceYear()`. Non-integer or out-of-range `referenceYear` throws `RangeError`.

### 5.3 Domestic LLPIN Rules
Canonical pattern (anchored, $O(n)$): `^[A-Z]{3}-?[0-9]{4}$`

- **Accepted:** `AAA-1234`, `AAA1234`, `aaa-1234` (→ `normalizedInput: "AAA1234"` or `"AAA-1234"`, `formattedIdentifier: "AAA-1234"`).
- **Anomaly policy:** `0000` numeric suffix (`AAA-0000`, `AAA0000`) → `review` (`LLPIN_ZERO_SERIAL`), with `decoded` populated.
- **Invalid cases** (checked segment-by-segment without cascading garbage):
  - Multiple hyphens, leading/trailing hyphen, underscore, internal space, or Unicode dash (`–`, `—`, `‑`) → `LLPIN_INVALID_SEPARATOR` (explicitly naming Unicode dashes or extra separators).
  - Prefix not exactly 3 ASCII letters → `LLPIN_INVALID_PREFIX`.
  - Suffix not exactly 4 ASCII digits → `LLPIN_INVALID_SUFFIX`.
- **No fabricated attributes:** LLPIN does not encode listing status, state, incorporation year, or company type. Phase 3 UI must label those fields as *"Not applicable (LLP)"* rather than `"Unlisted"` or blank.

---

## 6. Reference Dictionaries & Evidence Provenance

All lookups use `Map` or `Object.hasOwn()` (prototype-safe; `strict: true` + `noUncheckedIndexedAccess: true`).

### 6.1 State / UT Codes (`src/data/stateCodes.ts` — 42 entries; `LA` deliberately omitted)
- **36 entries from the MCA June 2024 published state abbreviation table** (cited in `SPEC.v1.0.raw.md`, `LA` excluded): `AN`, `AP`, `AR`, `AS`, `BR`, `CG`, `CH`, `DD`, `DH`, `DL`, `GA`, `GJ`, `HR`, `HP`, `JK`, `JH`, `KA`, `KL`, `LD`, `MH`, `ML`, `MN`, `MP`, `MZ`, `NL`, `OD`, `PB`, `PY`, `RJ`, `SK`, `TN`, `TR`, `TS`, `UK`, `UP`, `WB`.
  - **Provenance status:** `mca_table` (`current`). Note: not every individual code in this list has been independently cross-checked line-by-line against raw `data.gov.in` Company Master Data CSV rows in this session (§11).
- **2 issuer / government-evidence compatibility codes:**
  - `OR` → Odisha (`legacy`) — e.g., `U40102OR2004SGC007553` (Odisha Power Transmission Corp. Ltd, `optcl.co.in`) and `L31100OR2016PLC025892` (Orient Electric filing).
  - `TG` → Telangana (`alias`) — e.g., `L85195TG1984PLC004507` (Dr. Reddy's Laboratories Ltd), `U64201TG2020PTC144088`, `U72200TG2020PTC142083`.
- **4 secondary-observation entries** (observed in third-party corporate registry pages quoting MCA CINs; pending direct MCA portal / Company Master Data CSV confirmation):
  - `CT` → Chhattisgarh (`secondary_observation`) — e.g., `U45200CT2009PTC021276`, `U45500CT2017PTC007746`.
  - `UR` → Uttarakhand (`secondary_observation`) — e.g., `U18202UR2020PTC011267`.
  - `UT` → Uttarakhand (`secondary_observation`) — e.g., `U46304UT2026PTC020950`.
  - `DN` → Dadra and Nagar Haveli (`secondary_observation`) — e.g., `U40101DN2022PLC005707` (post-2020 merged UT entity).
- **Deliberately omitted:** `LA` (Ladakh) — no issued MCA CIN or direct authoritative table verification obtained; public records indicate Ladakh falls under joint RoC Jammu & Kashmir and Ladakh (`JK`).

### 6.2 Company Type Codes (`src/data/companyTypes.ts` — 12 entries)
- **11 MoSPI Annual Survey of Industries (ASI) Manual ownership codes:** `PLC`, `PTC`, `GOI`, `SGC`, `FLC`, `FTC`, `ULL`, `ULT`, `GAP`, `GAT`, `NPL` (`NPL` tagged `legacy` — pre-2013 Section 25, corresponding to modern Section 8).
- **Critical `FLC` definition:** `FLC` = **"Public limited foreign company incorporated in India"** (per MoSPI ASI Manual — do **not** overwrite with third-party blog claims saying "Financial Lease Company").
- **1 MCA incorporation-certificate-confirmed code:** `OPC` → **"One Person Company"** (e.g., `U63030RJ2019OPC066391`).

---

## 7. TypeScript Contracts (`src/types/identifier.ts`)

Canonical discriminated union (reconciling v1.0 §2.3 vs §5.3 and fixing `"LLP"`/`"LLPIN"` mismatch):

- `ValidationStatus = "valid" | "invalid" | "review"`
- `IssueSeverity = "error" | "review" | "warning"`
- `ValidationIssue = { code: ValidationIssueCode; segment: IdentifierSegment; message: string; severity: IssueSeverity }`
- `CINDecoded` includes `listingCode`, `listingStatus`, `industryCode`, `stateCode`, `stateName`, `stateCodeStatus`, `incorporationYear`, `companyTypeCode`, `companyTypeName`, `companyTypeStatus`, `rocRegistrationNumber` (all segment fields nullable when format-invalid or unknown).
- `LLPINDecoded` includes `prefix`, `serialNumber`, `formattedIdentifier` (no CIN-only `null` fields!).
- `IdentifierResult = CINResult | LLPINResult | UnknownResult`, sharing `id`, `lineNumber`, `originalInput`, `normalizedInput`, `status`, `issues`.
- `BatchResult = { results: IdentifierResult[]; summary: BatchSummary; batchError: ValidationIssue | null; totalEntriesFound: number; maxBatchLines: number }`.

---

## 8. Architecture (Pure Engine + Phase 3 UI)

```text
src/
├── types/identifier.ts
├── data/
│   ├── referenceMetadata.ts
│   ├── stateCodes.ts
│   └── companyTypes.ts
├── lib/
│   ├── normalizeInput.ts
│   ├── detectIdentifier.ts
│   ├── parseCINSegments.ts
│   ├── validateCIN.ts
│   ├── validateLLPIN.ts
│   ├── decodeCIN.ts
│   └── processBatch.ts
├── tests/
│   ├── normalizeInput.test.ts
│   ├── detectIdentifier.test.ts
│   ├── parseCINSegments.test.ts
│   ├── validateCIN.test.ts
│   ├── validateLLPIN.test.ts
│   └── processBatch.test.ts
├── App.tsx           # minimal placeholder in Phase 2; full UI in Phase 3
├── main.tsx
└── index.css
```

Compiler settings: `strict: true`, `noUncheckedIndexedAccess: true`.

---

## 9. Definition of Done & Submission Gates

### Phase 2 (Pure Engine)
- All golden & edge-case tests pass (`npm test`) after observed TDD red-green cycle.
- Zero TypeScript errors (`npx tsc --noEmit`).
- Clean Vite production build (`npm run build`).
- Zero external APIs, DBs, or full UI built yet.

### Phase 3–5 (Before One-Shot Submission — 31 Dec 2026, 11:59 pm IST)
- Desktop & 360px mobile verified, empty/invalid/all-invalid/oversized/50-per-page pagination states working, `Load Sample Batch` control included, honest MCA disclaimer with verified links to MCA Master Data (`https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html`) and MCA Find LLPIN (`https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html`).
- Public GitHub repo with all code pushed.
- Public Vercel deployment tested in an **incognito** browser (no login wall).
- **`ai-chats/`** populated with **complete, unedited `.md` transcripts** showing full user messages (including re-exported ChatGPT chat!).
- Unscripted 5–10 min video (screen + face + voice, open link, all 6 story beats, no script).

---

## 10. Golden Test Matrix (Reference Clock: 2026)

Covers every v1.0 case (`CIN-01`–`CIN-23`, `LLP-01`–`LLP-15`, `IN-01`–`IN-10`, `BATCH-01`–`BATCH-10`) plus all approved v1.1 additions:
- Real state codes: `TG` (`L85195TG1984PLC004507`), `CT` (`U45200CT2009PTC021276`), `UR` (`U18202UR2020PTC011267`), `UT` (`U46304UT2026PTC020950`), `DN` (`U40101DN2022PLC005707`), `OR` (`L31100OR2016PLC025892`, `U40102OR2004SGC007553`).
- `LA` explicitly tested as `review` (`CIN_UNKNOWN_STATE_CODE`), not silently accepted.
- Pre-1850 year (`0973`), all-zero NIC (`00000`), all-zero ROC (`000000`), LLPIN `0000` suffix → `review`.
- Zero year (`0000`), future year (`2027` vs `2026`) → `invalid`.
- `L`+`OPC` and `L`+`PTC` → `valid` (not rejected on unverified cross-segment assumptions).
- All 12 company-type codes (`PLC`, `PTC`, `OPC`, `GOI`, `SGC`, `FLC`, `FTC`, `ULL`, `ULT`, `GAP`, `GAT`, `NPL`).
- Multi-error + unknown combo (`X17110ZZ2027XYZ01A786` → `invalid`, partial decode preserved) and multi-review combo (`U17110ZZ2020XYZ123456` → `review`).
- Hyphenated malformed CIN (`L17110-MH1973-PLC019786` → routed to `CIN`, not `LLPIN`).
- Invisible Unicode (`\uFEFF`, `\u200B`, `\u00A0`), Cyrillic homoglyph (`АAA-1234`), Unicode dashes (`–`, `—`), Excel/CSV quotes & trailing commas, visual confusables (`O` vs `0`).
- Foreign ID hint (`F04662` → `UNKNOWN`, `FOREIGN_IDENTIFIER_UNSUPPORTED`).
- Mixed line endings (`\r\n`, `\n`, `\r`), exact physical `lineNumber` across blank lines, determinism, `MAX_LINE_LENGTH = 256` (incl. 257-char and 100,000-char lines), exact `5,000`-entry batch success, `5,001`-entry `BATCH_LIMIT_EXCEEDED` rejection (0 partial results), `Asia/Kolkata` UTC New Year boundary, 1,000-line batch stress check, prototype-key safety (`__proto__`, `constructor`, `toString`).

---

## 11. Unresolved Factual Assumptions (Not Silently Turned Into Rules)

1. **Direct MCA June 2024 PDF & `data.gov.in` Company Master Data CSV inspection:** Not downloadable directly in this build environment. Individual codes carried forward from the v1.0 table (`CG`, `UK`, `DH`, `DD`, `OD`, `TS`, `LD`, `AN`, `CH`, `MZ`, `SK`, `PY`, etc.) have **not** each been confirmed against raw `data.gov.in` rows in this session.
2. **Ladakh (`LA`) code:** Excluded until an issued MCA CIN or official MCA table confirms `LA` is allotted (Ladakh is currently understood to share RoC J&K, code `JK`).
3. **Secondary-observation codes (`CT`, `UR`, `UT`, `DN`):** Confirmed on third-party corporate registry pages quoting CINs, pending direct confirmation on `mca.gov.in` Master Data or bulk CSV.
4. **Exhaustiveness of company-type codes:** Other codes mentioned informally online (e.g., `NDI`, `FGC`, `NCO`) were **not** added without primary MoSPI/MCA verification.
5. **`FLC` terminology:** Preserved per MoSPI ASI Manual (*"Public limited foreign company incorporated in India"*); several third-party blogs report *"Financial Lease Company as Public Limited"*.
6. **FCRN / FLLPIN exact digit-length rules:** Heuristic `^F\d{4,7}$` is used solely to emit an explanatory out-of-scope message — it is **not** an official MCA format validator.
7. **NIC code semantic lookup:** Versioned NIC-2008 / NIC-2025 existence & descriptions are out of MVP scope; any 5-digit non-all-zero numeric string is structurally accepted.
8. **Zero-value codes & pre-1850 years:** Treated as `review` (not `invalid`) because authoritative MCA confirmation on whether `00000`, `000000`, `AAA-0000`, or pre-1850 dates can ever occur was not obtained.
9. **Cross-segment listing combinations (`L`+`OPC`, `L`+`PTC`, `L`+`NPL`, etc.):** Not rejected or flagged pending authoritative MCA Master Data analysis (note debt-listed private companies exist under Indian corporate law).
10. **Timezone of `referenceYear`:** Phase 3 UI supplies `referenceYear` explicitly via `getIndiaReferenceYear()` (`Asia/Kolkata`). The validation engine remains deterministic through injected `referenceYear`.
