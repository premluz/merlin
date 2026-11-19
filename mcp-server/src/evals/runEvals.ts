import { z } from "zod";
import { HydratedSceneSchema, type HydratedScene } from "../../../app/src/contracts/scene.ts";
import { AssetSynthesisSchema, type AssetSynthesis } from "../../../app/src/contracts/synthesis.ts";
import { LiveNewsItemSchema, successEnvelopeSchema } from "../../../app/src/contracts/liveData.ts";
import { TradableAssetSchema } from "../../../app/src/contracts/tradableAsset.ts";
import { isNamedIn } from "../data/sceneGrounding.ts";
import { analysisProblems, panelTypes } from "./analysisChecks.ts";
import { SCENE_CASES, SYNTHESIS_IDS, type SceneCase } from "./evalCases.ts";

// Usage: node src/evals/runEvals.ts [provider] [model]   (gateway must be running)
// Scores live output against evalCases.ts; exits 1 if any check fails.

const GATEWAY = process.env.EVAL_GATEWAY ?? "http://localhost:8787/data";
const [provider = "openai", model = "gpt-5-nano"] = process.argv.slice(2);
const MARKERS = /\[\d+(?:\s*,\s*\d+)*\]/;
const DIGITS = /\d/;
const ASSET_REF = /^\/data\/asset\/(.+)$/;

type Fetched<T> = { status: number; data: T | null; ms: number; cached: boolean };

async function get<T>(path: string, schema: z.ZodType<T>): Promise<Fetched<T>> {
  const started = Date.now();
  const res = await fetch(`${GATEWAY}${path}`);
  const ms = Date.now() - started;
  const body: unknown = await res.json();
  if (!res.ok) return { status: res.status, data: null, ms, cached: false };
  const parsed = successEnvelopeSchema(schema).parse(body);
  return { status: res.status, data: parsed.data, ms, cached: Date.parse(parsed.asOf) < started };
}

const choice = `provider=${provider}&model=${encodeURIComponent(model)}`;

function shownEntities(scene: HydratedScene): string[] {
  const refs = scene.thinking.flatMap((step) => step.sources ?? []).map((s) => ASSET_REF.exec(s.ref)?.[1]);
  return [...new Set(refs.filter((id): id is string => id !== undefined))].sort();
}

function sceneProblems(c: SceneCase, r: Fetched<HydratedScene>, evidence: string): string[] {
  if (!c.answerable) return r.status === 404 ? [] : [`expected a decline, got HTTP ${r.status}`];
  if (r.data === null) return [`expected a scene, got HTTP ${r.status}`];
  const problems: string[] = [];
  const shown = shownEntities(r.data);
  if (c.entities !== undefined && shown.join(",") !== [...c.entities].sort().join(",")) problems.push(`entities ${shown.join(",")} != ${[...c.entities].sort().join(",")}`);
  const intro = r.data.layout.children?.[0]?.props?.text;
  if (DIGITS.test(r.data.title) || (typeof intro === "string" && DIGITS.test(intro))) problems.push("numbers in model prose");
  const types = panelTypes(r.data);
  const missing = (c.panels ?? []).filter((p) => !types.includes(p));
  if (missing.length > 0) problems.push(`missing panels: ${missing.join(", ")}`);
  return [...problems, ...analysisProblems(r.data, evidence)];
}

// Evidence for the analysis number check: the scene itself plus each shown asset's own JSON.
async function evidenceFor(scene: HydratedScene): Promise<string> {
  const assets = await Promise.all(shownEntities(scene).map((id) => get(`/asset/${id}`, TradableAssetSchema)));
  return JSON.stringify([scene, ...assets.map((a) => a.data)]);
}

async function evalScenes(): Promise<number> {
  let failed = 0;
  for (const c of SCENE_CASES) {
    const r = await get(`/scene?q=${encodeURIComponent(c.query)}&${choice}`, HydratedSceneSchema);
    const problems = sceneProblems(c, r, r.data === null ? "" : await evidenceFor(r.data));
    failed += problems.length > 0 ? 1 : 0;
    console.log(`${problems.length === 0 ? "PASS" : "FAIL"}  scene  ${c.query.padEnd(40)} ${String(r.ms).padStart(6)} ms${r.cached ? " (cached)" : ""}  ${problems.join("; ")}`);
  }
  return failed;
}

function synthesisTexts(s: AssetSynthesis): string[] {
  return [s.aiRationale.summary, ...s.keyIssues.flatMap((i) => [i.bullishView.text, i.bearishView.text])];
}

function synthesisRefs(s: AssetSynthesis): string[] {
  return [...s.aiRationale.sources, ...s.keyIssues.flatMap((i) => [...i.bullishView.sources, ...i.bearishView.sources])].map((src) => src.ref);
}

async function evalSynthesis(): Promise<number> {
  let failed = 0;
  for (const id of SYNTHESIS_IDS) {
    const asset = (await get(`/asset/${id}`, TradableAssetSchema)).data;
    if (asset === null) throw new Error(`eval: asset ${id} unavailable`);
    const assetClass = id.startsWith("us-") ? "equity" : "crypto";
    const news = (await get(`/news/${asset.symbol}?class=${assetClass}`, z.array(LiveNewsItemSchema))).data ?? [];
    const r = await get(`/synthesis/${id}?${choice}`, AssetSynthesisSchema);
    const problems: string[] = [];
    if (r.data === null) problems.push(`HTTP ${r.status}`);
    else {
      if (synthesisTexts(r.data).some((t) => MARKERS.test(t))) problems.push("inline [n] markers");
      const offEntity = synthesisRefs(r.data).flatMap((ref) => news.find((n) => n.url === ref) ?? []).filter((n) => !isNamedIn(`${n.headline} ${n.summary ?? ""}`, asset));
      if (offEntity.length > 0) problems.push(`cites ${offEntity.length} headline(s) not about ${asset.name}`);
    }
    failed += problems.length > 0 ? 1 : 0;
    console.log(`${problems.length === 0 ? "PASS" : "FAIL"}  synth  ${id.padEnd(40)} ${String(r.ms).padStart(6)} ms${r.cached ? " (cached)" : ""}  ${problems.join("; ")}`);
  }
  return failed;
}

console.log(`eval: ${provider} ${model} via ${GATEWAY}`);
const failures = (await evalScenes()) + (await evalSynthesis());
const total = SCENE_CASES.length + SYNTHESIS_IDS.length;
console.log(`eval: ${total - failures}/${total} passed`);
process.exitCode = failures === 0 ? 0 : 1;
