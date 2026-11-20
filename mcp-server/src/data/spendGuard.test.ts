import { describe, expect, it } from "vitest";
import { GatewayError } from "./errors.ts";
import { createOpenAiClient, type LlmClients, type LlmUsage } from "./llmProviders.ts";
import { createSpendGuard, withSpendGuard } from "./spendGuard.ts";
import { createVisitorLimit, visitorKey } from "./visitorLimit.ts";

const NANO = (inputTokens: number, outputTokens: number): LlmUsage => ({ provider: "openai", model: "gpt-5-nano", inputTokens, outputTokens });
const REQ = { model: "gpt-5-nano", system: "s", user: "u", schema: {} };

function clock(start: string) {
  let ms = Date.parse(start);
  return { now: () => ms, advance: (by: number) => void (ms += by) };
}

describe("spend guard", () => {
  it("blocks calls once the day's metered cost reaches the budget, until 00:00 UTC", () => {
    const time = clock("2026-11-20T23:00:00Z");
    const guard = createSpendGuard(1, time.now);
    guard.charge(NANO(10_000_000, 1_000_000)); // $0.50 + $0.40
    expect(() => guard.assertBudget()).not.toThrow();
    guard.charge(NANO(2_000_000, 0)); // $0.10 → $1.00
    const blocked = (() => {
      try {
        guard.assertBudget();
      } catch (err) {
        return err;
      }
    })();
    expect(blocked).toBeInstanceOf(GatewayError);
    expect(blocked).toMatchObject({ code: "rate-limited", retryAfterSec: 3600 });
    time.advance(3_600_000);
    expect(() => guard.assertBudget()).not.toThrow();
    expect(guard.spentTodayUsd()).toBe(0);
  });

  it("refuses to charge a model with no price", () => {
    const guard = createSpendGuard(1);
    expect(() => guard.charge({ ...NANO(1, 1), model: "gpt-5-pro" })).toThrow(/no price/);
  });

  it("checks the budget before the provider is called", async () => {
    const guard = createSpendGuard(0);
    let called = 0;
    const inner = async () => void (called += 1);
    const clients: LlmClients = withSpendGuard({ openai: inner, ollama: inner, anthropic: inner }, guard);
    await expect(clients.openai(REQ)).rejects.toMatchObject({ code: "rate-limited" });
    expect(called).toBe(0);
  });

  it("meters OpenAI usage, and fails loudly when a metered reply has none", async () => {
    const reply = (usage?: object) => async () =>
      new Response(JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: "{}" } }], ...(usage ? { usage } : {}) }));
    const seen: LlmUsage[] = [];
    await createOpenAiClient("k", reply({ prompt_tokens: 120, completion_tokens: 30 }), (u) => void seen.push(u))(REQ);
    expect(seen).toEqual([NANO(120, 30)]);
    await expect(createOpenAiClient("k", reply(), (u) => void seen.push(u))(REQ)).rejects.toMatchObject({ code: "invalid-upstream-shape" });
    await expect(createOpenAiClient("k", reply())(REQ)).resolves.toEqual({});
  });
});

describe("visitor limit", () => {
  it("allows max calls per window per visitor, then reports when to retry", () => {
    const time = clock("2026-11-20T10:00:00Z");
    const limit = createVisitorLimit(2, 60_000, time.now);
    limit("a");
    limit("a");
    expect(() => limit("a")).toThrow(/try again in 60s/);
    limit("b");
    time.advance(60_000);
    expect(() => limit("a")).not.toThrow();
  });

  it("prefers Fly's client address and refuses a request with none", () => {
    expect(visitorKey({ "fly-client-ip": "9.9.9.9" }, "10.0.0.1")).toBe("9.9.9.9");
    expect(visitorKey({}, "10.0.0.1")).toBe("10.0.0.1");
    expect(() => visitorKey(undefined, undefined)).toThrow(/cannot be rate limited/);
  });
});
