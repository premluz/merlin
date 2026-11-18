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
