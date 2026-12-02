import { describe, expect, it } from "vitest";
import { resolveTradableAsset } from "./tradableAsset";

describe("resolveTradableAsset template fallback", () => {
  it("keeps the golden fixtures as authored", () => {
    expect(resolveTradableAsset("zenith-protocol")?.name).toBe("Zenith Protocol");
    expect(resolveTradableAsset("south-bow-corp")?.symbol).toBe("SOBO");
  });

  it("retargets the crypto template onto a crypto entity", () => {
    const asset = resolveTradableAsset("brightlane-dao");
    expect(asset?.id).toBe("brightlane-dao");
    expect(asset?.assetClass).toBe("crypto-native");
    expect(asset?.name).toBe("Brightlane DAO");
    const text = JSON.stringify(asset);
    expect(text).not.toContain("Zenith Protocol");
    expect(text).not.toContain("ZNTH");
    expect(asset?.related.some((peer) => peer.id === "brightlane-dao")).toBe(false);
  });

  it("retargets the equity template onto a non-crypto entity", () => {
    const asset = resolveTradableAsset("nordbond-2029");
    expect(asset?.assetClass).toBe("equity-token");
    expect(asset?.name).toBe("NordBond 2029");
    expect(JSON.stringify(asset)).not.toContain("South Bow Corp");
  });

  it("returns undefined for an id the universe does not know", () => {
    expect(resolveTradableAsset("no-such-entity")).toBeUndefined();
  });
});
