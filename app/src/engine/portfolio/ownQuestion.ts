import type { ImportedPosition } from '../holdingsImport/types';

// Is this question about what the user holds? Asked before a question goes to
// a model, because the question's own words would then leave the browser.
// It errs towards yes: a wrongly withheld question costs an answer, a wrongly
// sent one cannot be taken back.
const FIRST_PERSON = /\b(i|i'm|i've|i'd|my|mine|me|we|our|ours)\b/i;
const OWNERSHIP = /\b(portfolio|holdings?|positions?|accounts?|stakes?|investments?|allocation|exposure)\b/i;
const WORD = /[A-Za-z0-9.]+/g;
// A short ticker ("A", "IT", "ON") is also an everyday word, so it counts only when written as a ticker.
const SHORT_SYMBOL = 2;

function namesHolding(query: string, positions: readonly ImportedPosition[]): boolean {
  const words = query.match(WORD) ?? [];
  const lowered = query.toLowerCase();
  return positions.some((position) => {
    const symbol = position.symbol.toUpperCase();
    const isShort = symbol.length <= SHORT_SYMBOL;
    if (words.some((word) => (isShort ? word === symbol : word.toUpperCase() === symbol))) return true;
    const name = position.name?.toLowerCase();
    return name !== undefined && name !== '' && lowered.includes(name);
  });
}

/** True when the question speaks in the first person about the portfolio or about something in it. */
export function isAboutOwnHoldings(query: string, positions: readonly ImportedPosition[]): boolean {
  if (positions.length === 0 || !FIRST_PERSON.test(query)) return false;
  return OWNERSHIP.test(query) || namesHolding(query, positions);
}
