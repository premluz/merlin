import { describe, expect, it } from "vitest";
import type { LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { HydratedSceneSchema } from "../../../app/src/contracts/scene.ts";
import type { LlmClients, LlmRequest } from "./llmProviders.ts";
import { createDataHandler } from "./routes.ts";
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

describe("/data/scene", () => {
  it("compiles a plan into a contract-valid scene whose panels are titled from live data", async () => {
    const r = await call(handlerFor(fakeLlm(PLAN).clients), path("how is bitcoin doing"));
    expect(r.status).toBe(200);
    const scene = HydratedSceneSchema.parse(r.json.data);
    const panels = scene.layout.children?.[1]?.children ?? [];
    expect(panels.map((p) => p.props?.title)).toEqual(["Bitcoin · Price trend", "Bitcoin · Recent headlines"]);
    expect(panels.map((p) => p.children?.[0]?.type)).toEqual(["trend-chart", "news-feed"]);
    expect(scene.layout.children?.[0]).toMatchObject({ type: "text-block", props: { text: PLAN.intro } });
    expect(Object.values(scene.data).map((d) => d.kind)).toEqual(["table"]);
    expect(scene.thinking.map((s) => s.kind)).toEqual(["plan", "retrieve", "synthesize", "verify"]);
    expect(scene.thinking[0]?.label).toContain("openai gpt-5-nano");
    expect(scene.thinking[3]?.detail).toContain("no earnings history reported");
    expect(scene.followUps).toEqual(PLAN.followUps);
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
