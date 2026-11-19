import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TradableAssetSchema } from "../../../app/src/contracts/tradableAsset.ts";
import type { LlmRequest } from "./llmProviders.ts";
import { numbersGrounded, writeAnalysis } from "./sceneAnalysis.ts";
import type { LoadedEntity } from "./sceneCompiler.ts";

const asset = TradableAssetSchema.parse(JSON.parse(readFileSync(join(import.meta.dirname, "../../../app/universe/fixtures/equity-example.json"), "utf-8")));
const ENTITY: LoadedEntity = { asset, source: "fixture", news: [] };
const price = asset.priceHeader.lastPrice;

function llmReturning(output: unknown) {
  const calls: LlmRequest[] = [];
  return { calls, client: async (req: LlmRequest) => (calls.push(req), output) };
}

describe("numbersGrounded", () => {
  it("accepts numbers that match a fact at the sentence's own precision", () => {
    expect(numbersGrounded("up 2.35% to 1,204.5", [2.3456, 1204.5])).toBe(true);
    expect(numbersGrounded("about 2%", [2.3456])).toBe(true);
    expect(numbersGrounded("no numbers here", [])).toBe(true);
  });

  it("rejects a number that appears in no fact", () => {
    expect(numbersGrounded("up 7.5%", [2.3456])).toBe(false);
  });
});

describe("writeAnalysis", () => {
  it("keeps cited, grounded, neutral sentences and drops the rest", async () => {
    const llm = llmReturning({
      sentences: [
        { text: `${asset.name} last traded at ${price} [0].`, sources: [0] },
        { text: `${asset.name} rose 987.6% this year.`, sources: [0] },
        { text: "You should buy it now.", sources: [0] },
        { text: "It looks steady.", sources: [42] },
      ],
    });
    const result = await writeAnalysis(llm.client, "gpt-5-nano", "how is it doing", [ENTITY], null, "analysis");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.block.node.type).toBe("ai-rationale-rail");
    expect(result.block.node.props).toMatchObject({ summary: `${asset.name} last traded at ${price}.`, sources: [{ ref: `/data/asset/${asset.id}` }] });
    expect(llm.calls[0]?.user).toContain(`[0] ${asset.name} market data (fixture)`);
    expect(llm.calls[0]?.user).toContain(`last price ${price}`);
  });

  it("fails honestly when no sentence survives the checks", async () => {
    const llm = llmReturning({ sentences: [{ text: "It will rise next week.", sources: [0] }] });
    expect(await writeAnalysis(llm.client, "m", "q", [ENTITY], null, "analysis")).toEqual({ ok: false, reason: "no analysis sentence passed the citation and number checks" });
  });
});
