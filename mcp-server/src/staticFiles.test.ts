import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createStaticHandler, safeRelativePath, type StaticResponse } from "./staticFiles.ts";

function root(): string {
  const dir = mkdtempSync(join(tmpdir(), "merlin-static-"));
  mkdirSync(join(dir, "assets"));
  writeFileSync(join(dir, "index.html"), "<!doctype html>app");
  writeFileSync(join(dir, "assets", "main-abc.js"), "js");
  return dir;
}

async function get(serve: ReturnType<typeof createStaticHandler>, path: string) {
  const out = { status: 0, headers: {} as Record<string, string>, body: "" };
  const res: StaticResponse = {
    writeHead(status, headers) {
      out.status = status;
      out.headers = headers ?? {};
      return this;
    },
    end(body) {
      out.body = body === undefined ? "" : body.toString();
    },
  };
  const handled = await serve({ method: "GET" }, res, new URL(path, "http://x"));
  return { handled, ...out };
}

describe("static app serving", () => {
  it("serves index.html for / and extensionless paths, hashed assets as immutable", async () => {
    const serve = createStaticHandler(root());
    const index = await get(serve, "/");
    expect(index).toMatchObject({ status: 200, body: "<!doctype html>app" });
    expect(index.headers["Cache-Control"]).toBe("no-cache");
    expect((await get(serve, "/settings")).body).toBe("<!doctype html>app");
    const asset = await get(serve, "/assets/main-abc.js");
    expect(asset.headers["Content-Type"]).toContain("text/javascript");
    expect(asset.headers["Cache-Control"]).toContain("immutable");
    expect((await get(serve, "/assets/missing.js")).status).toBe(404);
  });

  it("keeps every path inside the root", async () => {
    expect(safeRelativePath("/../etc/passwd")).toBe(join("etc", "passwd"));
    expect(safeRelativePath("/%2e%2e/%2e%2e/etc/passwd")).toBe(join("etc", "passwd"));
    expect(safeRelativePath("/%E0%A4%A")).toBeNull();
    expect(safeRelativePath("/a%00.js")).toBeNull();
    expect(safeRelativePath("/assets/a.js")).toBe(join("assets", "a.js"));
    expect((await get(createStaticHandler(root()), "/%E0%A4%A.js")).status).toBe(400);
  });
});
