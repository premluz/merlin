import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ImportedPosition } from "../holdingsImport/types";
import { useImportedHoldingsStore } from "./importedHoldingsStore";

const POSITIONS: ImportedPosition[] = [{ symbol: "AAPL", quantity: 3 }];
const NOW = new Date("2026-11-20T10:00:00Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  useImportedHoldingsStore.setState({ accounts: [], addedCount: 0 });
});
afterEach(() => vi.useRealTimers());

describe("importedHoldingsStore", () => {
  it("adds an account with a deterministic id and timestamp", () => {
    useImportedHoldingsStore.getState().addAccount({ label: "IBKR", format: "csv", positions: POSITIONS });
    const [account] = useImportedHoldingsStore.getState().accounts;
    expect(account).toEqual({ id: `csv-${NOW.getTime()}-0`, label: "IBKR", format: "csv", importedAt: NOW.getTime(), positions: POSITIONS });
  });

  it("gives same-millisecond imports distinct ids", () => {
    const { addAccount } = useImportedHoldingsStore.getState();
    addAccount({ label: "A", format: "csv", positions: POSITIONS });
    addAccount({ label: "B", format: "csv", positions: POSITIONS });
    const ids = useImportedHoldingsStore.getState().accounts.map((account) => account.id);
    expect(new Set(ids).size).toBe(2);
  });

  it("removes only the named account", () => {
    const { addAccount } = useImportedHoldingsStore.getState();
    addAccount({ label: "A", format: "csv", positions: POSITIONS });
    addAccount({ label: "B", format: "ibkr-flex-xml", positions: POSITIONS });
    const [first, second] = useImportedHoldingsStore.getState().accounts;
    if (first === undefined || second === undefined) throw new Error("expected two accounts");
    useImportedHoldingsStore.getState().removeAccount(first.id);
    expect(useImportedHoldingsStore.getState().accounts).toEqual([second]);
  });

  it("ignores removal of an unknown id", () => {
    useImportedHoldingsStore.getState().addAccount({ label: "A", format: "csv", positions: POSITIONS });
    useImportedHoldingsStore.getState().removeAccount("nope");
    expect(useImportedHoldingsStore.getState().accounts).toHaveLength(1);
  });
});
