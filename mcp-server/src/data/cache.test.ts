import { mkdtempSync, rmSync } from "node:fs";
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

  it("stores a key longer than a filename allows, and reads it back from disk", async () => {
    const dir = mkdtempSync(join(tmpdir(), "gw-peek-"));
    const key = `scene-${"why is the market down ".repeat(13)}`;
    await createCache(dir).cached(key, 10, Schema, async () => ({ n: 3 }));
    expect(createCache(dir).peek(key, Schema)?.value).toEqual({ n: 3 });
  });

  it("keeps keys that differ only in non-Latin characters apart on disk", async () => {
    const dir = mkdtempSync(join(tmpdir(), "gw-peek-"));
    await createCache(dir).cached("scene-比特币 价格", 10, Schema, async () => ({ n: 1 }));
    await createCache(dir).cached("scene-以太坊 价格", 10, Schema, async () => ({ n: 2 }));
    expect(createCache(dir).peek("scene-比特币 价格", Schema)?.value).toEqual({ n: 1 });
    expect(createCache(dir).peek("scene-以太坊 价格", Schema)?.value).toEqual({ n: 2 });
  });

  it("evicts the least recently used entry from memory past its limit, keeping it on disk", async () => {
    const dir = mkdtempSync(join(tmpdir(), "gw-peek-"));
    const cache = createCache(dir, Date.now, 2);
    await cache.cached("a", DAY_MS, Schema, async () => ({ n: 1 }));
    await cache.cached("b", DAY_MS, Schema, async () => ({ n: 2 }));
    cache.peek("a", Schema);
    await cache.cached("c", DAY_MS, Schema, async () => ({ n: 3 }));
    expect(createCache(dir).peek("b", Schema)?.value).toEqual({ n: 2 });
    // With the disk copy gone, only what memory still holds can be served.
    rmSync(dir, { recursive: true });
    expect(cache.peek("a", Schema)?.value).toEqual({ n: 1 });
    expect(cache.peek("c", Schema)?.value).toEqual({ n: 3 });
    expect(cache.peek("b", Schema)).toBeNull();
  });

  it("treats an entry that no longer matches the schema as a miss", async () => {
    const cache = createCache(mkdtempSync(join(tmpdir(), "gw-peek-")));
    await cache.cached("k", 10, Schema, async () => ({ n: 1 }));
    expect(cache.peek("k", z.object({ n: z.string() }))).toBeNull();
  });
});
