import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { z } from "zod";
import { GatewayError } from "./errors.ts";

export type CacheResult<T> = { value: T; storedAt: number; stale: boolean };

const STALE_SERVABLE_CODES = new Set(["rate-limited", "upstream-unavailable"]);

type Stored = { value: unknown; storedAt: number };

function safeName(key: string): string {
  return `${key.replace(/[^a-zA-Z0-9._-]/g, "_")}.json`;
}

// Memory first, disk second so a restarted gateway can still serve stale
// data while the upstream is down. A corrupt disk entry is a miss, logged.
export function createCache(dir: string, now: () => number = Date.now) {
  const memory = new Map<string, Stored>();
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
    memory.set(key, raw);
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
    memory.set(key, entry);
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
