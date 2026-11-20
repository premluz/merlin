import manifestJson from "../../scenes/manifest.json";

interface ManifestEntry {
  id: string;
  file: string;
  module: string;
  intents: string[];
}

const moduleById = new Map(
  (manifestJson as { scenes: ManifestEntry[] }).scenes.map((entry) => [entry.id, entry.module]),
);

// Module label for an artifact card (Phase 8B WO-2c) — an independent
// manifest lookup, not a resolver change; the engine invariant protects
// contracts/resolver/renderer/registry/nodes, not this orchestration-layer
// helper. HydratedScene carries no module of its own (Scene contract is
// unchanged), so this is the only place that fact lives.
// The gateway ids every scene it generates "generated-<hash>" (sceneAssembly.ts).
const GENERATED_ID_PREFIX = "generated-";

// Not a manifest module: a generated scene says so, and anything else without
// a manifest entry (an MCP push) keeps the neutral "scene".
export function getModuleForScene(sceneId: string): string {
  if (sceneId.startsWith(GENERATED_ID_PREFIX)) return "generated";
  return moduleById.get(sceneId) ?? "scene";
}
