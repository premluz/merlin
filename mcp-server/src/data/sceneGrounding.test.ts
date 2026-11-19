import { describe, expect, it } from "vitest";
import { isNamedIn, trueGaps, ungroundedIds, type NamedAsset } from "./sceneGrounding.ts";

const asset = (id: string, symbol: string, name: string): NamedAsset => ({ id, symbol, name });
const NVDA = asset("us-nvda", "NVDA", "NVIDIA Corporation");
const AMZN = asset("us-amzn", "AMZN", "Amazon.com Inc");
const GOOGL = asset("us-googl", "GOOGL", "Alphabet Inc.");
const VISA = asset("us-v", "V", "Visa Inc.");
const HD = asset("us-hd", "HD", "The Home Depot, Inc.");
const BTC = asset("bitcoin", "btc", "Bitcoin");

describe("isNamedIn", () => {
  it("matches tickers, everyday names, aliases and multi-word names", () => {
    expect(isNamedIn("compare nvda with peers", NVDA)).toBe(true);
    expect(isNamedIn("google vs facebook", GOOGL)).toBe(true);
    expect(isNamedIn("what do analysts say about visa", VISA)).toBe(true);
    expect(isNamedIn("home depot vs walmart", HD)).toBe(true);
    expect(isNamedIn("btc and eth", BTC)).toBe(true);
  });

  it("does not let a near-miss ticker or a one-letter ticker match by accident", () => {
    expect(isNamedIn("compare nvidia and amd", AMZN)).toBe(false);
    expect(isNamedIn("nvidia vs amd", VISA)).toBe(false);
  });
});

describe("ungroundedIds", () => {
  it("drops a substituted asset when the question names others (AMD -> Amazon, seen live)", () => {
    expect(ungroundedIds("compare nvidia and amd stock", [NVDA, AMZN])).toEqual(new Set(["us-amzn"]));
  });

  it("keeps the model's picks when the question names no asset", () => {
    expect(ungroundedIds("biggest tech stocks right now", [NVDA, AMZN, GOOGL])).toEqual(new Set());
  });
});

describe("trueGaps", () => {
  it("keeps only gaps the user named that are not on screen", () => {
    expect(trueGaps("compare nvidia and amd", ["AMD", "cardano"], [NVDA])).toEqual(["AMD"]);
    expect(trueGaps("btc and eth price trend", ["bitcoin", "dogecoin"], [BTC])).toEqual([]);
  });
});
