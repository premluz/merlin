import { z } from "zod";
import { ThinkingStepSchema } from "../../contracts/thinking";
import { HydratedSceneSchema } from "../../contracts/scene";
import type { Turn } from "./sessionStore";
import type { Artifact } from "./artifactStore";

export const SESSION_STORAGE_KEY = "merlin.session";
export const ARTIFACTS_STORAGE_KEY = "merlin.artifacts";

// Each turn can carry a whole hydrated scene, and localStorage holds about
// 5 MB per origin: the newest turns are kept, older ones drop off.
export const MAX_PERSISTED_TURNS = 30;

const TurnSchema: z.ZodType<Turn> = z.object({
  id: z.string().min(1),
  utterance: z.string(),
  status: z.enum(["pending", "resolved", "unresolved", "interrupted", "failed"]),
  sceneTitle: z.string().optional(),
  sceneId: z.string().optional(),
  threadId: z.string().min(1),
  trail: z.array(ThinkingStepSchema),
  trailElapsedMs: z.number().nonnegative(),
  artifactRef: z.string().optional(),
  inlineScene: HydratedSceneSchema.optional(),
  timestamp: z.number(),
});

const ArtifactSchema: z.ZodType<Artifact> = z.object({ scene: HydratedSceneSchema, module: z.string().min(1) });

const PersistedTurnsSchema = z.object({ turns: z.array(z.unknown()) });
const PersistedArtifactsSchema = z.object({
  artifacts: z.record(z.string(), z.unknown()),
  viewedArtifactIds: z.record(z.string(), z.literal(true)),
});

// A turn that was still resolving or playing its trail when the page went
// away can never finish: it comes back as interrupted, not as a spinner.
function settleForReload(turn: Turn): Turn {
  const inFlight = turn.status === "pending" || (turn.status === "resolved" && !turn.artifactRef && !turn.inlineScene);
  return inFlight ? { ...turn, status: "interrupted" } : turn;
}

export function turnsToPersist(turns: Turn[]): Turn[] {
  return turns.slice(-MAX_PERSISTED_TURNS).map(settleForReload);
}

/** Only artifacts a kept turn still points to, so dropped turns don't leave scenes behind. */
export function artifactsToPersist(artifacts: Record<string, Artifact>, turns: Turn[]): Record<string, Artifact> {
  const kept = new Set(turnsToPersist(turns).flatMap((turn) => (turn.artifactRef ? [turn.artifactRef] : [])));
  return Object.fromEntries(Object.entries(artifacts).filter(([id]) => kept.has(id)));
}

// One unreadable entry (a schema change since it was written) costs that
// entry, not the whole history; each rejection is logged with its reason.
function parseEach<T>(label: string, entries: [string, unknown][], schema: z.ZodType<T>): [string, T][] {
  return entries.flatMap(([key, value]) => {
    const parsed = schema.safeParse(value);
    if (parsed.success) return [[key, parsed.data] as [string, T]];
    console.error(`${label}: stored entry "${key}" rejected and dropped`, parsed.error.issues);
    return [];
  });
}

export function restoreTurns(persisted: unknown): Turn[] | undefined {
  if (persisted === undefined) return undefined;
  const parsed = PersistedTurnsSchema.safeParse(persisted);
  if (!parsed.success) {
    console.error("session: stored conversation rejected, starting empty", parsed.error.issues);
    return undefined;
  }
  const entries = parsed.data.turns.map((turn, index): [string, unknown] => [String(index), turn]);
  return parseEach("session", entries, TurnSchema).map(([, turn]) => settleForReload(turn));
}

export function restoreArtifacts(
  persisted: unknown,
): { artifacts: Record<string, Artifact>; viewedArtifactIds: Record<string, true> } | undefined {
  if (persisted === undefined) return undefined;
  const parsed = PersistedArtifactsSchema.safeParse(persisted);
  if (!parsed.success) {
    console.error("artifacts: stored artifacts rejected, starting empty", parsed.error.issues);
    return undefined;
  }
  const artifacts = Object.fromEntries(parseEach("artifacts", Object.entries(parsed.data.artifacts), ArtifactSchema));
  return { artifacts, viewedArtifactIds: parsed.data.viewedArtifactIds };
}
