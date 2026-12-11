import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SceneNode } from "../../contracts/scene";
import { registry } from "../../registry/registry";
import { resolveBindings } from "../../renderer/bindings";
import { createActiveResolver } from "../resolver/activeResolver";
import { useDataModeStore } from "../stores/dataModeStore";
import { useImportedHoldingsStore } from "../stores/importedHoldingsStore";
import { useSynthesisSettingsStore } from "../stores/synthesisSettingsStore";
import { loadSamplePortfolio, readSamplePrices } from "./samplePortfolio";
import { invalidSceneNodes } from "./invalidSceneNodes";
import { HydratedSceneSchema } from "../../contracts/scene";

const prices = readSamplePrices();
const envelope = (data: unknown) => ({ data, asOf: "2026-11-20T21:00:00.000Z", source: "test", stale: false });
const flatten = (node: SceneNode): SceneNode[] => [node, ...(node.children ?? []).flatMap(flatten)];

// What the gateway returns for a generated answer: the trail's sources name what was loaded.
const generated = (id: string, refs: { name: string; ref: string }[]) => ({
  id,
  title: "Generated",
  intents: [],
  thinking: [
    { id: "retrieve", kind: "retrieve", label: "Loaded live data", durationMs: 1, sources: refs },
    { id: "verify", kind: "verify", label: "Checked every panel", durationMs: 1 },
  ],
  data: {},
  layout: { id: "root", type: "scene-grid", props: { columns: 1 }, children: [{ id: "intro", type: "text-block", props: { text: "An answer." }, reveal: 0 }] },
});
const ASSET_SCENE = generated("generated-asset", [{ name: "Bitcoin", ref: "/data/asset/bitcoin" }, { name: "Not held", ref: "/data/asset/us-zzzz" }]);
const MARKET_SCENE = generated("generated-market", [{ name: "Market data", ref: "/data/assets" }]);

function stubGateway(status = 200) {
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    if (status !== 200) return new Response(JSON.stringify({ error: { code: "upstream-unavailable", message: "down" } }), { status });
    if (url.includes("/scene?")) return new Response(JSON.stringify(envelope(url.includes("market") ? MARKET_SCENE : ASSET_SCENE)));
    if (url.endsWith("/earnings-calendar")) return new Response(JSON.stringify(envelope(prices.market.earnings)));
    if (url.endsWith("/fx")) return new Response(JSON.stringify(envelope({ date: "2026-11-20", usdPer: { USD: 1, EUR: 1.09 } })));
    if (url.includes("/fundamentals")) return new Response(JSON.stringify(envelope([{ id: "us-msft", sector: "Technology" }])));
    const assetClass = url.includes("class=equity") ? "equity-token" : "crypto-native";
    return new Response(JSON.stringify(envelope(prices.assets.filter((asset) => asset.assetClass === assetClass))));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const MARKET_SCENE_FALLBACK = HydratedSceneSchema.parse(MARKET_SCENE);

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

  it("answers a what-if about a holding here, without sending the question anywhere", async () => {
    const fetchMock = stubGateway();
    loadSamplePortfolio();
    for (const query of ["What if I sell half my BTC?", "What would a 20% tech drop cost me?", "What gets me back under my limits?"]) {
      const resolved = await createActiveResolver().resolve(query);
      expect(resolved?.scene.id, query).toBe("own-portfolio-what-if");
      const nodes = flatten(resolved?.scene.layout ?? { id: "none", type: "none" });
      expect(nodes[1]?.type).toBe("scene-summary");
      expect(nodes.map((node) => node.reveal)).toEqual(nodes.map((_, index) => index));
    }
    const sale = await createActiveResolver().resolve("what if I sell half my BTC");
    expect(String(flatten(sale?.scene.layout ?? { id: "none", type: "none" })[1]?.props?.recommendation)).toContain("Selling 50% of your BTC at today’s price raises $10,230.85. BTC goes from 24.4% to 13.9% of your positions.");
    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls.every((url) => /\/(assets|fundamentals)\?class=(equity|crypto)(&limit=\d+)?$|\/(fx|earnings-calendar)$/.test(url))).toBe(true);
  });

  it("keeps a question about a holding away from the model unless Settings allows it", async () => {
    const fetchMock = stubGateway();
    loadSamplePortfolio();
    useSynthesisSettingsStore.setState({ sendOwnQuestions: false });
    const withheld = await createActiveResolver().resolve("Should I sell my BTC?");
    expect(withheld?.scene.id).toBe("own-portfolio-review");
    expect(withheld?.scene.thinking[0]?.label).toBe("Not sent to a model: this question is about your holdings");
    expect(fetchMock.mock.calls.map(([input]) => String(input)).some((url) => url.includes("/scene"))).toBe(false);

    useSynthesisSettingsStore.setState({ sendOwnQuestions: true });
    await createActiveResolver().resolve("Should I sell my BTC?");
    const sent = fetchMock.mock.calls.map(([input]) => String(input)).filter((url) => url.includes("/scene"));
    expect(sent).toHaveLength(1);
    expect(decodeURIComponent(sent[0] ?? "")).toContain("Should I sell my BTC?");
    useSynthesisSettingsStore.setState({ sendOwnQuestions: false });
  });

  it("still sends a public question that names a holding", async () => {
    const fetchMock = stubGateway();
    loadSamplePortfolio();
    await createActiveResolver().resolve("compare MSFT and AAPL");
    expect(fetchMock.mock.calls.map(([input]) => String(input)).some((url) => url.includes("/scene"))).toBe(true);
  });

  it("reads a generated answer against the holdings, in the browser", async () => {
    const fetchMock = stubGateway();
    loadSamplePortfolio();
    const asset = await createActiveResolver().resolve("compare BTC and ZZZZ");
    const nodes = flatten(asset?.scene.layout ?? { id: "none", type: "none" });
    const panel = nodes.find((node) => node.id === "own-context-panel");
    expect(panel?.props?.title).toBe("What you hold of these");
    const table = asset?.scene.data["own-context"];
    expect(table?.kind === "table" ? table.rows.map((row) => row.asset) : []).toEqual([{ entityId: "bitcoin", label: "BTC · Bitcoin" }]);
    expect(nodes.map((node) => node.reveal)).toEqual(nodes.map((_, index) => index));
    expect(asset?.scene.thinking.map((step) => step.id)).toEqual(["retrieve", "own-context", "verify"]);
    expect(invalidSceneNodes(asset?.scene ?? MARKET_SCENE_FALLBACK)).toEqual([]);

    const market = await createActiveResolver().resolve("how is the market today");
    const marketNodes = flatten(market?.scene.layout ?? { id: "none", type: "none" });
    expect(marketNodes.find((node) => node.id === "own-context-panel")?.props?.title).toBe("Your portfolio today");
    expect(marketNodes.filter((node) => node.type === "metric").map((node) => node.props?.label)).toEqual(["Your positions", "Day change", "Biggest drag", "Biggest lift"]);
    expect(invalidSceneNodes(market?.scene ?? MARKET_SCENE_FALLBACK)).toEqual([]);

    // Privacy: the only request that carries words is the question itself; the rest are public lists.
    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls.filter((url) => !url.includes("/scene?")).every((url) => /\/(assets|fundamentals)\?class=(equity|crypto)(&limit=\d+)?$|\/(fx|earnings-calendar)$/.test(url))).toBe(true);
  });

  it("leaves a generated answer alone when nothing is imported", async () => {
    stubGateway();
    const resolved = await createActiveResolver().resolve("compare BTC and ZZZZ");
    expect(resolved?.scene.thinking.map((step) => step.id)).toEqual(["retrieve", "verify"]);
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
