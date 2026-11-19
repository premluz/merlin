import { createHash } from "node:crypto";
import type { DataSet } from "../../../app/src/contracts/data.ts";
import { HydratedSceneSchema, type HydratedScene, type SceneNode } from "../../../app/src/contracts/scene.ts";
import type { ThinkingStep, ThinkingStepSource } from "../../../app/src/contracts/thinking.ts";
import { GatewayError } from "./errors.ts";
import type { CompiledBlock, LoadedEntity } from "./sceneCompiler.ts";
import { trueGaps } from "./sceneGrounding.ts";
import type { ScenePlan } from "./scenePlan.ts";

// Phase 27/28: wraps placed panels in the scene shell and writes the trail
// from what the pipeline actually did, with measured durations.

export type PlacedBlock = { title: string; source: string; compiled: CompiledBlock };
export type Timings = { planMs: number; retrieveMs: number; analysisMs: number | null; composeMs: number; attempts: number };
export type ModelRef = { provider: string; model: string };
export type TrailInput = { model: ModelRef; timings: Timings; shown: readonly LoadedEntity[]; marketSources: readonly string[]; skipped: readonly string[] };

const SCENE_SOURCE = "scene";
const COLUMNS_FOR_MANY = 2;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// The trail player paces on durationMs, which must be a positive integer.
const ms = (value: number): number => Math.max(1, Math.round(value));

function layout(plan: ScenePlan, placed: readonly PlacedBlock[]): SceneNode {
  let reveal = 0;
  const panels: SceneNode[] = placed.map(({ title, source, compiled }, index) => ({
    id: `panel-${index}`,
    type: "panel",
    props: source === "" ? { title } : { title, source },
    reveal: ++reveal,
    children: [{ ...compiled.node, reveal: ++reveal }],
  }));
  return {
    id: "root",
    type: "scene-grid",
    props: { columns: 1 },
    children: [
      { id: "intro", type: "text-block", props: { text: plan.intro }, reveal: 0 },
      { id: "panels", type: "scene-grid", props: { columns: placed.length > 1 ? COLUMNS_FOR_MANY : 1 }, children: panels },
    ],
  };
}

function retrieveStep(input: TrailInput, gaps: readonly string[]): ThinkingStep {
  const sources: ThinkingStepSource[] = input.shown.map((e) => ({ name: `${e.asset.name} (${e.source})`, ref: `/data/asset/${e.asset.id}` }));
  if (input.marketSources.length > 0) sources.push({ name: `Market data (${input.marketSources.join(", ")})`, ref: "/data/assets" });
  const what = [input.shown.length > 0 ? plural(input.shown.length, "asset") : "", input.marketSources.length > 0 ? "the market" : ""].filter(Boolean).join(" and ");
  return {
    id: "retrieve",
    kind: "retrieve",
    label: `Loaded live data for ${what || "the request"}`,
    durationMs: ms(input.timings.retrieveMs),
    ...(sources.length > 0 ? { sources } : {}),
    ...(gaps.length > 0 ? { detail: `Not in Merlin's coverage: ${gaps.join(", ")}` } : {}),
  };
}

function trail(input: TrailInput, placedCount: number, gaps: readonly string[]): ThinkingStep[] {
  const { model, timings, skipped } = input;
  const modelName = `${model.provider} ${model.model}`;
  const retried = timings.attempts > 1 ? " after one rejected draft" : "";
  const analysis: ThinkingStep[] =
    timings.analysisMs === null ? [] : [{ id: "analyse", kind: "correlate", label: `Wrote a cited analysis with ${modelName}`, durationMs: ms(timings.analysisMs) }];
  return [
    { id: "plan", kind: "plan", label: `Planned the screen with ${modelName}${retried}`, durationMs: ms(timings.planMs) },
    retrieveStep(input, gaps),
    ...analysis,
    { id: "compose", kind: "synthesize", label: `Composed ${plural(placedCount, "panel")}`, durationMs: ms(timings.composeMs) },
    {
      id: "verify",
      kind: "verify",
      label: "Checked every panel against the scene contract",
      durationMs: ms(1),
      ...(skipped.length > 0 ? { detail: `Left out: ${skipped.join("; ")}` } : {}),
    },
  ];
}

export function assembleScene(query: string, plan: ScenePlan, placed: readonly PlacedBlock[], input: TrailInput): HydratedScene {
  const data: Record<string, DataSet> = Object.assign({}, ...placed.map((p) => p.compiled.data));
  const { model } = input;
  const id = `generated-${createHash("sha256").update(`${model.provider}:${model.model}:${query}`).digest("hex").slice(0, 12)}`;
  const gaps = trueGaps(query, plan.notCovered, input.shown.map((e) => e.asset));
  const parsed = HydratedSceneSchema.safeParse({
    id,
    title: plan.title,
    intents: [query],
    thinking: trail(input, placed.length, gaps),
    data,
    layout: layout(plan, placed),
    followUps: plan.followUps,
  });
  if (!parsed.success) {
    const detail = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new GatewayError("invalid-upstream-shape", `scene: assembled scene failed the contract (${detail})`, SCENE_SOURCE);
  }
  return parsed.data;
}
