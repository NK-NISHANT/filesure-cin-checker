import { describe, expect, it } from "vitest";
import { validateLLPIN } from "../lib/validateLLPIN.ts";

describe("validateLLPIN — golden matrix", () => {
  it("accepts hyphenated and non-hyphenated domestic LLPINs and formats canonically", () => {
    const hyphen = validateLLPIN("AAA-1234");
    expect(hyphen.status).toBe("valid");
    expect(hyphen.issues).toEqual([]);
    expect(hyphen.decoded).toEqual({
      prefix: "AAA",
      serialNumber: "1234",
      formattedIdentifier: "AAA-1234",
    });

    const plain = validateLLPIN("AAA1234");
    expect(plain.status).toBe("valid");
    expect(plain.decoded?.formattedIdentifier).toBe("AAA-1234");

    expect(validateLLPIN("AAB-3882").status).toBe("valid");
  });

  it("flags 0000 suffix as review while still returning decoded LLPIN", () => {
    const zero = validateLLPIN("AAA-0000");
    expect(zero.status).toBe("review");
    expect(zero.issues.map((i) => i.code)).toEqual(["LLPIN_ZERO_SERIAL"]);
    expect(zero.decoded?.formattedIdentifier).toBe("AAA-0000");
  });

  it("rejects invalid prefix, suffix, and separator cases (LLP-05 through LLP-15 + Unicode)", () => {
    const cases: Array<[string, string]> = [
      ["AA-1234", "LLPIN_INVALID_PREFIX"],
      ["ABCD-1234", "LLPIN_INVALID_PREFIX"],
      ["12A-1234", "LLPIN_INVALID_PREFIX"],
      ["АAA-1234", "LLPIN_INVALID_PREFIX"], // Cyrillic homoglyph A
      ["ABC-123", "LLPIN_INVALID_SUFFIX"],
      ["ABC-12345", "LLPIN_INVALID_SUFFIX"],
      ["ABC-12A4", "LLPIN_INVALID_SUFFIX"],
      ["ABC123A", "LLPIN_INVALID_SUFFIX"],
      ["ABC--1234", "LLPIN_INVALID_SEPARATOR"],
      ["ABC-1234-", "LLPIN_INVALID_SEPARATOR"],
      ["-AAA1234", "LLPIN_INVALID_SEPARATOR"],
      ["ABC 1234", "LLPIN_INVALID_SEPARATOR"],
      ["ABC_1234", "LLPIN_INVALID_SEPARATOR"],
      ["ABC–1234", "LLPIN_INVALID_SEPARATOR"], // en-dash U+2013
      ["ABC—1234", "LLPIN_INVALID_SEPARATOR"], // em-dash U+2014
    ];

    for (const [input, expectedCode] of cases) {
      const res = validateLLPIN(input);
      expect(res.status, input).toBe("invalid");
      expect(res.decoded, input).toBeNull();
      expect(
        res.issues.some((i) => i.code === expectedCode),
        `${input}: expected ${expectedCode}, got ${res.issues.map((i) => i.code).join(",")}`,
      ).toBe(true);
    }
  });

  it("describes Unicode dashes clearly in error message", () => {
    const enDash = validateLLPIN("ABC–1234");
    expect(enDash.issues[0]?.message).toMatch(/U\+2013/i);
  });
});
