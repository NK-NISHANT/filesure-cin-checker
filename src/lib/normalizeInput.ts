import {
  MAX_BATCH_LINES,
  MAX_LINE_LENGTH,
  type NormalizedLine,
} from "../types/identifier.ts";

const LINE_SPLIT_PATTERN = /\r\n|\n|\r|\u2028|\u2029/;

const INVISIBLE_UNICODE_PATTERN =
  /[\u00AD\u00A0\u1680\u180E\u2000-\u200F\u202A-\u202E\u202F\u205F\u2060-\u2064\u3000\uFEFF]/g;

export function splitPhysicalLines(rawInput: string): string[] {
  return rawInput.split(LINE_SPLIT_PATTERN);
}

export function trimAsciiWhitespace(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end) {
    const ch = value.charCodeAt(start);
    if (ch === 0x20 || ch === 0x09) {
      start += 1;
    } else {
      break;
    }
  }
  while (end > start) {
    const ch = value.charCodeAt(end - 1);
    if (ch === 0x20 || ch === 0x09) {
      end -= 1;
    } else {
      break;
    }
  }
  return value.slice(start, end);
}

export function toAsciiUpperCase(value: string): string {
  let result = "";
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 0x61 && code <= 0x7a) {
      result += String.fromCharCode(code - 32);
    } else {
      result += value.charAt(i);
    }
  }
  return result;
}

export function detectInvisibleUnicode(value: string): string[] {
  const seen = new Set<string>();
  const matches = value.match(INVISIBLE_UNICODE_PATTERN);
  if (!matches) {
    return [];
  }
  for (const ch of matches) {
    const hex = ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0");
    seen.add(`U+${hex}`);
  }
  return Array.from(seen);
}

export function normalizeLine(
  originalInput: string,
  lineNumber: number,
): NormalizedLine {
  if (originalInput.length > MAX_LINE_LENGTH) {
    return {
      lineNumber,
      originalInput,
      normalizedInput: "",
      isBlank: false,
      tooLong: true,
      invisibleCharacters: [],
    };
  }

  const trimmed = trimAsciiWhitespace(originalInput);
  if (trimmed.length === 0) {
    return {
      lineNumber,
      originalInput,
      normalizedInput: "",
      isBlank: true,
      tooLong: false,
      invisibleCharacters: [],
    };
  }

  return {
    lineNumber,
    originalInput,
    normalizedInput: toAsciiUpperCase(trimmed),
    isBlank: false,
    tooLong: false,
    invisibleCharacters: detectInvisibleUnicode(originalInput),
  };
}

export function normalizeBatchInput(rawInput: string): {
  lines: NormalizedLine[];
  totalEntriesFound: number;
  exceedsLimit: boolean;
} {
  const rawLines = splitPhysicalLines(rawInput);
  const lines: NormalizedLine[] = [];
  let totalEntriesFound = 0;

  for (let index = 0; index < rawLines.length; index += 1) {
    const rawLine = rawLines[index] ?? "";
    if (totalEntriesFound >= MAX_BATCH_LINES) {
      if (rawLine.length > MAX_LINE_LENGTH || trimAsciiWhitespace(rawLine).length > 0) {
        totalEntriesFound += 1;
      }
      continue;
    }

    const normalized = normalizeLine(rawLine, index + 1);
    if (normalized.isBlank) {
      continue;
    }
    totalEntriesFound += 1;
    lines.push(normalized);
  }

  if (totalEntriesFound > MAX_BATCH_LINES) {
    return {
      lines: [],
      totalEntriesFound,
      exceedsLimit: true,
    };
  }

  return {
    lines,
    totalEntriesFound,
    exceedsLimit: false,
  };
}
