import { afterEach, describe, expect, it, vi } from "vitest";
import { createTwelveDataClient } from "./twelveData.ts";

const KEY = "test-key-never-real";
const limiter = { wait: async () => undefined };
const body = (payload: unknown) => vi.stubGlobal("fetch", async () => new Response(JSON.stringify(payload), { status: 200 }));

afterEach(() => vi.unstubAllGlobals());

describe("twelve data in-body errors", () => {
  it.each([
    [429, "rate-limited"],
    [401, "source-unconfigured"],
    [403, "source-unconfigured"],
    [400, "upstream-unavailable"],
  ])("maps code %i to %s", async (code, expected) => {
    body({ status: "error", code, message: `upstream said ${KEY}` });
    const err = await createTwelveDataClient(limiter, KEY).dailySeries("AAPL").catch((e: unknown) => e);
    expect(err).toMatchObject({ code: expected });
    if (code === 401 || code === 403) expect(String(err instanceof Error ? err.message : err)).not.toContain(KEY);
  });

  it("sends the key as a header, never in the URL", async () => {
    const seen: { url: string; auth: string | null }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: { headers: Record<string, string> }) => {
      seen.push({ url, auth: init.headers["Authorization"] ?? null });
      return new Response(JSON.stringify({ status: "ok", values: [] }), { status: 200 });
    });
    await createTwelveDataClient(limiter, KEY).dailySeries("AAPL");
    expect(seen[0]?.url).not.toContain(KEY);
    expect(seen[0]?.auth).toBe(`apikey ${KEY}`);
  });
});
