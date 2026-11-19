import { HydratedSceneSchema } from "../../contracts/scene";
import type { SynthesisProvider } from "../../contracts/synthesis";
import { fetchGateway } from "../liveData/fetchGateway";
import { useSynthesisSettingsStore, validModel } from "../stores/synthesisSettingsStore";
import type { ResolvedScene } from "./types";

// Phase 27, resolver implementation #2 (CLAUDE.md §3): the gateway plans the
// scene with the Settings-selected model and compiles it from live data.

// A hosted model plans in ~2-4 s; past this the user is better served by a
// prepared scene than by a frozen chat bar.
export const SCENE_TIMEOUT_MS = 45_000;
const NO_SCENE_REASON = "The gateway returned no scene.";
const NO_ANSWER_CODE = "not-found";

export type GenerationOutcome =
  | { kind: "scene"; resolved: ResolvedScene }
  | { kind: "no-answer"; message: string }
  | { kind: "unavailable"; message: string };

export function sceneGenerationPath(query: string, provider: SynthesisProvider, model: string): string {
  return `/scene?q=${encodeURIComponent(query)}&provider=${provider}&model=${encodeURIComponent(model)}`;
}

export async function generateScene(query: string): Promise<GenerationOutcome> {
  const { provider, models } = useSynthesisSettingsStore.getState();
  const model = validModel(models[provider]);
  if (model === null) return { kind: "unavailable", message: `The ${provider} model name in Settings is not valid` };
  const result = await fetchGateway(sceneGenerationPath(query, provider, model), HydratedSceneSchema, AbortSignal.timeout(SCENE_TIMEOUT_MS), NO_SCENE_REASON);
  if (result === null) return { kind: "unavailable", message: `No scene within ${SCENE_TIMEOUT_MS / 1000}s` };
  switch (result.status) {
    case "ready":
      return { kind: "scene", resolved: { scene: result.data, mount: "artifact" } };
    case "error":
      return result.code === NO_ANSWER_CODE ? { kind: "no-answer", message: result.message } : { kind: "unavailable", message: result.message };
    case "empty":
      return { kind: "unavailable", message: result.reason };
    case "loading":
      return { kind: "unavailable", message: NO_SCENE_REASON };
  }
}
