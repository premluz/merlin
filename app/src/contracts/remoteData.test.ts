import { describe, expect, it } from "vitest";
import { empty, failed, loading, ready } from "./remoteData";

describe("RemoteData constructors", () => {
  it("builds each variant with its discriminant", () => {
    expect(loading()).toEqual({ status: "loading" });
    expect(empty("none")).toEqual({ status: "empty", reason: "none" });
    expect(failed("E", "boom", true)).toEqual({ status: "error", code: "E", message: "boom", retryable: true });
  });

  it("defaults ready to fresh and carries the stale flag when set", () => {
    expect(ready(1, "2026-11-18T00:00:00Z")).toEqual({ status: "ready", data: 1, stale: false, asOf: "2026-11-18T00:00:00Z" });
    expect(ready(1, "2026-11-18T00:00:00Z", true)).toMatchObject({ stale: true });
  });
});
