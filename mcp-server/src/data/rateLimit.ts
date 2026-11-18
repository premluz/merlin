// Serializes calls per source with a minimum gap. CoinGecko's keyless tier
// is roughly 5-15 calls/min, so spacing requests beats bursting into a 429.
export type RateLimiter = {
  wait(source: string): Promise<void>;
};

export function createRateLimiter(minIntervalMs: number): RateLimiter {
  const nextSlot = new Map<string, number>();
  return {
    async wait(source) {
      const now = Date.now();
      const slot = Math.max(now, nextSlot.get(source) ?? 0);
      nextSlot.set(source, slot + minIntervalMs);
      if (slot > now) await new Promise<void>((resolve) => setTimeout(resolve, slot - now));
    },
  };
}

// Token bucket for keyed tiers quoted as "N calls/min": a burst up to
// `capacity` goes out immediately, then one call per refill interval.
// Debt is tracked as negative tokens so concurrent callers queue in order.
export function createTokenBucket(
  capacity: number,
  refillIntervalMs: number,
  now: () => number = Date.now,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
): RateLimiter {
  const buckets = new Map<string, { tokens: number; updatedAt: number }>();
  return {
    async wait(source) {
      const t = now();
      const bucket = buckets.get(source) ?? { tokens: capacity, updatedAt: t };
      const refilled = Math.min(capacity, bucket.tokens + (t - bucket.updatedAt) / refillIntervalMs);
      const tokens = refilled - 1;
      buckets.set(source, { tokens, updatedAt: t });
      if (tokens < 0) await sleep(Math.ceil(-tokens * refillIntervalMs));
    },
  };
}
