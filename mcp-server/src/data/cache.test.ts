import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createCache } from "./cache.ts";

const Schema = z.object({ n: z.number() });
const DAY_MS = 86_400_000;

describe("cache.peek", () => {
  it("returns null on a miss and never invokes a fetcher", () => {
    expect(createCache(mkdtempSync(join(tmpdir(), "gw-peek-"))).peek("absent", Schema)).toBeNull();
  });

  it("returns an expired entry regardless of age, from memory and from disk", async () => {
    const dir = mkdtempSync(join(tmpdir(), "gw-peek-"));
    let clock = 1_000;
    const cache = createCache(dir, () => clock);
    await cache.cached("k", 10, Schema, async () => ({ n: 7 }));
    clock += DAY_MS;
    expect(cache.peek("k", Schema)).toEqual({ value: { n: 7 }, storedAt: 1_000 });
    expect(createCache(dir).peek("k", Schema)?.value).toEqual({ n: 7 });
  });

  it("treats an entry that no longer matches the schema as a miss", async () => {
    const cache = createCache(mkdtempSync(join(tmpdir(), "gw-peek-")));
    await cache.cached("k", 10, Schema, async () => ({ n: 1 }));
    expect(cache.peek("k", z.object({ n: z.string() }))).toBeNull();
  });
});
