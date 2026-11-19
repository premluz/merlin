import { createHash } from "node:crypto";
import type { DataSet } from "../../../app/src/contracts/data.ts";
import { HydratedSceneSchema, type HydratedScene, type SceneNode } from "../../../app/src/contracts/scene.ts";
import type { ThinkingStep, ThinkingStepSource } from "../../../app/src/contracts/thinking.ts";
import { GatewayError } from "./errors.ts";
import { blockTitle, type CompiledBlock, type LoadedEntity } from "./sceneCompiler.ts";
import { trueGaps } from "./sceneGrounding.ts";
import type { PlanBlock, ScenePlan } from "./scenePlan.ts";

// Phase 27: wraps compiled blocks in the scene shell and writes the trail
// from what the pipeline actually did, with measured durations.

export type PlacedBlock = { block: PlanBlock; compiled: CompiledBlock; entity: LoadedEntity };
export type Timings = { planMs: number; retrieveMs: number; composeMs: number; attempts: number };
export type ModelRef = { provider: string; model: string };

const SCENE_SOURCE = "scene";
const COLUMNS_FOR_MANY = 2;

// The trail player paces on durationMs, which must be a positive integer.
const ms = (value: number): number => Math.max(1, Math.round(value));

function layout(plan: ScenePlan, placed: PlacedBlock[]): SceneNode {
  let reveal = 0;
  const panels: SceneNode[] = placed.map(({ block, compiled, entity }, index) => ({
    id: `panel-${index}`,
    type: "panel",
    props: { title: blockTitle(block.kind, entity.asset), source: entity.source },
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

function trail(model: ModelRef, timings: Timings, placed: PlacedBlock[], skipped: string[], notCovered: string[]): ThinkingStep[] {
  const modelName = `${model.provider} ${model.model}`;
  const entities = [...new Map(placed.map((p) => [p.entity.asset.id, p.entity])).values()];
  const sources: ThinkingStepSource[] = entities.map((e) => ({ name: `${e.asset.name} (${e.source})`, ref: `/data/asset/${e.asset.id}` }));
  const retried = timings.attempts > 1 ? " after one rejected draft" : "";
  return [
    { id: "plan", kind: "plan", label: `Planned the screen with ${modelName}${retried}`, durationMs: ms(timings.planMs) },
    {
      id: "retrieve",
      kind: "retrieve",
      label: `Loaded live data for ${entities.length} asset${entities.length === 1 ? "" : "s"}`,
      durationMs: ms(timings.retrieveMs),
      sources,
      ...(notCovered.length > 0 ? { detail: `Not in Merlin's coverage: ${notCovered.join(", ")}` } : {}),
    },
    { id: "compose", kind: "synthesize", label: `Composed ${placed.length} panel${placed.length === 1 ? "" : "s"}`, durationMs: ms(timings.composeMs) },
    {
      id: "verify",
      kind: "verify",
      label: "Checked every panel against the scene contract",
      durationMs: ms(1),
      ...(skipped.length > 0 ? { detail: `Left out: ${skipped.join("; ")}` } : {}),
    },
  ];
}

export function assembleScene(query: string, plan: ScenePlan, placed: PlacedBlock[], skipped: string[], model: ModelRef, timings: Timings): HydratedScene {
  const data: Record<string, DataSet> = Object.assign({}, ...placed.map((p) => p.compiled.data));
  const id = `generated-${createHash("sha256").update(`${model.provider}:${model.model}:${query}`).digest("hex").slice(0, 12)}`;
  const parsed = HydratedSceneSchema.safeParse({
    id,
    title: plan.title,
    intents: [query],
    thinking: trail(model, timings, placed, skipped, trueGaps(query, plan.notCovered, placed.map((p) => p.entity.asset))),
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
