import { describe, expect, it } from "vitest";
import { ANTHROPIC_URL, ANTHROPIC_VERSION, OPENAI_URL, createAnthropicClient, createOllamaClient, createOpenAiClient, type LlmRequest } from "./llmProviders.ts";

const REQ: LlmRequest = { model: "m", system: "sys", user: "usr", schema: { type: "object" } };

type Captured = { url: string; init: RequestInit | undefined };

function stubFetch(respond: () => Response | Promise<Response>, seen: Captured[] = []): typeof fetch {
  return async (input, init) => {
    seen.push({ url: String(input), init });
    return respond();
  };
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

function sentBody(seen: Captured[]): unknown {
  const body = seen[0]?.init?.body;
  return typeof body === "string" ? JSON.parse(body) : undefined;
}

describe("ollama client", () => {
  it("sends the schema as format and parses the model's JSON content", async () => {
    const seen: Captured[] = [];
    const client = createOllamaClient("http://o.test", stubFetch(() => json({ message: { content: '{"a":1}' } }), seen));
    await expect(client(REQ)).resolves.toEqual({ a: 1 });
    expect(seen[0]?.url).toBe("http://o.test/api/chat");
    expect(sentBody(seen)).toMatchObject({ model: "m", stream: false, format: { type: "object" } });
  });

  it("maps a missing model, an unreachable server and non-JSON output", async () => {
    const missing = createOllamaClient("http://o.test", stubFetch(() => json({ error: "model 'm' not found" }, 404)));
    await expect(missing(REQ)).rejects.toMatchObject({ code: "source-unconfigured", message: expect.stringContaining("ollama pull m") });
    const down = createOllamaClient("http://o.test", stubFetch(() => { throw new TypeError("fetch failed"); }));
    await expect(down(REQ)).rejects.toMatchObject({ code: "upstream-unavailable", message: expect.stringContaining("ollama serve") });
    const prose = createOllamaClient("http://o.test", stubFetch(() => json({ message: { content: "Sure! Here you go" } })));
    await expect(prose(REQ)).rejects.toMatchObject({ code: "invalid-upstream-shape" });
  });
});

describe("anthropic client", () => {
  const reply = (text: string, stop = "end_turn") => json({ stop_reason: stop, content: [{ type: "thinking" }, { type: "text", text }] });

  it("never calls out without a key", async () => {
    const seen: Captured[] = [];
    await expect(createAnthropicClient(undefined, stubFetch(() => reply("{}"), seen))(REQ)).rejects.toMatchObject({ code: "source-unconfigured" });
    expect(seen).toHaveLength(0);
  });

  it("sends structured-output config with the key headers and reads the text block", async () => {
    const seen: Captured[] = [];
    const client = createAnthropicClient("sk-test", stubFetch(() => reply('{"ok":true}'), seen));
    await expect(client(REQ)).resolves.toEqual({ ok: true });
    expect(seen[0]?.url).toBe(ANTHROPIC_URL);
    expect(seen[0]?.init?.headers).toMatchObject({ "x-api-key": "sk-test", "anthropic-version": ANTHROPIC_VERSION });
    expect(sentBody(seen)).toMatchObject({ model: "m", system: "sys", output_config: { format: { type: "json_schema", schema: { type: "object" } } } });
  });

  it.each([
    [401, "source-unconfigured"],
    [400, "bad-request"],
    [529, "upstream-unavailable"],
  ])("maps HTTP %i to %s", async (status, code) => {
    const client = createAnthropicClient("sk-test", stubFetch(() => json({ error: { message: "nope" } }, status)));
    await expect(client(REQ)).rejects.toMatchObject({ code });
  });

  it("carries Retry-After on 429 and rejects refusals and truncation", async () => {
    const limited = createAnthropicClient("sk-test", stubFetch(() => json({ error: { message: "slow" } }, 429, { "retry-after": "9" })));
    await expect(limited(REQ)).rejects.toMatchObject({ code: "rate-limited", retryAfterSec: 9 });
    await expect(createAnthropicClient("k", stubFetch(() => reply("", "refusal")))(REQ)).rejects.toMatchObject({ message: expect.stringContaining("declined") });
    await expect(createAnthropicClient("k", stubFetch(() => reply("{", "max_tokens")))(REQ)).rejects.toMatchObject({ message: expect.stringContaining("cut off") });
  });
});

describe("openai client", () => {
  const reply = (content: string | null, finish = "stop", refusal: string | null = null) =>
    json({ choices: [{ finish_reason: finish, message: { content, refusal } }] });

  it("never calls out without a key", async () => {
    const seen: Captured[] = [];
    await expect(createOpenAiClient(undefined, stubFetch(() => reply("{}"), seen))(REQ)).rejects.toMatchObject({ code: "source-unconfigured" });
    expect(seen).toHaveLength(0);
  });

  it("sends a bearer key and json_schema response format, and parses the content", async () => {
    const seen: Captured[] = [];
    await expect(createOpenAiClient("sk-test", stubFetch(() => reply('{"ok":true}'), seen))(REQ)).resolves.toEqual({ ok: true });
    expect(seen[0]?.url).toBe(OPENAI_URL);
    expect(seen[0]?.init?.headers).toMatchObject({ authorization: "Bearer sk-test" });
    expect(sentBody(seen)).toMatchObject({ model: "m", response_format: { type: "json_schema", json_schema: { schema: { type: "object" } } } });
  });

  it("maps 401 to a key error naming AI_KEY, and rejects refusals and truncation", async () => {
    await expect(createOpenAiClient("k", stubFetch(() => json({ error: { message: "bad key" } }, 401)))(REQ)).rejects.toMatchObject({ code: "source-unconfigured", message: expect.stringContaining("AI_KEY") });
    await expect(createOpenAiClient("k", stubFetch(() => reply(null, "stop", "no")))(REQ)).rejects.toMatchObject({ message: expect.stringContaining("declined") });
    await expect(createOpenAiClient("k", stubFetch(() => reply("{", "length")))(REQ)).rejects.toMatchObject({ message: expect.stringContaining("cut off") });
  });
});
