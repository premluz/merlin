import { describe, expect, it } from "vitest";
import { createTokenBucket } from "./rateLimit.ts";

const CAPACITY = 3;
const INTERVAL_MS = 1_000;

function harness() {
  const clock = { now: 0 };
  const sleeps: number[] = [];
  const limiter = createTokenBucket(CAPACITY, INTERVAL_MS, () => clock.now, async (ms) => {
    sleeps.push(ms);
  });
  return { clock, sleeps, limiter };
}

describe("createTokenBucket", () => {
  it("bursts up to capacity, then spaces calls one interval apart", async () => {
    const { sleeps, limiter } = harness();
    for (let i = 0; i < CAPACITY + 2; i += 1) await limiter.wait("src");
    expect(sleeps).toEqual([INTERVAL_MS, 2 * INTERVAL_MS]);
  });

  it("refills with elapsed time and tracks sources independently", async () => {
    const { clock, sleeps, limiter } = harness();
    for (let i = 0; i < CAPACITY; i += 1) await limiter.wait("a");
    clock.now = 2 * INTERVAL_MS;
    await limiter.wait("a");
    await limiter.wait("a");
    await limiter.wait("b");
    expect(sleeps).toEqual([]);
    await limiter.wait("a");
    expect(sleeps).toEqual([INTERVAL_MS]);
  });
});
