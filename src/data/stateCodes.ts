import type { StateCodeEntry } from "../types/identifier.ts";

const MCA_TABLE_NOTE =
  "Carried from the MCA June 2024 state abbreviation table cited in SPEC v1.0; individual bulk data.gov.in CIN verification remains pending.";

function mcaEntry(code: string, name: string, note = MCA_TABLE_NOTE): StateCodeEntry {
  return {
    code,
    name,
    status: "current",
    provenance: {
      sourceId: "mca_june_2024_table",
      note,
    },
  };
}

const STATE_CODE_ENTRIES: readonly StateCodeEntry[] = [
  // 36 entries from the MCA June 2024 table cited in SPEC v1.0 (LA intentionally omitted).
  mcaEntry("AN", "Andaman and Nicobar Islands"),
  mcaEntry("AP", "Andhra Pradesh"),
  mcaEntry("AR", "Arunachal Pradesh"),
  mcaEntry("AS", "Assam"),
  mcaEntry("BR", "Bihar"),
  mcaEntry(
    "CG",
    "Chhattisgarh",
    `${MCA_TABLE_NOTE} Note: secondary registry observations also show CT in issued CINs.`,
  ),
  mcaEntry("CH", "Chandigarh"),
  mcaEntry(
    "DD",
    "Daman and Diu",
    `${MCA_TABLE_NOTE} Note: merged with Dadra and Nagar Haveli in 2020; see DN secondary observation.`,
  ),
  mcaEntry(
    "DH",
    "Dadra and Nagar Haveli",
    `${MCA_TABLE_NOTE} Note: secondary registry observations show DN in issued CINs.`,
  ),
  mcaEntry("DL", "Delhi"),
  mcaEntry("GA", "Goa"),
  mcaEntry("GJ", "Gujarat"),
  mcaEntry("HR", "Haryana"),
  mcaEntry("HP", "Himachal Pradesh"),
  mcaEntry(
    "JK",
    "Jammu and Kashmir",
    `${MCA_TABLE_NOTE} Public references indicate RoC J&K also administers Ladakh; LA is omitted pending evidence.`,
  ),
  mcaEntry("JH", "Jharkhand"),
  mcaEntry("KA", "Karnataka"),
  mcaEntry("KL", "Kerala"),
  mcaEntry("LD", "Lakshadweep"),
  mcaEntry("MH", "Maharashtra"),
  mcaEntry("ML", "Meghalaya"),
  mcaEntry("MN", "Manipur"),
  mcaEntry("MP", "Madhya Pradesh"),
  mcaEntry("MZ", "Mizoram"),
  mcaEntry("NL", "Nagaland"),
  mcaEntry(
    "OD",
    "Odisha",
    `${MCA_TABLE_NOTE} Note: issued CIN disclosures also use legacy code OR.`,
  ),
  mcaEntry("PB", "Punjab"),
  mcaEntry("PY", "Puducherry"),
  mcaEntry("RJ", "Rajasthan"),
  mcaEntry("SK", "Sikkim"),
  mcaEntry("TN", "Tamil Nadu"),
  mcaEntry("TR", "Tripura"),
  mcaEntry(
    "TS",
    "Telangana",
    `${MCA_TABLE_NOTE} Note: issued CIN disclosures also use alias code TG.`,
  ),
  mcaEntry(
    "UK",
    "Uttarakhand",
    `${MCA_TABLE_NOTE} Note: secondary registry observations also show UR and UT in issued CINs.`,
  ),
  mcaEntry("UP", "Uttar Pradesh"),
  mcaEntry("WB", "West Bengal"),

  // Issuer / government disclosure compatibility codes.
  {
    code: "OR",
    name: "Odisha",
    status: "legacy",
    provenance: {
      sourceId: "issuer_government_disclosure",
      note: "Legacy Odisha code appearing in government/listed company CIN disclosures alongside OD.",
      examples: ["U40102OR2004SGC007553", "L31100OR2016PLC025892"],
    },
  },
  {
    code: "TG",
    name: "Telangana",
    status: "alias",
    provenance: {
      sourceId: "issuer_government_disclosure",
      note: "Telangana code observed in issued public/private company CINs alongside TS reporting.",
      examples: [
        "L85195TG1984PLC004507",
        "U64201TG2020PTC144088",
        "U72200TG2020PTC142083",
      ],
    },
  },

  // Secondary-observation entries (pending direct MCA21 / data.gov.in CSV confirmation).
  {
    code: "CT",
    name: "Chhattisgarh",
    status: "secondary_observation",
    provenance: {
      sourceId: "secondary_registry_observation",
      note: "Secondary observation of Chhattisgarh CINs on third-party registry mirrors; verify against MCA Master Data.",
      examples: ["U45200CT2009PTC021276", "U45500CT2017PTC007746"],
    },
  },
  {
    code: "UR",
    name: "Uttarakhand",
    status: "secondary_observation",
    provenance: {
      sourceId: "secondary_registry_observation",
      note: "Secondary observation of Uttarakhand CINs on third-party registry mirrors; verify against MCA Master Data.",
      examples: ["U18202UR2020PTC011267"],
    },
  },
  {
    code: "UT",
    name: "Uttarakhand",
    status: "secondary_observation",
    provenance: {
      sourceId: "secondary_registry_observation",
      note: "Secondary observation of Uttarakhand CINs on third-party registry mirrors; verify against MCA Master Data.",
      examples: ["U46304UT2026PTC020950"],
    },
  },
  {
    code: "DN",
    name: "Dadra and Nagar Haveli",
    status: "secondary_observation",
    provenance: {
      sourceId: "secondary_registry_observation",
      note: "Secondary observation of Dadra and Nagar Haveli (and post-2020 merged UT) CIN on third-party registry mirror; verify against MCA Master Data.",
      examples: ["U40101DN2022PLC005707"],
    },
  },
];

export const STATE_CODES: ReadonlyMap<string, StateCodeEntry> = new Map(
  STATE_CODE_ENTRIES.map((entry) => [entry.code, entry]),
);

export function lookupStateCode(code: string): StateCodeEntry | undefined {
  return STATE_CODES.get(code);
}
