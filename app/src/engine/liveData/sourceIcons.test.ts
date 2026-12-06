import { describe, expect, it } from "vitest";
import type { AssetSynthesis } from "../../contracts/synthesis";
import { withRemoteSynthesisIcons } from "./sourceIcons";

const view = (ref: string, iconUrl?: string) => ({ text: "t", sources: [iconUrl === undefined ? { name: "n", ref } : { name: "n", ref, iconUrl }] });

function synthesis(ref: string, iconUrl?: string): AssetSynthesis {
  return {
    aiRationale: { summary: "s", asOf: "2026-12-05", sources: view(ref, iconUrl).sources },
    keyIssues: [{ topic: "x", bullishView: view(ref, iconUrl), bearishView: view(ref, iconUrl) }],
    provider: "openai",
    model: "gpt-5-nano",
  };
}

function firstIcon(ref: string, iconUrl?: string): string | undefined {
  const out = withRemoteSynthesisIcons({ status: "ready", data: synthesis(ref, iconUrl), stale: false, asOf: "2026-12-05" });
  if (out?.status !== "ready") throw new Error("expected ready");
  return out.data.aiRationale.sources[0]?.iconUrl;
}

describe("withRemoteSynthesisIcons", () => {
  it("derives a publisher icon from the link's host, through the gateway", () => {
    expect(firstIcon("https://www.cnbc.com/2026/12/05/story")).toMatch(/\/favicon\?domain=cnbc\.com$/);
  });

  it("gives a relayed link its publisher's icon by name, or none rather than the relay's", () => {
    expect(firstIcon("https://news.google.com/rss/articles/abc")).toBeUndefined();
    const out = withRemoteSynthesisIcons({ status: "ready", data: { ...synthesis("x:y"), aiRationale: { summary: "s", asOf: "a", sources: [{ name: "Reuters", ref: "https://news.google.com/rss/articles/abc" }] } }, stale: false, asOf: "a" });
    if (out?.status !== "ready") throw new Error("expected ready");
    expect(out.data.aiRationale.sources[0]?.iconUrl).toMatch(/domain=reuters\.com$/);
  });

  it("drops an icon URL the wire carried, so a model cannot choose page images", () => {
    expect(firstIcon("coingecko:bitcoin", "https://evil.test/x.png")).toBeUndefined();
  });

  it("preserves article title alongside derived publisher icon", () => {
    const out = withRemoteSynthesisIcons({
      status: "ready",
      data: {
        ...synthesis("x:y"),
        aiRationale: {
          summary: "s",
          asOf: "a",
          sources: [{ name: "Reuters", title: "Stocks slip on rate worries", ref: "https://www.reuters.com/markets/a" }],
        },
      },
      stale: false,
      asOf: "a",
    });
    if (out?.status !== "ready") throw new Error("expected ready");
    expect(out.data.aiRationale.sources[0]?.title).toBe("Stocks slip on rate worries");
    expect(out.data.aiRationale.sources[0]?.iconUrl).toMatch(/domain=reuters\.com$/);
  });

  it("covers key-issue sources too", () => {
    const out = withRemoteSynthesisIcons({ status: "ready", data: synthesis("https://cnbc.com/a"), stale: false, asOf: "2026-12-05" });
    if (out?.status !== "ready") throw new Error("expected ready");
    expect(out.data.keyIssues[0]?.bearishView.sources[0]?.iconUrl).toMatch(/domain=cnbc\.com$/);
  });
});
