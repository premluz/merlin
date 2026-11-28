import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SceneNode } from "../../contracts/scene";
import { registry } from "../../registry/registry";
import { resolveBindings } from "../../renderer/bindings";
import { createActiveResolver } from "../resolver/activeResolver";
import { useDataModeStore } from "../stores/dataModeStore";
import { useImportedHoldingsStore } from "../stores/importedHoldingsStore";
import { loadSamplePortfolio, readSamplePrices } from "./samplePortfolio";

const prices = readSamplePrices();
const envelope = (data: unknown) => ({ data, asOf: "2026-11-20T21:00:00.000Z", source: "test", stale: false });
const flatten = (node: SceneNode): SceneNode[] => [node, ...(node.children ?? []).flatMap(flatten)];

function stubGateway(status = 200) {
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    if (status !== 200) return new Response(JSON.stringify({ error: { code: "upstream-unavailable", message: "down" } }), { status });
    if (url.endsWith("/earnings-calendar")) return new Response(JSON.stringify(envelope(prices.market.earnings)));
    if (url.endsWith("/fx")) return new Response(JSON.stringify(envelope({ date: "2026-11-20", usdPer: { USD: 1, EUR: 1.09 } })));
    if (url.includes("/fundamentals")) return new Response(JSON.stringify(envelope([{ id: "us-msft", sector: "Technology" }])));
    const assetClass = url.includes("class=equity") ? "equity-token" : "crypto-native";
    return new Response(JSON.stringify(envelope(prices.assets.filter((asset) => asset.assetClass === assetClass))));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("a portfolio question in live mode", () => {
  beforeEach(() => {
    useDataModeStore.setState({ dataMode: "live" });
    useImportedHoldingsStore.setState({ accounts: [], addedCount: 0 });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("is answered from the imported holdings with a scene that renders", async () => {
    const fetchMock = stubGateway();
    loadSamplePortfolio();
    const resolved = await createActiveResolver().resolve("review my portfolio");
    expect(resolved?.scene.id).toBe("own-portfolio-review");
    expect(resolved?.mount).toBe("artifact");
    const nodes = flatten(resolved?.scene.layout ?? { id: "none", type: "none" });
    expect(nodes[1]?.type).toBe("scene-summary");
    expect(nodes.map((node) => node.reveal)).toEqual(nodes.map((_, index) => index));
    const invalid = nodes.filter((node) => {
      const entry = registry[node.type];
      if (entry === undefined || resolved === null || resolved === undefined) return true;
      const { props, missingKeys } = resolveBindings(node.bind, resolved.scene.data);
      return missingKeys.length > 0 || !entry.propSchema.safeParse({ ...node.props, ...props }).success;
    });
    expect(invalid.map((node) => node.id)).toEqual([]);
    expect(String(nodes[1]?.props?.recommendation)).toContain("BTC is the largest position at 22.7%");
    // Privacy: five public lists, and no request that names a holding or the question.
    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls).toHaveLength(5);
    expect(urls.every((url) => /\/(assets|fundamentals)\?class=(equity|crypto)(&limit=\d+)?$|\/(fx|earnings-calendar)$/.test(url))).toBe(true);
  });

  it("falls through to the usual answer when prices are unavailable", async () => {
    stubGateway(503);
    loadSamplePortfolio();
    const resolved = await createActiveResolver().resolve("review my portfolio");
    expect(resolved?.scene.id).toBe("portfolio-review");
  });

  it("is not used when nothing is imported, or for another question", async () => {
    const fetchMock = stubGateway(503);
    expect((await createActiveResolver().resolve("portfolio review"))?.scene.id).toBe("portfolio-review");
    expect(fetchMock.mock.calls.map(([input]) => String(input)).some((url) => url.includes("/assets"))).toBe(false);
  });
});
