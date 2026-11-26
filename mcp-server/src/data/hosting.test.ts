import { describe, expect, it } from "vitest";
import { ConfigError, SOURCE_READY, type SourceStatuses } from "./config.ts";
import { assertModelOffered, costUsd, hostedSources, loadHosting } from "./hosting.ts";
import { createDataHandler, type DataResponse } from "./routes.ts";
import { bitcoinDeps, call, fakeLlm } from "./testSupport.ts";
import { createVisitorLimit } from "./visitorLimit.ts";

const HOSTED = { hosted: true as const, mcpToken: "t" };
const READY: SourceStatuses = { openai: SOURCE_READY, ollama: SOURCE_READY, anthropic: SOURCE_READY, coingecko: SOURCE_READY };

async function hostedCall(handler: ReturnType<typeof createDataHandler>, path: string, ip: string) {
  const out = { status: 0, body: "" };
  const res: DataResponse = {
    writeHead: (status) => void (out.status = status),
    end: (body) => void (out.body = typeof body === "string" ? body : ""),
  };
  await handler({ method: "GET", headers: { "fly-client-ip": ip } }, res, new URL(path, "http://x"));
  return { status: out.status, json: JSON.parse(out.body) };
}

describe("hosting policy", () => {
  it("is off unless MERLIN_HOSTED=1, and hosted mode refuses to start without MCP_TOKEN", () => {
    expect(loadHosting({})).toEqual({ hosted: false });
    expect(loadHosting({ MERLIN_HOSTED: "1", MCP_TOKEN: " secret " })).toEqual({ hosted: true, mcpToken: "secret" });
    expect(() => loadHosting({ MERLIN_HOSTED: "1" })).toThrow(ConfigError);
  });

  it("offers only priced models when hosted and everything locally", () => {
    expect(() => assertModelOffered(HOSTED, "openai", "gpt-5-nano")).not.toThrow();
    expect(() => assertModelOffered(HOSTED, "openai", "gpt-5-pro")).toThrow(/not offered on the hosted gateway; available: openai\/gpt-5-nano/);
    expect(() => assertModelOffered(HOSTED, "ollama", "qwen2.5:32b")).toThrow(/not offered/);
    expect(() => assertModelOffered({ hosted: false }, "ollama", "qwen2.5:32b")).not.toThrow();
  });

  it("reports providers without a priced model as unconfigured when hosted", () => {
    expect(hostedSources(READY, HOSTED)).toEqual({ ...READY, ollama: "unconfigured", anthropic: "unconfigured" });
    expect(hostedSources(READY, { hosted: false })).toEqual(READY);
  });

  it("prices tokens per million", () => {
    expect(costUsd({ inputPerMTok: 0.05, outputPerMTok: 0.4 }, 2_000_000, 1_000_000)).toBeCloseTo(0.5);
  });
});

describe("hosted data routes", () => {
  it("rejects an unpriced model before any model call and reports hosted in /health", async () => {
    const llm = fakeLlm({});
    const handler = createDataHandler(bitcoinDeps([], llm.clients), HOSTED, createVisitorLimit(5, 60_000));
    const r = await hostedCall(handler, "/data/synthesis/bitcoin?provider=ollama&model=qwen2.5:32b", "1.1.1.1");
    expect(r.status).toBe(400);
    expect(llm.calls).toHaveLength(0);
    expect((await hostedCall(handler, "/data/health", "1.1.1.1")).json.hosted).toBe(true);
    expect((await call(createDataHandler(bitcoinDeps([])), "/data/health")).json.hosted).toBe(false);
  });

  it("limits model routes per visitor but not the data routes", async () => {
    const handler = createDataHandler(bitcoinDeps([], fakeLlm({}).clients), HOSTED, createVisitorLimit(1, 60_000));
    const path = "/data/scene?q=bitcoin&provider=openai&model=gpt-5-nano";
    expect((await hostedCall(handler, path, "2.2.2.2")).status).not.toBe(429);
    const second = await hostedCall(handler, path, "2.2.2.2");
    expect(second.status).toBe(429);
    expect(second.json.error.retryAfterSec).toBeGreaterThan(0);
    expect((await hostedCall(handler, path, "3.3.3.3")).status).not.toBe(429);
    expect((await hostedCall(handler, "/data/health", "2.2.2.2")).status).toBe(200);
  });
});
