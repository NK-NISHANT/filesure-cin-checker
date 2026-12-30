import { describe, expect, it } from "vitest";
import { parseCINSegments } from "../lib/parseCINSegments.ts";

describe("parseCINSegments", () => {
  it("slices a 21-character CIN into its exact 6 segments", () => {
    expect(parseCINSegments("L17110MH1973PLC019786")).toEqual({
      listingMarker: "L",
      industryCode: "17110",
      stateCode: "MH",
      incorporationYear: "1973",
      companyTypeCode: "PLC",
      rocRegistrationNumber: "019786",
    });
  });

  it("preserves leading zeros as strings in NIC and ROC segments", () => {
    const parsed = parseCINSegments("U01710MH2020PTC000001");
    expect(parsed?.industryCode).toBe("01710");
    expect(parsed?.rocRegistrationNumber).toBe("000001");
  });

  it("returns null whenever length is not exactly 21", () => {
    expect(parseCINSegments("L17110MH1973PLC01978")).toBeNull();
    expect(parseCINSegments("L17110MH1973PLC0197860")).toBeNull();
    expect(parseCINSegments("")).toBeNull();
  });
});
