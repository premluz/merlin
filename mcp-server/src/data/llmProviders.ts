import { z } from "zod";
import type { SynthesisProvider } from "../../../app/src/contracts/synthesis.ts";
import type { GatewayConfig } from "./config.ts";
import { GatewayError } from "./errors.ts";

// Phase 26: both providers are reached with plain fetch (no SDK, §5 closed
// list). Each returns the model's JSON output unvalidated; synthesis.ts owns
// the schema check, so a provider can never hand back an unchecked shape.

export const OLLAMA_SOURCE = "ollama";
export const ANTHROPIC_SOURCE = "anthropic";
export const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
export const ANTHROPIC_VERSION = "2026-10-21";
// A 32B local model on a laptop can take well over a minute on a cold load.
export const LLM_TIMEOUT_MS = 240_000;
const ANTHROPIC_MAX_TOKENS = 8_000;
// Low but non-zero: factual register, without the repetition loops greedy decoding can fall into.
const OLLAMA_TEMPERATURE = 0.2;
const DEFAULT_RETRY_AFTER_SEC = 60;

export type LlmRequest = { model: string; system: string; user: string; schema: Record<string, unknown> };
export type LlmClient = (req: LlmRequest) => Promise<unknown>;
export type LlmClients = Record<SynthesisProvider, LlmClient>;
type Fetch = typeof fetch;

const OllamaReplySchema = z.object({ message: z.object({ content: z.string() }) });
const AnthropicReplySchema = z.object({
  stop_reason: z.string().nullable(),
  content: z.array(z.object({ type: z.string(), text: z.string().optional() })),
});
const ErrorBodySchema = z.object({ error: z.union([z.string(), z.object({ message: z.string() })]) });

function reason(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

async function post(fetchImpl: Fetch, url: string, source: string, headers: Record<string, string>, body: unknown, unreachable: string): Promise<Response> {
  try {
    return await fetchImpl(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    });
  } catch (cause) {
    if (cause instanceof Error && cause.name === "TimeoutError") {
      throw new GatewayError("upstream-unavailable", `${source}: no answer within ${LLM_TIMEOUT_MS / 1000}s`, source);
    }
    throw new GatewayError("upstream-unavailable", `${source}: ${unreachable} (${reason(cause)})`, source);
  }
}

async function errorText(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const parsed = ErrorBodySchema.safeParse(JSON.parse(text));
    if (parsed.success) return typeof parsed.data.error === "string" ? parsed.data.error : parsed.data.error.message;
  } catch (cause) {
    console.error(`llm: error body was not JSON (${reason(cause)})`);
  }
  return text.slice(0, 200) || `HTTP ${res.status}`;
}

async function replyJson<S extends z.ZodType>(res: Response, schema: S, source: string): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await res.json();
  } catch (cause) {
    throw new GatewayError("invalid-upstream-shape", `${source}: reply was not JSON (${reason(cause)})`, source);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new GatewayError("invalid-upstream-shape", `${source}: unexpected reply envelope`, source);
  return parsed.data;
}

export function parseModelJson(text: string, source: string): unknown {
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new GatewayError("invalid-upstream-shape", `${source}: model output was not valid JSON (${reason(cause)})`, source);
  }
}

export function createOllamaClient(baseUrl: string, fetchImpl: Fetch = fetch): LlmClient {
  return async ({ model, system, user, schema }) => {
    const res = await post(fetchImpl, `${baseUrl}/api/chat`, OLLAMA_SOURCE, {}, {
      model,
      stream: false,
      format: schema,
      options: { temperature: OLLAMA_TEMPERATURE },
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
    }, `not reachable at ${baseUrl} — start it with \`ollama serve\``);
    if (res.status === 404) {
      throw new GatewayError("source-unconfigured", `${OLLAMA_SOURCE}: model "${model}" is not installed — run \`ollama pull ${model}\``, OLLAMA_SOURCE);
    }
    if (!res.ok) throw new GatewayError("upstream-unavailable", `${OLLAMA_SOURCE}: ${await errorText(res)}`, OLLAMA_SOURCE);
    const reply = await replyJson(res, OllamaReplySchema, OLLAMA_SOURCE);
    return parseModelJson(reply.message.content, OLLAMA_SOURCE);
  };
}

function anthropicFailure(status: number, message: string, retryAfter: string | null): GatewayError {
  const text = `${ANTHROPIC_SOURCE}: ${message}`;
  if (status === 401 || status === 403) return new GatewayError("source-unconfigured", `${ANTHROPIC_SOURCE}: API key rejected — check ANTHROPIC_API_KEY`, ANTHROPIC_SOURCE);
  if (status === 429) {
    const after = Number(retryAfter);
    return new GatewayError("rate-limited", text, ANTHROPIC_SOURCE, Number.isFinite(after) && after > 0 ? after : DEFAULT_RETRY_AFTER_SEC);
  }
  if (status === 400 || status === 404) return new GatewayError("bad-request", text, ANTHROPIC_SOURCE);
  return new GatewayError("upstream-unavailable", text, ANTHROPIC_SOURCE);
}

export function createAnthropicClient(apiKey: string | undefined, fetchImpl: Fetch = fetch): LlmClient {
  return async ({ model, system, user, schema }) => {
    if (apiKey === undefined) {
      throw new GatewayError("source-unconfigured", `${ANTHROPIC_SOURCE}: ANTHROPIC_API_KEY is not set in mcp-server/.env`, ANTHROPIC_SOURCE);
    }
    const res = await post(fetchImpl, ANTHROPIC_URL, ANTHROPIC_SOURCE, { "x-api-key": apiKey, "anthropic-version": ANTHROPIC_VERSION }, {
      model,
      max_tokens: ANTHROPIC_MAX_TOKENS,
      system,
      messages: [{ role: "user", content: user }],
      output_config: { format: { type: "json_schema", schema } },
    }, "not reachable");
    if (!res.ok) throw anthropicFailure(res.status, await errorText(res), res.headers.get("retry-after"));
    const reply = await replyJson(res, AnthropicReplySchema, ANTHROPIC_SOURCE);
    if (reply.stop_reason === "refusal") throw new GatewayError("invalid-upstream-shape", `${ANTHROPIC_SOURCE}: the model declined this request`, ANTHROPIC_SOURCE);
    if (reply.stop_reason === "max_tokens") throw new GatewayError("invalid-upstream-shape", `${ANTHROPIC_SOURCE}: output was cut off at the token limit`, ANTHROPIC_SOURCE);
    const text = reply.content.find((block) => block.type === "text")?.text;
    if (text === undefined) throw new GatewayError("invalid-upstream-shape", `${ANTHROPIC_SOURCE}: reply had no text block`, ANTHROPIC_SOURCE);
    return parseModelJson(text, ANTHROPIC_SOURCE);
  };
}

export function createLlmClients(config: GatewayConfig, fetchImpl: Fetch = fetch): LlmClients {
  return { ollama: createOllamaClient(config.ollamaUrl, fetchImpl), anthropic: createAnthropicClient(config.anthropicApiKey, fetchImpl) };
}
