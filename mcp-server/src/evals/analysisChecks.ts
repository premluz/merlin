import type { HydratedScene, SceneNode } from "../../../app/src/contracts/scene.ts";

// Phase 28 eval checks on a scene's cited analysis. Deliberately independent
// of the gateway's own guard (sceneAnalysis.ts): numbers are checked against
// the raw scene JSON plus separately fetched asset JSON, not the fact list.

const ADVICE = /\b(you should|we recommend|i recommend|consider (buying|selling)|good (investment|buy)|strong buy|buy now|sell now)\b|\bwill (rise|fall|climb|drop|reach|rebound|recover)\b/i;
const MARKERS = /\[\d+(?:\s*,\s*\d+)*\]|\(\d{1,2}(?:\s*,\s*\d{1,2})*\)/;
const NUMBER = /\d[\d,]*(?:\.\d+)?/g;

const nodes = (node: SceneNode): SceneNode[] => [node, ...(node.children ?? []).flatMap(nodes)];

export function panelTypes(scene: HydratedScene): string[] {
  return nodes(scene.layout).map((n) => n.type);
}

export function analysisOf(scene: HydratedScene): { summary: string; sourceNames: string[] } | null {
  const rail = nodes(scene.layout).find((n) => n.type === "ai-rationale-rail");
  const summary = rail?.props?.summary;
  const sources = rail?.props?.sources;
  if (typeof summary !== "string" || !Array.isArray(sources)) return null;
  const sourceNames = sources.flatMap((s: unknown) => (typeof s === "object" && s !== null && "name" in s && typeof s.name === "string" ? [s.name] : []));
  return { summary, sourceNames };
}

// A prose number is grounded when the same digits, at the prose's precision,
// appear among the numbers of the evidence text.
function grounded(token: string, evidence: readonly number[]): boolean {
  const places = token.split(".")[1]?.length ?? 0;
  const value = Number(token.replaceAll(",", "")).toFixed(places);
  return evidence.some((n) => Math.abs(n).toFixed(places) === value);
}

export function analysisProblems(scene: HydratedScene, evidenceJson: string): string[] {
  const analysis = analysisOf(scene);
  if (analysis === null) return ["no analysis panel"];
  const problems: string[] = [];
  if (MARKERS.test(analysis.summary)) problems.push("analysis has [n]/(n) markers");
  if (ADVICE.test(analysis.summary)) problems.push("analysis has advice/forecast language");
  const evidence = [evidenceJson, ...analysis.sourceNames].join("\n").match(NUMBER)?.map((t) => Number(t.replaceAll(",", ""))) ?? [];
  const loose = (analysis.summary.match(NUMBER) ?? []).filter((token) => !grounded(token, evidence));
  if (loose.length > 0) problems.push(`analysis numbers not in data: ${loose.join(", ")}`);
  return problems;
}
