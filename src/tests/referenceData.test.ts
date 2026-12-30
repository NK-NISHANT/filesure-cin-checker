import { describe, expect, it } from "vitest";
import { COMPANY_TYPES, lookupCompanyType } from "../data/companyTypes.ts";
import { REFERENCE_METADATA } from "../data/referenceMetadata.ts";
import { STATE_CODES, lookupStateCode } from "../data/stateCodes.ts";

describe("reference data provenance and safety", () => {
  it("documents every evidence source referenced by state and company-type entries", () => {
    for (const entry of STATE_CODES.values()) {
      expect(REFERENCE_METADATA[entry.provenance.sourceId]).toBeDefined();
      expect(entry.provenance.note.trim().length).toBeGreaterThan(0);
    }
    for (const entry of COMPANY_TYPES.values()) {
      expect(REFERENCE_METADATA[entry.provenance.sourceId]).toBeDefined();
      expect(entry.provenance.note.trim().length).toBeGreaterThan(0);
    }
  });

  it("excludes LA (Ladakh) until authoritative evidence exists", () => {
    expect(lookupStateCode("LA")).toBeUndefined();
    expect(STATE_CODES.has("LA")).toBe(false);
  });

  it("includes all 36 approved MCA June 2024 table entries (excluding LA)", () => {
    const expected = [
      "AN", "AP", "AR", "AS", "BR", "CG", "CH", "DD", "DH", "DL", "GA", "GJ",
      "HR", "HP", "JK", "JH", "KA", "KL", "LD", "MH", "ML", "MN", "MP", "MZ",
      "NL", "OD", "PB", "PY", "RJ", "SK", "TN", "TR", "TS", "UK", "UP", "WB",
    ];
    for (const code of expected) {
      expect(lookupStateCode(code), `Missing state code ${code}`).toBeDefined();
    }
  });

  it("marks OR and TG with issuer/government provenance", () => {
    const orEntry = lookupStateCode("OR");
    const tgEntry = lookupStateCode("TG");
    expect(orEntry?.name).toBe("Odisha");
    expect(orEntry?.status).toBe("legacy");
    expect(orEntry?.provenance.sourceId).toBe("issuer_government_disclosure");
    expect(tgEntry?.name).toBe("Telangana");
    expect(tgEntry?.status).toBe("alias");
    expect(tgEntry?.provenance.sourceId).toBe("issuer_government_disclosure");
  });

  it("marks CT, UR, UT and DN strictly as secondary_observation entries", () => {
    for (const [code, name] of [
      ["CT", "Chhattisgarh"],
      ["UR", "Uttarakhand"],
      ["UT", "Uttarakhand"],
      ["DN", "Dadra and Nagar Haveli"],
    ] as const) {
      const entry = lookupStateCode(code);
      expect(entry?.name).toBe(name);
      expect(entry?.status).toBe("secondary_observation");
      expect(entry?.provenance.sourceId).toBe("secondary_registry_observation");
    }
  });

  it("preserves exact MoSPI FLC definition and NPL legacy status", () => {
    const flc = lookupCompanyType("FLC");
    expect(flc?.name).toBe("Public limited foreign company incorporated in India");
    expect(flc?.provenance.sourceId).toBe("mospi_asi_manual");
    const npl = lookupCompanyType("NPL");
    expect(npl?.status).toBe("legacy");
    const opc = lookupCompanyType("OPC");
    expect(opc?.name).toBe("One Person Company");
    expect(opc?.provenance.sourceId).toBe("mca_incorporation_certificate");
  });

  it("is immune to Object.prototype property keys", () => {
    for (const key of ["__proto__", "constructor", "toString", "valueOf"]) {
      expect(lookupStateCode(key)).toBeUndefined();
      expect(lookupCompanyType(key)).toBeUndefined();
    }
  });
});
