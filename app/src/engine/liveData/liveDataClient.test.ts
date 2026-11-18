import { describe, expect, it } from "vitest";
import { fetchMarketNews, hasNewsSource, liveAssetsPath, liveNewsPath } from "./liveDataClient";

describe("live data paths", () => {
  it("builds the per-class asset list path", () => {
    expect(liveAssetsPath("equity", 20)).toBe("/assets?class=equity&limit=20");
    expect(liveAssetsPath("crypto", 50)).toBe("/assets?class=crypto&limit=50");
  });

  it("maps asset class to the news query value and encodes the symbol", () => {
    expect(liveNewsPath("AAPL", "equity-token")).toBe("/news/AAPL?class=equity");
    expect(liveNewsPath("BTC", "crypto-native")).toBe("/news/BTC?class=crypto");
    expect(liveNewsPath("BRK.B/x", "equity-token")).toBe("/news/BRK.B%2Fx?class=equity");
  });

  it("has no news path for tokenized RWAs", () => {
    expect(liveNewsPath("USDY", "tokenized-rwa")).toBeNull();
    expect(hasNewsSource("tokenized-rwa")).toBe(false);
    expect(hasNewsSource("equity-token")).toBe(true);
  });
});

describe("fetchMarketNews", () => {
  it("is exported as a gateway fetcher taking only an abort signal", () => {
    expect(fetchMarketNews.length).toBe(1);
  });
});
