import { HydratedSceneSchema, type HydratedScene } from "../../../app/src/contracts/scene.ts";
import type { SynthesisProvider } from "../../../app/src/contracts/synthesis.ts";
import { loadAsset, type DataDeps } from "./assetLoaders.ts";
import type { Hit } from "./equityRoutes.ts";
import { GatewayError } from "./errors.ts";
import { equityById } from "./equityUniverse.ts";
import { assembleScene, type Omissions } from "./sceneAssembly.ts";
import { writeAnalysis } from "./sceneAnalysis.ts";
import { MARKET_TARGET } from "./sceneEntities.ts";
import { loadMarket, type MarketData } from "./sceneMarket.ts";
import { groundEntities, placeBlocks, type EntitySlot } from "./scenePlacement.ts";
import { buildSceneUserPrompt, MAX_ENTITIES, SCENE_SYSTEM_PROMPT, ScenePlanSchema, scenePlanJsonSchema, type ScenePlan } from "./scenePlan.ts";
import { newsFor, SYNTHESIS_TTL_MS } from "./synthesis.ts";

// Phase 27/28: query -> model plan -> live data (+ market, + cited analysis) -> compiled, contract-checked scene.

export const SCENE_SOURCE = "scene";
export const MAX_QUERY_LENGTH = 300;
export type SceneRequest = { query: string; provider: SynthesisProvider; model: string };
const PLAN_ATTEMPTS = 2;
// Bump when the plan rules change, so cached scenes from older rules are never served.
const SCENE_RULES_VERSION = 19;

type PlanResult = { plan: ScenePlan; ms: number; attempts: number };

function planProblem(raw: unknown): { plan: ScenePlan } | { note: string } {
  const parsed = ScenePlanSchema.safeParse(raw);
  if (!parsed.success) return { note: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  const entities = new Set(parsed.data.blocks.map((b) => b.entity).filter((id) => id !== MARKET_TARGET));
  if (entities.size > MAX_ENTITIES) return { note: `used ${entities.size} entities, the limit is ${MAX_ENTITIES}` };
  return { plan: parsed.data };
}

async function planFor(deps: DataDeps, req: SceneRequest): Promise<PlanResult> {
  const llm = deps.llm;
  if (llm === undefined) throw new GatewayError("source-unconfigured", "scene: no model providers configured on this gateway", SCENE_SOURCE);
  const started = Date.now();
  let note: string | null = null;
  for (let attempt = 1; attempt <= PLAN_ATTEMPTS; attempt++) {
    const raw = await llm[req.provider]({ model: req.model, system: SCENE_SYSTEM_PROMPT, user: buildSceneUserPrompt(req.query, note), schema: scenePlanJsonSchema() });
    const result = planProblem(raw);
    if ("plan" in result) return { plan: result.plan, ms: Date.now() - started, attempts: attempt };
    note = result.note;
    console.error(`scene: ${req.provider} ${req.model} plan attempt ${attempt} rejected: ${note}`);
  }
  throw new GatewayError("invalid-upstream-shape", `${req.provider}: ${req.model} returned an unusable plan twice (${note ?? "unknown"})`, req.provider);
}

async function loadEntity(deps: DataDeps, id: string, wantsNews: boolean): Promise<EntitySlot> {
  try {
    const asset = await loadAsset(deps, id);
    const news = wantsNews ? await newsFor(deps, asset.value.symbol, asset.value.assetClass) : [];
    return { asset: asset.value, source: asset.source, news };
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    console.error(`scene: live data for ${id} unavailable: ${reason}`);
    return `live data for ${id} unavailable`;
  }
}

const MARKET_KINDS: ReadonlySet<string> = new Set(["market-movers", "market-headlines"]);
const NEWS_KINDS: ReadonlySet<string> = new Set(["news", "analysis"]);

async function retrieve(deps: DataDeps, req: SceneRequest, plan: ScenePlan) {
  const ids = [...new Set(plan.blocks.map((b) => b.entity).filter((id) => id !== MARKET_TARGET))];
  const wantsMarket = plan.blocks.some((b) => MARKET_KINDS.has(b.kind) || (b.kind === "analysis" && b.entity === MARKET_TARGET));
  const [loaded, market] = await Promise.all([
    Promise.all(ids.map((id) => loadEntity(deps, id, plan.blocks.some((b) => NEWS_KINDS.has(b.kind))))),
    wantsMarket ? loadMarket(deps) : Promise.resolve(null),
  ]);
  const loadedById = new Map(ids.map((id, i) => [id, loaded[i] ?? `live data for ${id} unavailable`]));
  const entities = groundEntities(req.query, loadedById);
  const failed = ids.filter((id) => typeof loadedById.get(id) === "string");
  const omissions: Omissions = {
    substituted: ids.filter((id) => !failed.includes(id) && typeof entities.get(id) === "string").length,
    unavailable: failed.map((id) => equityById(id)?.symbol ?? id),
  };
  return { entities, market, omissions };
}

async function analyse(deps: DataDeps, req: SceneRequest, plan: ScenePlan, entities: ReadonlyMap<string, EntitySlot>, market: MarketData | null) {
  const llm = deps.llm;
  if (llm === undefined || !plan.blocks.some((b) => b.kind === "analysis")) return { analysis: null, ms: null };
  const started = Date.now();
  const shown = [...entities.values()].flatMap((slot) => (typeof slot === "string" ? [] : [slot]));
  try {
    return { analysis: await writeAnalysis(llm[req.provider], req.model, req.query, shown, market, "analysis"), ms: Date.now() - started };
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    console.error(`scene: analysis failed: ${reason}`);
    return { analysis: { ok: false as const, reason: "the model could not write the analysis" }, ms: Date.now() - started };
  }
}

// Every answer carries a cited analysis (Phase 28): the cheapest model rarely
// chose the block on its own, even for "why" questions. It leads the panels
// unless the plan placed it, about the first named asset or the market.
function withAnalysis(plan: ScenePlan): ScenePlan {
  const first = plan.blocks[0];
  if (first === undefined || plan.blocks.some((b) => b.kind === "analysis")) return plan;
  return { ...plan, blocks: [{ kind: "analysis", entity: first.entity }, ...plan.blocks] };
}

// Phase 41: an answer ends in something to act on. A comparison gets its
// side-by-side table straight after the analysis; every answer about assets
// closes on the dated events ahead (left out when none is scheduled).
// A model that plans either block anyway (the catalogue lists them) has it moved to its place:
// seen live 2026-12-11, a model-placed table landed after the key statistics.
export function withVerdict(plan: ScenePlan): ScenePlan {
  const blocks = plan.blocks.filter((b) => b.kind !== "compare-table" && b.kind !== "watch");
  const ids = [...new Set(blocks.map((b) => b.entity).filter((id) => id !== MARKET_TARGET))];
  const first = ids[0];
  if (first === undefined) return plan;
  // The layout draws the analysis first wherever the plan put it, so "after the analysis" is first among the rest.
  const analysis = blocks.filter((b) => b.kind === "analysis");
  const rest = blocks.filter((b) => b.kind !== "analysis");
  const table = ids.length < 2 ? [] : [{ kind: "compare-table" as const, entity: first }];
  return { ...plan, blocks: [...analysis, ...table, ...rest, { kind: "watch" as const, entity: first }] };
}

async function generate(deps: DataDeps, req: SceneRequest): Promise<HydratedScene> {
  const planned = await planFor(deps, req);
  if (!planned.plan.answerable || planned.plan.blocks.length === 0) {
    throw new GatewayError("not-found", "scene: the model found no market data that answers this question", SCENE_SOURCE);
  }
  const { ms: planMs, attempts } = planned;
  const plan = withVerdict(withAnalysis(planned.plan));
  const retrieveStart = Date.now();
  const { entities, market, omissions } = await retrieve(deps, req, plan);
  const retrieveMs = Date.now() - retrieveStart;
  const { analysis, ms: analysisMs } = await analyse(deps, req, plan, entities, market);

  const composeStart = Date.now();
  const model = { provider: req.provider, model: req.model };
  const { placed, skipped } = placeBlocks({ plan, entities, market, analysis, modelName: `${req.provider} ${req.model}` });
  if (placed.length === 0) {
    throw new GatewayError("upstream-unavailable", `scene: no panel could be built (${skipped.join("; ")})`, SCENE_SOURCE);
  }
  const shown = [...entities.values()].flatMap((slot) => (typeof slot === "string" ? [] : [slot]));
  const timings = { planMs, retrieveMs, analysisMs, composeMs: Date.now() - composeStart, attempts };
  return assembleScene(req.query, plan, placed, { model, timings, shown, marketSources: market?.sources ?? [], skipped, omissions });
}

// Same query asked twice (retry, follow-up chip) shares one model run.
export function createSceneGenerator(deps: DataDeps) {
  const inFlight = new Map<string, Promise<Hit<HydratedScene>>>();
  return function generateScene(req: SceneRequest): Promise<Hit<HydratedScene>> {
    const key = `scene-v${SCENE_RULES_VERSION}-${req.provider}-${req.model}-${req.query.toLowerCase()}`;
    const pending = inFlight.get(key);
    if (pending !== undefined) return pending;
    const run = deps.cache.cached(key, SYNTHESIS_TTL_MS, HydratedSceneSchema, () => generate(deps, req)).finally(() => inFlight.delete(key));
    inFlight.set(key, run);
    return run;
  };
}
