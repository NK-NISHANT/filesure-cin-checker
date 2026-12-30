import { CIN_LENGTH, type CINSegments } from "../types/identifier.ts";

export function parseCINSegments(normalizedInput: string): CINSegments | null {
  if (normalizedInput.length !== CIN_LENGTH) {
    return null;
  }

  return {
    listingMarker: normalizedInput.slice(0, 1),
    industryCode: normalizedInput.slice(1, 6),
    stateCode: normalizedInput.slice(6, 8),
    incorporationYear: normalizedInput.slice(8, 12),
    companyTypeCode: normalizedInput.slice(12, 15),
    rocRegistrationNumber: normalizedInput.slice(15, 21),
  };
}
