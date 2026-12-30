import { lookupCompanyType } from "../data/companyTypes.ts";
import { lookupStateCode } from "../data/stateCodes.ts";
import type { CINDecoded, CINSegments } from "../types/identifier.ts";

const FIVE_DIGITS = /^[0-9]{5}$/;
const TWO_LETTERS = /^[A-Z]{2}$/;
const FOUR_DIGITS = /^[0-9]{4}$/;
const THREE_LETTERS = /^[A-Z]{3}$/;
const SIX_DIGITS = /^[0-9]{6}$/;

export function decodeCIN(segments: CINSegments): CINDecoded {
  const isListed = segments.listingMarker === "L";
  const isUnlisted = segments.listingMarker === "U";

  const stateFormatValid = TWO_LETTERS.test(segments.stateCode);
  const stateEntry = stateFormatValid
    ? lookupStateCode(segments.stateCode)
    : undefined;

  const typeFormatValid = THREE_LETTERS.test(segments.companyTypeCode);
  const typeEntry = typeFormatValid
    ? lookupCompanyType(segments.companyTypeCode)
    : undefined;

  return {
    listingCode: isListed ? "L" : isUnlisted ? "U" : null,
    listingStatus: isListed ? "Listed" : isUnlisted ? "Unlisted" : null,
    industryCode: FIVE_DIGITS.test(segments.industryCode)
      ? segments.industryCode
      : null,
    stateCode: stateFormatValid ? segments.stateCode : null,
    stateName: stateEntry ? stateEntry.name : null,
    stateCodeStatus: !stateFormatValid
      ? "invalid_format"
      : stateEntry
        ? stateEntry.status
        : "unknown",
    incorporationYear: FOUR_DIGITS.test(segments.incorporationYear)
      ? segments.incorporationYear
      : null,
    companyTypeCode: typeFormatValid ? segments.companyTypeCode : null,
    companyTypeName: typeEntry ? typeEntry.name : null,
    companyTypeStatus: !typeFormatValid
      ? "invalid_format"
      : typeEntry
        ? typeEntry.status
        : "unknown",
    rocRegistrationNumber: SIX_DIGITS.test(segments.rocRegistrationNumber)
      ? segments.rocRegistrationNumber
      : null,
  };
}
