import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HydratedScene } from "../../contracts/scene";
import { useDataModeStore } from "../stores/dataModeStore";
import { createActiveResolver } from "./activeResolver";

const AUTHORED_INTENT = "show me tokenized assets yielding above 6%";
const FUZZY_PREPARED = "tokenized assets yielding above six percent please";

const GENERATED: HydratedScene = {
  id: "generated-abc",
  title: "Bitcoin today",
  intents: ["how is bitcoin doing"],
  thinking: [{ id: "plan", kind: "plan", label: "Planned the screen with openai gpt-5-nano", durationMs: 2000 }],
  data: {},
  layout: { id: "root", type: "scene-grid", children: [{ id: "intro", type: "text-block", props: { text: "Bitcoin." } }] },
};

const envelope = (data: unknown) => ({ data, asOf: "2026-11-19T10:00:00.000Z", source: "scene", stale: false });
const errorBody = (code: string) => ({ error: { code, message: `gateway said ${code}` } });

function stubFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async (_url: string) => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("createActiveResolver", () => {
  beforeEach(() => useDataModeStore.setState({ dataMode: "live" }));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses only prepared scenes in demo mode", async () => {
    useDataModeStore.setState({ dataMode: "demo" });
    const fetchMock = stubFetch(200, envelope(GENERATED));
    expect(await createActiveResolver().resolve(FUZZY_PREPARED)).not.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("generates in live mode with the Settings model", async () => {
    const fetchMock = stubFetch(200, envelope(GENERATED));
    const resolved = await createActiveResolver().resolve("how is bitcoin doing");
    expect(resolved).toEqual({ scene: GENERATED, mount: "artifact" });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/scene?q=how%20is%20bitcoin%20doing&provider=openai&model=gpt-5-nano");
  });

  it("keeps an exact authored intent on its prepared scene, without calling the model", async () => {
    const fetchMock = stubFetch(200, envelope(GENERATED));
    const resolved = await createActiveResolver().resolve(AUTHORED_INTENT);
    expect(resolved?.scene.id).not.toBe(GENERATED.id);
    expect(resolved?.scene.thinking[0]?.id).not.toBe("fallback-note");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("falls back to a prepared scene, labelled as such, when generation is unavailable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    stubFetch(502, errorBody("upstream-unavailable"));
    const resolved = await createActiveResolver().resolve(FUZZY_PREPARED);
    expect(resolved?.scene.thinking[0]).toMatchObject({ id: "fallback-note", label: expect.stringContaining("unavailable") });
  });

  it("is an honest non-match when the model has no answer and no prepared scene fits", async () => {
    stubFetch(404, errorBody("not-found"));
    expect(await createActiveResolver().resolve("write me a poem about the sea")).toBeNull();
  });
});
