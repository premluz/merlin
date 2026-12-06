import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { z } from "zod";
import { GatewayError } from "./errors.ts";

export type CacheResult<T> = { value: T; storedAt: number; stale: boolean };

const STALE_SERVABLE_CODES = new Set(["rate-limited", "upstream-unavailable"]);

type Stored = { value: unknown; storedAt: number };

// Every visitor question is its own scene key, so the memory map is capped
// (least recently used goes first); an evicted entry is still on disk.
export const MEMORY_ENTRY_LIMIT = 500;

// Keys carry visitor text (a scene key holds the whole question), so the
// readable part is capped under the 255-byte filename limit and the hash of
// the full key keeps keys that sanitise to the same text apart.
const READABLE_PREFIX_LENGTH = 100;

function safeName(key: string): string {
  const readable = key.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, READABLE_PREFIX_LENGTH);
  return `${readable}-${createHash("sha256").update(key).digest("hex")}.json`;
}

// Memory first, disk second so a restarted gateway can still serve stale
// data while the upstream is down. A corrupt disk entry is a miss, logged.
export function createCache(dir: string, now: () => number = Date.now, memoryLimit = MEMORY_ENTRY_LIMIT) {
  const memory = new Map<string, Stored>();

  function remember(key: string, entry: Stored): void {
    memory.delete(key);
    memory.set(key, entry);
    const oldest = memory.keys().next();
    if (memory.size > memoryLimit && oldest.done !== true) memory.delete(oldest.value);
  }
  mkdirSync(dir, { recursive: true });

  function load<T extends z.ZodType>(key: string, schema: T): { value: z.infer<T>; storedAt: number } | null {
    const hit = memory.get(key);
    const raw = hit ?? readDisk(key);
    if (!raw) return null;
    const parsed = schema.safeParse(raw.value);
    if (!parsed.success) {
      console.error(`cache: entry "${key}" no longer matches its schema, ignoring`);
      return null;
    }
    remember(key, raw);
    return { value: parsed.data, storedAt: raw.storedAt };
  }

  function readDisk(key: string): Stored | null {
    let text: string;
    try {
      text = readFileSync(join(dir, safeName(key)), "utf-8");
    } catch (cause) {
      if (cause instanceof Error && "code" in cause && cause.code === "ENOENT") return null;
      throw cause;
    }
    try {
      const obj: unknown = JSON.parse(text);
      if (typeof obj === "object" && obj !== null && "value" in obj && "storedAt" in obj && typeof obj.storedAt === "number") {
        return { value: obj.value, storedAt: obj.storedAt };
      }
    } catch (cause) {
      console.error(`cache: unreadable entry "${key}"`, cause);
    }
    return null;
  }

  function store(key: string, value: unknown): number {
    const entry = { value, storedAt: now() };
    remember(key, entry);
    writeFileSync(join(dir, safeName(key)), JSON.stringify(entry));
    return entry.storedAt;
  }

  async function cached<T extends z.ZodType>(
    key: string,
    ttlMs: number,
    schema: T,
    fetcher: () => Promise<z.infer<T>>,
  ): Promise<CacheResult<z.infer<T>>> {
    const hit = load(key, schema);
    if (hit && now() - hit.storedAt < ttlMs) return { ...hit, stale: false };
    try {
      const value = await fetcher();
      return { value, storedAt: store(key, value), stale: false };
    } catch (cause) {
      if (hit && cause instanceof GatewayError && STALE_SERVABLE_CODES.has(cause.code)) {
        console.error(`cache: serving stale "${key}" after ${cause.code}: ${cause.message}`);
        return { ...hit, stale: true };
      }
      throw cause;
    }
  }

  // Read-only: never fetches and ignores age, so callers that must not spend
  // upstream credits (list sparklines, related-asset lookup) can use what exists.
  function peek<T extends z.ZodType>(key: string, schema: T): { value: z.infer<T>; storedAt: number } | null {
    return load(key, schema);
  }

  return { cached, peek };
}
export type Cache = ReturnType<typeof createCache>;
