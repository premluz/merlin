import { describe, expect, it } from "vitest";
import type { LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { HydratedSceneSchema, type SceneNode } from "../../../app/src/contracts/scene.ts";
import type { LlmClients, LlmRequest } from "./llmProviders.ts";
import { createDataHandler } from "./routes.ts";
import { withVerdict } from "./sceneGeneration.ts";
import { layout, sceneHeader } from "./sceneAssembly.ts";
import { bitcoinDeps, call, fakeLlm } from "./testSupport.ts";

const NEWS: LiveNewsItem[] = [{ id: "n1", headline: "Bitcoin ETF inflows hit a record", url: "https://news.test/etf", publisher: "Wire", publishedAt: "2026-11-18T10:00:00.000Z" }];

const PLAN = {
  title: "Bitcoin today",
  intro: "Price, trend and headlines for Bitcoin.",
  answerable: true,
  notCovered: [],
  blocks: [
    { kind: "trend", entity: "bitcoin" },
    { kind: "news", entity: "bitcoin" },
    { kind: "earnings", entity: "bitcoin" },
  ],
  followUps: [{ label: "Bitcoin news", intent: "latest bitcoin headlines" }],
};

// Second model call: the analysis. One sentence survives; the invented number and the advice are dropped.
const ANALYSIS = {
  sentences: [
    { text: "Bitcoin's chart and headlines show the day's activity.", sources: [0] },
    { text: "Bitcoin rose 99999.123% today.", sources: [0] },
    { text: "You should buy bitcoin now.", sources: [0] },
  ],
};

const path = (q: string) => `/data/scene?q=${encodeURIComponent(q)}&provider=openai&model=gpt-5-nano`;
const handlerFor = (llm: LlmClients) => createDataHandler(bitcoinDeps(NEWS, llm));

// Hands out each output in turn, so a test can script a rejected first draft.
function scriptedLlm(outputs: unknown[]): { calls: LlmRequest[]; clients: LlmClients } {
  const calls: LlmRequest[] = [];
  const run = async (req: LlmRequest) => {
    calls.push(req);
    return outputs[calls.length - 1];
  };
  return { calls, clients: { openai: run, ollama: run, anthropic: run } };
}

// Panels in reading order: a row of two is flattened, the intro is skipped.
const panelsOf = (root: SceneNode): SceneNode[] => (root.children ?? []).flatMap((node) => (node.type === "panel" ? [node] : node.type === "scene-grid" ? (node.children ?? []) : []));
const placedAs = (type: string, title: string) => ({ title, source: "", compiled: { node: { id: title, type }, data: {} } });

describe("/data/scene", () => {
  it("leads with the analysis, pairs only like or compact panels, and gives the rest a full row", () => {
    const root = layout("intro", [
      placedAs("asset-card-grid", "movers"),
      placedAs("news-feed", "headlines"),
      placedAs("trend-chart", "trend a"),
      placedAs("trend-chart", "trend b"),
      placedAs("data-table", "stats"),
      placedAs("analyst-consensus", "consensus"),
      placedAs("valuation-comparison", "valuation"),
      placedAs("ai-rationale-rail", "analysis"),
    ]);
    const shape = (root.children ?? []).slice(1).map((node) => (node.type === "panel" ? node.props?.title : (node.children ?? []).map((panel) => panel.props?.title)));
    expect(shape).toEqual(["analysis", "movers", "headlines", ["trend a", "trend b"], ["stats", "consensus"], "valuation"]);
  });

  it("compiles a plan into a contract-valid scene whose panels are titled from live data, led by a cited analysis", async () => {
    const llm = scriptedLlm([PLAN, ANALYSIS]);
    const r = await call(handlerFor(llm.clients), path("how is bitcoin doing"));
    expect(r.status).toBe(200);
    const scene = HydratedSceneSchema.parse(r.json.data);
    const panels = panelsOf(scene.layout);
    expect(panels.map((p) => p.props?.title)).toEqual(["Bitcoin · AI analysis", "Bitcoin · Price", "Bitcoin · Recent headlines"]);
    expect(panels.map((p) => p.children?.[0]?.type)).toEqual(["ai-rationale-rail", "trend-chart", "news-feed"]);
    expect(panels[0]?.children?.[0]?.props).toMatchObject({ summary: "Bitcoin's chart and headlines show the day's activity." });
    expect(scene.layout.children?.[0]).toMatchObject({ type: "text-block", props: { text: PLAN.intro } });
    expect(Object.values(scene.data).map((d) => d.kind)).toEqual(["table"]);
    expect(scene.thinking.map((s) => s.kind)).toEqual(["plan", "retrieve", "correlate", "synthesize", "verify"]);
    expect(scene.thinking[0]?.label).toContain("openai gpt-5-nano");
    expect(scene.thinking[4]?.detail).toContain("no earnings history reported");
    expect(scene.followUps).toEqual(PLAN.followUps);
  });

  it("rewrites title and intro from what loaded when a planned asset is unavailable", async () => {
    const pair = { ...PLAN, title: "Bitcoin vs NVIDIA", intro: "A side-by-side view of Bitcoin and NVIDIA.", blocks: [{ kind: "trend", entity: "bitcoin" }, { kind: "trend", entity: "us-nvda" }] };
    const r = await call(handlerFor(scriptedLlm([pair, ANALYSIS]).clients), path("compare bitcoin and nvidia"));
    const scene = HydratedSceneSchema.parse(r.json.data);
    expect(scene.title).toBe("Bitcoin");
    expect(scene.layout.children?.[0]?.props?.text).toBe("Showing Bitcoin only. Live data is unavailable right now for NVDA.");
  });

  it("adds the side-by-side table after the analysis for a comparison, and the watch panel last", () => {
    const base = { ...PLAN, blocks: [{ kind: "analysis" as const, entity: "bitcoin" as const }, { kind: "trend" as const, entity: "bitcoin" as const }, { kind: "trend" as const, entity: "us-nvda" as const }] };
    expect(withVerdict(base).blocks.map((b) => b.kind)).toEqual(["analysis", "compare-table", "trend", "trend", "watch"]);
    const one = { ...base, blocks: base.blocks.slice(0, 2) };
    expect(withVerdict(one).blocks.map((b) => b.kind)).toEqual(["analysis", "trend", "watch"]);
    const market = { ...base, blocks: [{ kind: "market-movers" as const, entity: "market" as const }] };
    expect(withVerdict(market).blocks.map((b) => b.kind)).toEqual(["market-movers"]);
    expect(withVerdict(withVerdict(base)).blocks).toHaveLength(5);
    const lastAnalysis = { ...base, blocks: [base.blocks[1], base.blocks[2], base.blocks[0]].flatMap((b) => (b === undefined ? [] : [b])) };
    expect(withVerdict(lastAnalysis).blocks.map((b) => b.kind)).toEqual(["analysis", "compare-table", "trend", "trend", "watch"]);
    const misplaced = { ...base, blocks: [...base.blocks, { kind: "compare-table" as const, entity: "us-nvda" as const }, { kind: "watch" as const, entity: "bitcoin" as const }] };
    expect(withVerdict(misplaced).blocks.map((b) => b.kind)).toEqual(["analysis", "compare-table", "trend", "trend", "watch"]);
  });

  it("leaves out the side-by-side table without comment when only one compared asset loaded", async () => {
    const pair = { ...PLAN, blocks: [{ kind: "trend", entity: "bitcoin" }, { kind: "trend", entity: "us-nvda" }] };
    const r = await call(handlerFor(scriptedLlm([pair, ANALYSIS]).clients), path("compare bitcoin and nvidia"));
    const scene = HydratedSceneSchema.parse(r.json.data);
    expect(JSON.stringify(scene.thinking)).not.toContain("a comparison needs");
    expect(panelsOf(scene.layout).map((panel) => String(panel.props?.title))).not.toContain("Bitcoin · Side by side");
  });

  it("keeps the model's header only when nothing it planned for is missing", () => {
    const plan = { title: "NVIDIA vs AMD Overview", intro: "A side-by-side view of NVIDIA and AMD." };
    const none = { substituted: 0, unavailable: [] };
    expect(sceneHeader(plan, ["NVIDIA Corporation"], [], none)).toEqual(plan);
    expect(sceneHeader(plan, ["NVIDIA Corporation"], [], { substituted: 1, unavailable: [] })).toEqual({
      title: "NVIDIA Corporation",
      intro: "Showing NVIDIA Corporation only. Anything else this question names is outside Merlin's live coverage.",
    });
    expect(sceneHeader(plan, ["NVIDIA Corporation"], ["amd"], none).intro).toBe("Showing NVIDIA Corporation only. Not in Merlin's live coverage: amd.");
    expect(sceneHeader(plan, [], ["amd"], none)).toEqual({ title: plan.title, intro: "Showing market data only. Not in Merlin's live coverage: amd." });
  });

  it("answers a market question from market data, leaving out what the gateway can't supply", async () => {
    const market = { ...PLAN, blocks: [{ kind: "market-movers", entity: "market" }, { kind: "market-headlines", entity: "market" }] };
    const r = await call(handlerFor(scriptedLlm([market, ANALYSIS]).clients), path("how is the market today"));
    expect(r.status).toBe(200);
    const scene = HydratedSceneSchema.parse(r.json.data);
    const panels = panelsOf(scene.layout);
    expect(panels.map((p) => p.props?.title)).toContain("Market · Biggest movers today");
    expect(panels.find((p) => p.props?.title === "Market · Biggest movers today")?.children?.[0]?.type).toBe("asset-card-grid");
    expect(scene.thinking.find((s) => s.id === "verify")?.detail).toContain("Market · Market headlines (no market headlines)");
  });

  it("sends the plan schema and the query to the selected model", async () => {
    const llm = fakeLlm(PLAN);
    await call(handlerFor(llm.clients), path("how is bitcoin doing"));
    expect(llm.calls[0]?.model).toBe("gpt-5-nano");
    expect(llm.calls[0]?.user).toContain("how is bitcoin doing");
    expect(llm.calls[0]?.schema).toMatchObject({ type: "object", additionalProperties: false });
  });

  it("retries once with the rejection reason, then fails honestly", async () => {
    const repaired = scriptedLlm([{ title: "x" }, PLAN]);
    const ok = await call(handlerFor(repaired.clients), path("bitcoin"));
    expect(ok.status).toBe(200);
    expect(repaired.calls[1]?.user).toContain("previous answer was rejected");
    expect(ok.json.data.thinking[0].label).toContain("after one rejected draft");

    const broken = scriptedLlm([{ title: "x" }, { title: "y" }]);
    const bad = await call(handlerFor(broken.clients), path("bitcoin again"));
    expect(bad.status).toBe(502);
    expect(broken.calls).toHaveLength(2);
  });

  it("answers 404 when the model finds nothing to show, and 400 without a query", async () => {
    const off = await call(handlerFor(fakeLlm({ ...PLAN, answerable: false, blocks: [] }).clients), path("write me a poem"));
    expect(off.status).toBe(404);
    expect((await call(handlerFor(fakeLlm(PLAN).clients), "/data/scene?q=%20")).status).toBe(400);
  });
});
