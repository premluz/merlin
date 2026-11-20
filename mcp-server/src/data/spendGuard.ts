import type { SynthesisProvider } from "../../../app/src/contracts/synthesis.ts";
import { GatewayError } from "./errors.ts";
import { costUsd, priceOf } from "./hosting.ts";
import type { LlmClients, LlmUsage } from "./llmProviders.ts";

// Phase 29: the hosted gateway's daily spend cap. Cost is metered from each
// reply's own token usage; the day rolls over at 00:00 UTC. The count lives in
// memory, so a machine restart resets it (the provider-side budget is the backstop).

export const BUDGET_SOURCE = "budget";
const DAY_KEY_LENGTH = "YYYY-MM-DD".length;
const MS_PER_SEC = 1000;

export type SpendGuard = {
  assertBudget(): void;
  charge(usage: LlmUsage): void;
  spentTodayUsd(): number;
};

function dayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, DAY_KEY_LENGTH);
}

function secondsUntilUtcMidnight(ms: number): number {
  const next = new Date(ms);
  next.setUTCHours(24, 0, 0, 0);
  return Math.max(1, Math.ceil((next.getTime() - ms) / MS_PER_SEC));
}

export function createSpendGuard(budgetUsd: number, now: () => number = Date.now): SpendGuard {
  let day = dayKey(now());
  let spent = 0;
  const roll = () => {
    const today = dayKey(now());
    if (today !== day) {
      day = today;
      spent = 0;
    }
  };
  return {
    assertBudget() {
      roll();
      if (spent < budgetUsd) return;
      throw new GatewayError("rate-limited", `Today's AI budget for this demo is used up; it resets at 00:00 UTC`, BUDGET_SOURCE, secondsUntilUtcMidnight(now()));
    },
    charge({ provider, model, inputTokens, outputTokens }) {
      roll();
      const price = priceOf(provider, model);
      if (price === undefined) throw new Error(`spend guard: ${provider}/${model} has no price, so the call cannot be metered`);
      spent += costUsd(price, inputTokens, outputTokens);
    },
    spentTodayUsd() {
      roll();
      return spent;
    },
  };
}

// Every call checks the budget first; the usage it reports is charged by the provider client.
export function withSpendGuard(clients: LlmClients, guard: SpendGuard): LlmClients {
  const guarded = (provider: SynthesisProvider) => async (req: Parameters<LlmClients[SynthesisProvider]>[0]) => {
    guard.assertBudget();
    return clients[provider](req);
  };
  return { openai: guarded("openai"), ollama: guarded("ollama"), anthropic: guarded("anthropic") };
}
