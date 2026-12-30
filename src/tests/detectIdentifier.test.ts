import { describe, expect, it } from "vitest";
import { detectIdentifier } from "../lib/detectIdentifier.ts";

describe("detectIdentifier", () => {
  it("detects standard and near-length CIN candidates", () => {
    expect(detectIdentifier("L17110MH1973PLC019786")).toBe("CIN");
    expect(detectIdentifier("L17110MH1973PLC01978")).toBe("CIN"); // 20 chars
    expect(detectIdentifier("L17110MH1973PLC0197860")).toBe("CIN"); // 22 chars
    expect(detectIdentifier("X17110ZZ2027XYZ01A786")).toBe("CIN"); // 21 chars invalid prefix
  });

  it("routes malformed hyphenated or spaced CINs to CIN before LLPIN", () => {
    expect(detectIdentifier("L17110-MH1973-PLC019786")).toBe("CIN");
    expect(detectIdentifier("U74900 DL 2015 PTC 282029")).toBe("CIN");
    expect(detectIdentifier("U17110MH")).toBe("CIN");
  });

  it("distinguishes foreign FCRN/FLLPIN-shaped identifiers from domestic CIN/LLPIN", () => {
    expect(detectIdentifier("F04662")).toBe("FOREIGN");
    expect(detectIdentifier("F00123")).toBe("FOREIGN");
    expect(detectIdentifier("F000123")).toBe("FOREIGN");
  });

  it("detects valid and malformed LLPIN candidates", () => {
    expect(detectIdentifier("AAA-1234")).toBe("LLPIN");
    expect(detectIdentifier("AAA1234")).toBe("LLPIN");
    expect(detectIdentifier("AA-1234")).toBe("LLPIN");
    expect(detectIdentifier("ABCD-1234")).toBe("LLPIN");
    expect(detectIdentifier("ABC-123")).toBe("LLPIN");
    expect(detectIdentifier("ABC-12345")).toBe("LLPIN");
    expect(detectIdentifier("ABC--1234")).toBe("LLPIN");
    expect(detectIdentifier("ABC-1234-")).toBe("LLPIN");
    expect(detectIdentifier("-AAA1234")).toBe("LLPIN");
    expect(detectIdentifier("ABC 1234")).toBe("LLPIN");
    expect(detectIdentifier("ABC_1234")).toBe("LLPIN");
    expect(detectIdentifier("ABC–1234")).toBe("LLPIN");
    expect(detectIdentifier("12A-1234")).toBe("LLPIN");
    expect(detectIdentifier("ABC123A")).toBe("LLPIN");
    expect(detectIdentifier("LLP-1234")).toBe("LLPIN");
    expect(detectIdentifier("UAB-1234")).toBe("LLPIN");
    expect(detectIdentifier("LLP-123456")).toBe("LLPIN");
    expect(detectIdentifier("UAB-123456")).toBe("LLPIN");
  });

  it("classifies unrelated strings as UNKNOWN", () => {
    expect(detectIdentifier("INVALID")).toBe("UNKNOWN");
    expect(detectIdentifier("12345")).toBe("UNKNOWN");
    expect(detectIdentifier("HELLO")).toBe("UNKNOWN");
  });
});
