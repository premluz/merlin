import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { fetchGateway } from "./fetchGateway";
import { GATEWAY_UNREACHABLE_MESSAGE } from "./gatewayRequest";

const RowsSchema = z.array(z.object({ id: z.string() }));
const REASON = "nothing here";
const envelope = (data: unknown, stale = false) => ({ data, asOf: "2026-11-18T10:00:00.000Z", source: "coingecko", stale });

function stubFetch(status: number, body: unknown) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
}
const run = (signal = new AbortController().signal) => fetchGateway("/assets", RowsSchema, signal, REASON);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("fetchGateway", () => {
  it("returns ready with asOf", async () => {
    stubFetch(200, envelope([{ id: "a" }]));
    expect(await run()).toEqual({ status: "ready", data: [{ id: "a" }], stale: false, asOf: "2026-11-18T10:00:00.000Z" });
  });

  it("carries stale through", async () => {
    stubFetch(200, envelope([{ id: "a" }], true));
    expect(await run()).toMatchObject({ status: "ready", stale: true });
  });

  it("maps an empty array to empty", async () => {
    stubFetch(200, envelope([]));
    expect(await run()).toEqual({ status: "empty", reason: REASON });
  });

  it("maps a retryable error envelope and surfaces retryAfterSec", async () => {
    stubFetch(429, { error: { code: "rate-limited", message: "Slow down", retryAfterSec: 30 } });
    const result = await run();
    expect(result).toMatchObject({ status: "error", code: "rate-limited", retryable: true });
    expect(result !== null && result.status === "error" && result.message).toContain("30s");
  });

  it("maps a non-retryable error envelope", async () => {
    stubFetch(404, { error: { code: "not-found", message: "No such asset" } });
    expect(await run()).toEqual({ status: "error", code: "not-found", message: "No such asset", retryable: false });
  });

  it("fails non-retryably on schema mismatch, naming the path", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    stubFetch(200, envelope([{ id: 7 }]));
    const result = await run();
    expect(result).toMatchObject({ status: "error", retryable: false });
    expect(result !== null && result.status === "error" && result.message).toContain("data.0.id");
    expect(log).toHaveBeenCalled();
  });

  it("maps a network failure to a retryable unreachable error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    expect(await run()).toEqual({ status: "error", code: "upstream-unavailable", message: GATEWAY_UNREACHABLE_MESSAGE, retryable: true });
  });

  it("returns null on abort", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new DOMException("aborted", "AbortError"); }));
    const controller = new AbortController();
    controller.abort();
    expect(await run(controller.signal)).toBeNull();
  });
});
