import { z } from "zod";
import manifestJson from "../../scenes/manifest.json";

// scenes/manifest.json: per-scene metadata that is not part of the Scene
// contract (module, mount). Parsed once here so a malformed entry fails at
// load, loudly, instead of surfacing as undefined deep in the resolver.
const ManifestEntrySchema = z.object({
  id: z.string().min(1),
  file: z.string().min(1),
  module: z.string().min(1),
  intents: z.array(z.string().min(1)),
  // Phase 21: optional, "artifact" when omitted.
  mount: z.enum(["inline", "artifact"]).optional(),
});
export type ManifestEntry = z.infer<typeof ManifestEntrySchema>;

export const manifestEntries: readonly ManifestEntry[] = z.object({ scenes: z.array(ManifestEntrySchema) }).parse(manifestJson).scenes;
