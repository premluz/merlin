import { ImportedPositionSchema, type ImportedPosition, type SkippedRow } from "./types";

/** A position read from one source row, before same-symbol rows are merged. */
export interface PositionDraft {
  line: number;
  position: ImportedPosition;
}

export type RowOutcome = { kind: "position"; draft: PositionDraft } | { kind: "skipped"; row: SkippedRow };

// Fractional lots summed in floating point (0.1 + 0.2 - 0.3) leave a residue
// around 1e-17 of the lot size; anything this close to zero has netted out.
const NET_ZERO_TOLERANCE = 1e-9;

const keyOf = ({ symbol, currency }: ImportedPosition): string => `${symbol}\u0000${currency ?? ""}`;

// The weighted average is only meaningful when every part has a cost and all
// parts point the same way; a long lot netted against a short one has none.
function mergedCostBasis(parts: readonly ImportedPosition[], quantity: number): number | undefined {
  const sameSign = parts.every((part) => Math.sign(part.quantity) === Math.sign(quantity));
  if (!sameSign) return undefined;
  let weighted = 0;
  for (const part of parts) {
    if (part.costBasis === undefined) return undefined;
    weighted += part.costBasis * part.quantity;
  }
  return weighted / quantity;
}

function mergeGroup(group: readonly PositionDraft[]): RowOutcome {
  const [first, ...rest] = group;
  if (first === undefined) throw new Error("mergeGroup called with an empty group");
  if (rest.length === 0) return { kind: "position", draft: first };
  const parts = group.map((draft) => draft.position);
  const quantity = parts.reduce((sum, part) => sum + part.quantity, 0);
  const lines = group.map((draft) => draft.line).join(", ");
  const largestPart = Math.max(...parts.map((part) => Math.abs(part.quantity)));
  if (Math.abs(quantity) <= NET_ZERO_TOLERANCE * largestPart) {
    return { kind: "skipped", row: { line: first.line, reason: `${first.position.symbol} rows (lines ${lines}) net to zero quantity` } };
  }
  const { costBasis: _dropped, ...base } = first.position;
  const costBasis = mergedCostBasis(parts, quantity);
  const position: ImportedPosition = { ...base, quantity, ...(costBasis !== undefined ? { costBasis } : {}) };
  return { kind: "position", draft: { line: first.line, position } };
}

function validate(draft: PositionDraft): RowOutcome {
  const parsed = ImportedPositionSchema.safeParse(draft.position);
  if (parsed.success) return { kind: "position", draft: { line: draft.line, position: parsed.data } };
  const issues = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
  return { kind: "skipped", row: { line: draft.line, reason: `${draft.position.symbol} failed validation (${issues})` } };
}

/** Merges same symbol + currency rows, then checks every result against the contract. */
export function mergePositions(drafts: readonly PositionDraft[]): { positions: ImportedPosition[]; skipped: SkippedRow[] } {
  const groups = new Map<string, PositionDraft[]>();
  for (const draft of drafts) {
    const key = keyOf(draft.position);
    groups.set(key, [...(groups.get(key) ?? []), draft]);
  }
  const positions: ImportedPosition[] = [];
  const skipped: SkippedRow[] = [];
  for (const group of groups.values()) {
    const merged = mergeGroup(group);
    const outcome = merged.kind === "position" ? validate(merged.draft) : merged;
    if (outcome.kind === "position") positions.push(outcome.draft.position);
    else skipped.push(outcome.row);
  }
  return { positions, skipped };
}
