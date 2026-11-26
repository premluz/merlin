// Broker numbers arrive formatted for people: "$1,234.56", "1.234,56 EUR",
// "(12.50)", "+$0.16". A number this module can't read unambiguously is
// reported as unreadable, never coerced.

export type DecimalSeparator = "." | ",";

export type NumberCell =
  | { kind: "empty" }
  | { kind: "number"; value: number }
  | { kind: "invalid"; raw: string };

// Brokers print these where a value does not apply (Schwab: "--" for cash).
const PLACEHOLDERS: ReadonlySet<string> = new Set(["", "-", "--", "n/a", "na"]);
const CURRENCY_SYMBOLS = /[$€£¥]/g;
const CURRENCY_CODE_AFFIX = /^[A-Z]{3}\s*|\s*[A-Z]{3}$/g;
// Regular, no-break and narrow no-break spaces, plus the Swiss apostrophe.
const GROUPING_NOISE = /[\s  ']/g;
const PARENTHESISED = /^\((.*)\)$/;
const DIGITS_ONLY = /^\d+$/;
const PLAIN_NUMBER = /^-?\d+(?:\.\d+)?$/;
// "1,234" or "1.234": one separator followed by exactly three digits is
// either a thousands group or a three-decimal value; the file decides.
const AMBIGUOUS_GROUP = /^-?\d{1,3}[.,]\d{3}$/;
const DECIMAL_COMMA_EVIDENCE = /^-?[\d.]*\d,\d{1,2}$|^-?\d{1,3}(?:\.\d{3})+,\d+$/;
const DECIMAL_POINT_EVIDENCE = /^-?[\d,]*\d\.\d{1,2}$|^-?\d{1,3}(?:,\d{3})+\.\d+$/;

function stripDecorations(raw: string): { body: string; negative: boolean } {
  let body = raw.trim().replace(CURRENCY_SYMBOLS, "").replace(CURRENCY_CODE_AFFIX, "").trim();
  let negative = false;
  const parenthesised = PARENTHESISED.exec(body);
  if (parenthesised?.[1] !== undefined) {
    body = parenthesised[1].trim();
    negative = true;
  }
  if (body.startsWith("+")) body = body.slice(1);
  if (body.startsWith("-")) {
    body = body.slice(1);
    negative = !negative;
  }
  return { body: body.replace(GROUPING_NOISE, ""), negative };
}

function normaliseSeparators(body: string, decimal: DecimalSeparator): string {
  const grouping = decimal === "." ? "," : ".";
  const hasPoint = body.includes(".");
  const hasComma = body.includes(",");
  if (hasPoint && hasComma) {
    const lastIsComma = body.lastIndexOf(",") > body.lastIndexOf(".");
    const [groupChar, decimalChar] = lastIsComma ? [".", ","] : [",", "."];
    return body.split(groupChar).join("").replace(decimalChar, ".");
  }
  const separator = hasComma ? "," : hasPoint ? "." : undefined;
  if (separator === undefined) return body;
  const parts = body.split(separator);
  if (parts.length > 2) return parts.join("");
  if (AMBIGUOUS_GROUP.test(body) && separator === grouping) return parts.join("");
  return parts.join(".");
}

export function parseNumberCell(raw: string, decimal: DecimalSeparator): NumberCell {
  if (PLACEHOLDERS.has(raw.trim().toLowerCase())) return { kind: "empty" };
  const { body, negative } = stripDecorations(raw);
  const normalised = normaliseSeparators(body, decimal);
  if (!PLAIN_NUMBER.test(normalised) || normalised.startsWith("-")) return { kind: "invalid", raw };
  const value = Number(normalised);
  if (!Number.isFinite(value)) return { kind: "invalid", raw };
  return { kind: "number", value: negative ? -value : value };
}

/** Decides a file's decimal separator from the cells that can only be read one way. */
export function detectDecimalSeparator(cells: readonly string[]): DecimalSeparator {
  let commaVotes = 0;
  let pointVotes = 0;
  for (const cell of cells) {
    const { body } = stripDecorations(cell);
    if (DIGITS_ONLY.test(body)) continue;
    if (DECIMAL_COMMA_EVIDENCE.test(body)) commaVotes += 1;
    else if (DECIMAL_POINT_EVIDENCE.test(body)) pointVotes += 1;
  }
  return commaVotes > pointVotes ? "," : ".";
}
