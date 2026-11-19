import { HydratedSceneSchema, type HydratedScene } from "../../../app/src/contracts/scene.ts";
import type { SynthesisProvider } from "../../../app/src/contracts/synthesis.ts";
import { loadAsset, type DataDeps } from "./assetLoaders.ts";
import type { Hit } from "./equityRoutes.ts";
import { GatewayError } from "./errors.ts";
import { assembleScene, type PlacedBlock } from "./sceneAssembly.ts";
import { blockTitle, compileBlock, type LoadedEntity } from "./sceneCompiler.ts";
import { ungroundedIds } from "./sceneGrounding.ts";
import { buildSceneUserPrompt, MAX_ENTITIES, SCENE_SYSTEM_PROMPT, ScenePlanSchema, scenePlanJsonSchema, type ScenePlan } from "./scenePlan.ts";
import { newsFor, SYNTHESIS_TTL_MS } from "./synthesis.ts";

// Phase 27: query -> model plan -> live data -> compiled, contract-checked scene.

export const SCENE_SOURCE = "scene";
export const MAX_QUERY_LENGTH = 300;
export type SceneRequest = { query: string; provider: SynthesisProvider; model: string };
const PLAN_ATTEMPTS = 2;
// Bump when the plan rules change, so cached scenes from older rules are never served.
const SCENE_RULES_VERSION = 9;

type PlanResult = { plan: ScenePlan; ms: number; attempts: number };

function planProblem(raw: unknown): { plan: ScenePlan } | { note: string } {
  const parsed = ScenePlanSchema.safeParse(raw);
  if (!parsed.success) return { note: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  const entities = new Set(parsed.data.blocks.map((b) => b.entity));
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

async function loadEntity(deps: DataDeps, id: string, wantsNews: boolean): Promise<LoadedEntity | string> {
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

function placeBlocks(query: string, plan: ScenePlan, entities: Map<string, LoadedEntity | string | undefined>) {
  const assets = [...entities.values()].flatMap((e) => (e === undefined || typeof e === "string" ? [] : [e.asset]));
  const ungrounded = ungroundedIds(query, assets);
  const placed: PlacedBlock[] = [];
  const skipped = new Set<string>();
  plan.blocks.forEach((block, index) => {
    const entity = entities.get(block.entity);
    if (entity === undefined || typeof entity === "string") {
      skipped.add(`${block.kind} for ${block.entity} (${entity ?? "not loaded"})`);
    } else if (ungrounded.has(entity.asset.id)) {
      skipped.add(`${entity.asset.name} (not named in the question)`);
    } else {
      const result = compileBlock(block, `block-${index}`, entity);
      if (result.ok) placed.push({ block, compiled: result.block, entity });
      else skipped.add(`${blockTitle(block.kind, entity.asset)} (${result.reason})`);
    }
  });
  return { placed, skipped: [...skipped] };
}

async function generate(deps: DataDeps, req: SceneRequest): Promise<HydratedScene> {
  const { plan, ms: planMs, attempts } = await planFor(deps, req);
  if (!plan.answerable || plan.blocks.length === 0) {
    throw new GatewayError("not-found", "scene: the model found no market data that answers this question", SCENE_SOURCE);
  }
  const retrieveStart = Date.now();
  const ids = [...new Set(plan.blocks.map((b) => b.entity))];
  const loaded = await Promise.all(ids.map((id) => loadEntity(deps, id, plan.blocks.some((b) => b.entity === id && b.kind === "news"))));
  const entities = new Map(ids.map((id, i) => [id, loaded[i]]));
  const retrieveMs = Date.now() - retrieveStart;

  const composeStart = Date.now();
  const { placed, skipped } = placeBlocks(req.query, plan, entities);
  if (placed.length === 0) {
    throw new GatewayError("upstream-unavailable", `scene: no panel could be built (${skipped.join("; ")})`, SCENE_SOURCE);
  }
  const timings = { planMs, retrieveMs, composeMs: Date.now() - composeStart, attempts };
  return assembleScene(req.query, plan, placed, skipped, { provider: req.provider, model: req.model }, timings);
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
