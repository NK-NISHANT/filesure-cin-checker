import { describe, expect, it } from "vitest";
import { validateCIN } from "../lib/validateCIN.ts";

const REF = { referenceYear: 2026 };

describe("validateCIN — golden matrix", () => {
  it("validates standard issued CINs (CIN-01 through CIN-08)", () => {
    const r1 = validateCIN("L17110MH1973PLC019786", REF);
    expect(r1.status).toBe("valid");
    expect(r1.issues).toEqual([]);
    expect(r1.decoded).toEqual({
      listingCode: "L",
      listingStatus: "Listed",
      industryCode: "17110",
      stateCode: "MH",
      stateName: "Maharashtra",
      stateCodeStatus: "current",
      incorporationYear: "1973",
      companyTypeCode: "PLC",
      companyTypeName: "Public limited Indian non-government company",
      companyTypeStatus: "current",
      rocRegistrationNumber: "019786",
    });

    const cases: Array<[string, string, string]> = [
      ["U74900DL2015PTC282029", "Delhi", "PTC"],
      ["U63030RJ2019OPC066391", "Rajasthan", "OPC"],
      ["U74999DL2020GOI000001", "Delhi", "GOI"],
      ["U74999DL2020SGC000001", "Delhi", "SGC"],
      ["U74999OR2018NPL000001", "Odisha", "NPL"],
      ["U12345OD2020PTC123456", "Odisha", "PTC"],
      ["U12345UK2020PTC123456", "Uttarakhand", "PTC"],
    ];

    for (const [cin, stateName, typeCode] of cases) {
      const res = validateCIN(cin, REF);
      expect(res.status, cin).toBe("valid");
      expect(res.decoded?.stateName, cin).toBe(stateName);
      expect(res.decoded?.companyTypeCode, cin).toBe(typeCode);
    }
  });

  it("validates real issuer/secondary-observation historical state codes and pre-1956 company", () => {
    const issued: Array<[string, string, string, string]> = [
      ["L85195TG1984PLC004507", "Telangana", "alias", "1984"],
      ["U40102OR2004SGC007553", "Odisha", "legacy", "2004"],
      ["L31100OR2016PLC025892", "Odisha", "legacy", "2016"],
      ["U45200CT2009PTC021276", "Chhattisgarh", "secondary_observation", "2009"],
      ["U18202UR2020PTC011267", "Uttarakhand", "secondary_observation", "2020"],
      ["U46304UT2026PTC020950", "Uttarakhand", "secondary_observation", "2026"],
      ["U40101DN2022PLC005707", "Dadra and Nagar Haveli", "secondary_observation", "2022"],
      ["L27100MH1907PLC000260", "Maharashtra", "current", "1907"],
    ];

    for (const [cin, stateName, stateStatus, year] of issued) {
      const res = validateCIN(cin, REF);
      expect(res.status, cin).toBe("valid");
      expect(res.decoded?.stateName, cin).toBe(stateName);
      expect(res.decoded?.stateCodeStatus, cin).toBe(stateStatus);
      expect(res.decoded?.incorporationYear, cin).toBe(year);
    }
  });

  it("recognises all 12 documented company types including exact MoSPI FLC wording", () => {
    const codes: Array<[string, string]> = [
      ["PLC", "Public limited Indian non-government company"],
      ["PTC", "Private limited Indian non-government company"],
      ["OPC", "One Person Company"],
      ["GOI", "Union Government company"],
      ["SGC", "State Government company"],
      ["FLC", "Public limited foreign company incorporated in India"],
      ["FTC", "Private limited foreign company incorporated in India"],
      ["ULL", "Unlimited liability public company"],
      ["ULT", "Unlimited liability private company"],
      ["GAP", "Guarantee and association public"],
      ["GAT", "Guarantee and association private"],
      ["NPL", "Section 25 / not-for-profit legacy company"],
    ];

    for (const [code, name] of codes) {
      const res = validateCIN(`U17110MH2020${code}019786`, REF);
      expect(res.status, code).toBe("valid");
      expect(res.decoded?.companyTypeName, code).toBe(name);
    }
  });

  it("does not reject L+OPC or L+PTC on unverified cross-segment assumptions", () => {
    expect(validateCIN("L17110MH2020OPC123456", REF).status).toBe("valid");
    expect(validateCIN("L17110MH2020PTC123456", REF).status).toBe("valid");
  });

  it("preserves leading zero in NIC code (CIN-23) and accepts current reference year", () => {
    const res = validateCIN("U01710MH2026PTC000010", REF);
    expect(res.status).toBe("valid");
    expect(res.decoded?.industryCode).toBe("01710");
    expect(res.decoded?.rocRegistrationNumber).toBe("000010");
  });

  it("stops segment checks and returns decoded: null when length !== 21 (CIN-10, CIN-11, CIN-21)", () => {
    for (const bad of [
      "L17110MH1973PLC01978", // 20
      "L17110MH1973PLC0197860", // 22
      "L17110-MH1973-PLC019786", // hyphenated 23
      "U74900 DL 2015 PTC 282029", // internal spaces 25
    ]) {
      const res = validateCIN(bad, REF);
      expect(res.status, bad).toBe("invalid");
      expect(res.decoded, bad).toBeNull();
      expect(res.issues.map((i) => i.code), bad).toEqual(["CIN_INVALID_LENGTH"]);
    }
  });

  it("reports individual segment format errors (CIN-12..14, 16..18, 20, 22, confusables)", () => {
    expect(validateCIN("X17110MH1973PLC019786", REF).issues[0]?.code).toBe(
      "CIN_INVALID_LISTING_MARKER",
    );
    expect(validateCIN("L17A10MH1973PLC019786", REF).issues[0]?.code).toBe(
      "CIN_INVALID_INDUSTRY_CODE",
    );
    expect(validateCIN("U171OMH1973PLC019786", REF).issues[0]?.code).toBe(
      "CIN_INVALID_LENGTH",
    );
    expect(validateCIN("U1711OMH1973PLC019786", REF).issues[0]?.code).toBe(
      "CIN_INVALID_INDUSTRY_CODE",
    );
    expect(validateCIN("L17110M11973PLC019786", REF).issues[0]?.code).toBe(
      "CIN_INVALID_STATE_CODE_FORMAT",
    );
    expect(validateCIN("L17110MH20A3PLC019786", REF).issues[0]?.code).toBe(
      "CIN_INVALID_YEAR_FORMAT",
    );
    expect(validateCIN("L17110MH0000PLC019786", REF).issues[0]?.code).toBe(
      "CIN_ZERO_YEAR",
    );
    expect(validateCIN("L17110MH0000PLC019786", REF).decoded?.incorporationYear).toBeNull();
    expect(validateCIN("L17110MH2027PLC019786", REF).issues[0]?.code).toBe(
      "CIN_FUTURE_YEAR",
    );
    expect(validateCIN("L17110MH2027PLC019786", REF).decoded?.incorporationYear).toBeNull();
    // Cyrillic M (U+041C) homoglyph in state code must fail ASCII format check.
    const cyrillicState = validateCIN("L17110\u041CH1973PLC019786", REF);
    expect(cyrillicState.issues[0]?.code).toBe("CIN_INVALID_STATE_CODE_FORMAT");
    expect(cyrillicState.decoded?.stateCode).toBeNull();
    expect(validateCIN("L17110MH1973P1C019786", REF).issues[0]?.code).toBe(
      "CIN_INVALID_COMPANY_TYPE_FORMAT",
    );
    expect(validateCIN("L17110MH1973PLC01A786", REF).issues[0]?.code).toBe(
      "CIN_INVALID_ROC_NUMBER",
    );
    expect(validateCIN("L17110MH1973PLCO19786", REF).issues[0]?.code).toBe(
      "CIN_INVALID_ROC_NUMBER",
    );
    expect(validateCIN("L1711@MH1973PLC019786", REF).issues[0]?.code).toBe(
      "CIN_INVALID_INDUSTRY_CODE",
    );
  });

  it("flags unknown codes (incl. LA) and approved anomalies as review", () => {
    const zz = validateCIN("U17110ZZ2020PTC123456", REF);
    expect(zz.status).toBe("review");
    expect(zz.issues[0]?.code).toBe("CIN_UNKNOWN_STATE_CODE");
    expect(zz.decoded?.stateName).toBeNull();
    expect(zz.decoded?.stateCodeStatus).toBe("unknown");

    const la = validateCIN("U17110LA2020PTC123456", REF);
    expect(la.status).toBe("review");
    expect(la.issues[0]?.code).toBe("CIN_UNKNOWN_STATE_CODE");

    const xyz = validateCIN("U17110MH2020XYZ123456", REF);
    expect(xyz.status).toBe("review");
    expect(xyz.issues[0]?.code).toBe("CIN_UNKNOWN_COMPANY_TYPE_CODE");
    expect(xyz.decoded?.companyTypeName).toBeNull();

    const preAct = validateCIN("U17110MH0973PTC123456", REF);
    expect(preAct.status).toBe("review");
    expect(preAct.issues[0]?.code).toBe("CIN_PRE_ACT_YEAR");
    expect(preAct.decoded?.incorporationYear).toBe("0973");

    const zeroNicAndRoc = validateCIN("U00000MH2020PTC000000", REF);
    expect(zeroNicAndRoc.status).toBe("review");
    expect(zeroNicAndRoc.issues.map((i) => i.code)).toEqual([
      "CIN_ALL_ZERO_NIC",
      "CIN_ALL_ZERO_ROC_NUMBER",
    ]);

    const bothUnknown = validateCIN("U17110ZZ2020XYZ123456", REF);
    expect(bothUnknown.status).toBe("review");
    expect(bothUnknown.issues.map((i) => i.code)).toEqual([
      "CIN_UNKNOWN_STATE_CODE",
      "CIN_UNKNOWN_COMPANY_TYPE_CODE",
    ]);
    expect(bothUnknown.decoded?.listingStatus).toBe("Unlisted");
    expect(bothUnknown.decoded?.incorporationYear).toBe("2020");
  });

  it("applies invalid > review > valid precedence and keeps partial decode on 21-char multi-error CIN", () => {
    const res = validateCIN("X17110ZZ2027XYZ01A786", REF);
    expect(res.status).toBe("invalid");
    expect(res.issues.map((i) => i.code)).toEqual([
      "CIN_INVALID_LISTING_MARKER",
      "CIN_UNKNOWN_STATE_CODE",
      "CIN_FUTURE_YEAR",
      "CIN_UNKNOWN_COMPANY_TYPE_CODE",
      "CIN_INVALID_ROC_NUMBER",
    ]);
    expect(res.decoded).toEqual({
      listingCode: null,
      listingStatus: null,
      industryCode: "17110",
      stateCode: "ZZ",
      stateName: null,
      stateCodeStatus: "unknown",
      incorporationYear: null,
      companyTypeCode: "XYZ",
      companyTypeName: null,
      companyTypeStatus: "unknown",
      rocRegistrationNumber: null,
    });
  });

  it("rejects non-integer or invalid referenceYear explicitly", () => {
    expect(() => validateCIN("L17110MH1973PLC019786", { referenceYear: Number.NaN })).toThrow(
      RangeError,
    );
    expect(() => validateCIN("L17110MH1973PLC019786", { referenceYear: 2026.5 })).toThrow(
      RangeError,
    );
  });
});
