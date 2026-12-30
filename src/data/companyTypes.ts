import type { CompanyTypeEntry } from "../types/identifier.ts";

function mospiEntry(
  code: string,
  name: string,
  status: "current" | "legacy" = "current",
  note = "Documented in the MoSPI Annual Survey of Industries (ASI) instruction manual.",
): CompanyTypeEntry {
  return {
    code,
    name,
    status,
    provenance: {
      sourceId: "mospi_asi_manual",
      note,
    },
  };
}

const COMPANY_TYPE_ENTRIES: readonly CompanyTypeEntry[] = [
  mospiEntry("PLC", "Public limited Indian non-government company"),
  mospiEntry("PTC", "Private limited Indian non-government company"),
  {
    code: "OPC",
    name: "One Person Company",
    status: "current",
    provenance: {
      sourceId: "mca_incorporation_certificate",
      note: "Confirmed from MCA-issued Certificates of Incorporation (Companies Act, 2013).",
      examples: ["U63030RJ2019OPC066391"],
    },
  },
  mospiEntry("GOI", "Union Government company"),
  mospiEntry("SGC", "State Government company"),
  mospiEntry(
    "FLC",
    "Public limited foreign company incorporated in India",
    "current",
    "Preserved per MoSPI ASI Manual. Note: several third-party blogs erroneously label FLC as 'Financial Lease Company'.",
  ),
  mospiEntry("FTC", "Private limited foreign company incorporated in India"),
  mospiEntry("ULL", "Unlimited liability public company"),
  mospiEntry("ULT", "Unlimited liability private company"),
  mospiEntry("GAP", "Guarantee and association public"),
  mospiEntry("GAT", "Guarantee and association private"),
  mospiEntry(
    "NPL",
    "Section 25 / not-for-profit legacy company",
    "legacy",
    "Legacy Section 25 classification under the MoSPI ASI manual; corresponds to modern Section 8 not-for-profit companies.",
  ),
];

export const COMPANY_TYPES: ReadonlyMap<string, CompanyTypeEntry> = new Map(
  COMPANY_TYPE_ENTRIES.map((entry) => [entry.code, entry]),
);

export function lookupCompanyType(code: string): CompanyTypeEntry | undefined {
  return COMPANY_TYPES.get(code);
}
