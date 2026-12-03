import { DEFAULT_MODEL_BY_PROVIDER, SynthesisModelSchema, SynthesisProviderSchema } from "../../../app/src/contracts/synthesis.ts";
import { GatewayError } from "./errors.ts";
import { assertModelOffered, type HostingPolicy } from "./hosting.ts";

// The provider and model an LLM route was asked for, from its query string,
// defaulted and checked against what this gateway offers. Split out of
// routes.ts to keep that file inside the 200-line budget (2026-12-03).
export function modelChoice(url: URL, policy: HostingPolicy) {
  const provider = SynthesisProviderSchema.safeParse(url.searchParams.get("provider") ?? "openai");
  if (!provider.success) throw new GatewayError("bad-request", `provider must be one of ${SynthesisProviderSchema.options.join(", ")}`);
  const model = SynthesisModelSchema.safeParse(url.searchParams.get("model") ?? DEFAULT_MODEL_BY_PROVIDER[provider.data]);
  if (!model.success) throw new GatewayError("bad-request", "model must be 1-100 characters of letters, digits and . _ : / -");
  assertModelOffered(policy, provider.data, model.data);
  return { provider: provider.data, model: model.data };
}
