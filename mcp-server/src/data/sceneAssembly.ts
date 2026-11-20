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
/** Assets the plan chose that the scene can't show: dropped by grounding, or their live data failed to load. */
export type Omissions = { substituted: number; unavailable: readonly string[] };
export type TrailInput = { model: ModelRef; timings: Timings; shown: readonly LoadedEntity[]; marketSources: readonly string[]; skipped: readonly string[]; omissions: Omissions };

const SCENE_SOURCE = "scene";
const ROW_COLUMNS = 2;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// The trail player paces on durationMs, which must be a positive integer.
const ms = (value: number): number => Math.max(1, Math.round(value));

// The model writes title and intro before any data loads, so when an asset it
// planned for is missing they describe a screen that doesn't exist (seen live
// 2026-11-19: "NVIDIA vs AMD ... side-by-side" over NVIDIA alone). Then both
// are written here, from what loaded.
export function sceneHeader(plan: Pick<ScenePlan, "title" | "intro">, shownNames: readonly string[], gaps: readonly string[], omissions: Omissions): { title: string; intro: string } {
  const { substituted, unavailable } = omissions;
  if (substituted === 0 && unavailable.length === 0 && gaps.length === 0) return { title: plan.title, intro: plan.intro };
  const showing = shownNames.length > 0 ? shownNames.join(", ") : "market data";
  const coverage = gaps.length > 0 ? `Not in Merlin's live coverage: ${gaps.join(", ")}.` : substituted > 0 ? "Anything else this question names is outside Merlin's live coverage." : "";
  const outage = unavailable.length > 0 ? `Live data is unavailable right now for ${unavailable.join(", ")}.` : "";
  return { title: shownNames.length > 0 ? showing : plan.title, intro: [`Showing ${showing} only.`, coverage, outage].filter(Boolean).join(" ") };
}

// Rows, not a fixed two-column grid (2026-11-19): unlike panels side by side
// left a hole under the shorter one, and a card grid in a half-width panel
// truncated its cards. Two panels share a row only when they are the same
// kind (a comparison) or both compact; anything else takes the full row.
const LEAD_TYPE = "ai-rationale-rail";
const COMPACT_TYPES: ReadonlySet<string> = new Set(["asset-price-header", "data-table", "analyst-consensus", "valuation-comparison", "earnings-history-chart", "financial-statement-chart", "price-movement-timeline"]);
const contentType = (panel: SceneNode): string => panel.children?.[0]?.type ?? "";
const canShareRow = (a: SceneNode, b: SceneNode): boolean => contentType(a) === contentType(b) || (COMPACT_TYPES.has(contentType(a)) && COMPACT_TYPES.has(contentType(b)));

function rows(panels: readonly SceneNode[]): SceneNode[] {
  const out: SceneNode[] = [];
  for (let i = 0; i < panels.length; i++) {
    const [panel, next] = [panels[i], panels[i + 1]];
    if (panel === undefined) continue;
    if (next !== undefined && canShareRow(panel, next)) {
      out.push({ id: `row-${out.length}`, type: "scene-grid", props: { columns: ROW_COLUMNS }, children: [panel, next] });
      i++;
    } else out.push(panel);
  }
  return out;
}

/** The analysis summarises the panels, so it leads whatever order the plan gave. */
export function layout(intro: string, placed: readonly PlacedBlock[]): SceneNode {
  let reveal = 0;
  const lead = (block: PlacedBlock) => block.compiled.node.type === LEAD_TYPE;
  const ordered = [...placed.filter(lead), ...placed.filter((block) => !lead(block))];
  const panels: SceneNode[] = ordered.map(({ title, source, compiled }, index) => ({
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
    children: [{ id: "intro", type: "text-block", props: { text: intro }, reveal: 0 }, ...rows(panels)],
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
  const header = sceneHeader(plan, input.shown.map((e) => e.asset.name), gaps, input.omissions);
  const parsed = HydratedSceneSchema.safeParse({
    id,
    title: header.title,
    intents: [query],
    thinking: trail(input, placed.length, gaps),
    data,
    layout: layout(header.intro, placed),
    followUps: plan.followUps,
  });
  if (!parsed.success) {
    const detail = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new GatewayError("invalid-upstream-shape", `scene: assembled scene failed the contract (${detail})`, SCENE_SOURCE);
  }
  return parsed.data;
}
