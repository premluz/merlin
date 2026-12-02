import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "./ErrorBoundary";

// No DOM renderer in this suite (node environment): the boundary's contract
// is exercised through its React lifecycle methods directly.
describe("ErrorBoundary", () => {
  afterEach(() => vi.restoreAllMocks());

  it("turns a thrown value into an Error for the fallback", () => {
    expect(ErrorBoundary.getDerivedStateFromError("boom").error?.message).toBe("boom");
    const error = new Error("x");
    expect(ErrorBoundary.getDerivedStateFromError(error).error).toBe(error);
  });

  it("logs every catch with its label and component stack", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const boundary = new ErrorBoundary({ label: "page:portfolio", fallback: () => null, children: null });
    boundary.componentDidCatch(new Error("x"), { componentStack: "\n at Page" });
    expect(log).toHaveBeenCalledWith("ErrorBoundary(page:portfolio): render failed", expect.any(Error), "\n at Page");
  });

  it("clears the error when the reset key changes, and only then", () => {
    const props = { label: "page", fallback: () => null, children: null };
    const failed = { error: new Error("x"), resetKey: "portfolio" };
    expect(ErrorBoundary.getDerivedStateFromProps({ ...props, resetKey: "portfolio" }, failed)).toBeNull();
    expect(ErrorBoundary.getDerivedStateFromProps({ ...props, resetKey: "settings" }, failed)).toEqual({ error: null, resetKey: "settings" });
  });
});
