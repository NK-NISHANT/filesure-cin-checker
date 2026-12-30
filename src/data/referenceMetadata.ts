import type { EvidenceSourceId } from "../types/identifier.ts";

export interface ReferenceSourceInfo {
  id: EvidenceSourceId;
  title: string;
  reference: string;
  lastReviewed: string;
  verifiedInSession: boolean;
  notes: string;
}

export const REFERENCE_DATA_VERSION = "1.1.0";
export const REFERENCE_DATA_REVIEWED_ON = "2026-12-30";

export const REFERENCE_METADATA: Readonly<
  Record<EvidenceSourceId, ReferenceSourceInfo>
> = {
  mca_cdm_metadata: {
    id: "mca_cdm_metadata",
    title: "MCA Corporate Data Management — CIN Metadata",
    reference: "https://www.mcacdm.nic.in/docs/metadata.pdf",
    lastReviewed: REFERENCE_DATA_REVIEWED_ON,
    verifiedInSession: true,
    notes:
      "Confirms the 21-character CIN structure (listing marker, 5-digit NIC, 2-letter state code, 4-digit year, 3-letter company type, 6-digit ROC sequence).",
  },
  mca_june_2024_table: {
    id: "mca_june_2024_table",
    title: "MCA June 2024 State/UT Abbreviation Table (via SPEC v1.0)",
    reference: "SPEC.v1.0.raw.md §2.2 Rule CIN-04 (MCA Monthly Information Bulletin cited)",
    lastReviewed: REFERENCE_DATA_REVIEWED_ON,
    verifiedInSession: false,
    notes:
      "Direct PDF download of the MCA June 2024 bulletin and bulk data.gov.in Company Master Data CSV were unavailable in this session. LA (Ladakh) is intentionally excluded until verified against issued CINs or primary MCA data.",
  },
  mospi_asi_manual: {
    id: "mospi_asi_manual",
    title: "MoSPI Annual Survey of Industries (ASI) Instruction Manual",
    reference:
      "https://mospi.gov.in/sites/default/files/publication_reports/ASI/ASI_Manual_2021-22.pdf",
    lastReviewed: REFERENCE_DATA_REVIEWED_ON,
    verifiedInSession: true,
    notes:
      "Grounds 11 ownership codes: PLC, PTC, GOI, SGC, FLC, FTC, ULL, ULT, GAP, GAT, NPL. FLC is explicitly preserved as 'Public limited foreign company incorporated in India' (third-party blogs sometimes contradict this wording).",
  },
  mca_incorporation_certificate: {
    id: "mca_incorporation_certificate",
    title: "MCA Certificate of Incorporation (OPC Evidence)",
    reference: "SPEC.v1.0.raw.md §2.2 Rule CIN-06 (U63030RJ2019OPC066391)",
    lastReviewed: REFERENCE_DATA_REVIEWED_ON,
    verifiedInSession: true,
    notes: "Confirms OPC is genuinely issued by MCA in 21-character CINs.",
  },
  issuer_government_disclosure: {
    id: "issuer_government_disclosure",
    title: "Issuer / Government Public CIN Disclosures",
    reference: "Company websites & exchange/statutory filings (e.g., optcl.co.in, NSE)",
    lastReviewed: REFERENCE_DATA_REVIEWED_ON,
    verifiedInSession: true,
    notes:
      "Grounds compatibility codes OR (Odisha) and TG (Telangana) observed in published issuer/government CINs.",
  },
  secondary_registry_observation: {
    id: "secondary_registry_observation",
    title: "Secondary Corporate Registry Observations",
    reference: "Third-party corporate data mirrors quoting MCA CINs (pending primary MCA CSV check)",
    lastReviewed: REFERENCE_DATA_REVIEWED_ON,
    verifiedInSession: true,
    notes:
      "Records CT (Chhattisgarh), UR/UT (Uttarakhand), and DN (Dadra and Nagar Haveli) observed in quoted CINs. Not yet cross-checked directly against MCA21 Master Data or data.gov.in bulk CSV.",
  },
};
