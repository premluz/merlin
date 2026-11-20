import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";

// Phase 29: the hosted gateway serves the built app itself, so the page, /data
// and /events share one origin. The app routes by hash, so every page is index.html.

const INDEX = "index.html";
// Vite fingerprints everything under assets/, so those files never change in place.
const HASHED_DIR = `assets${sep}`;
const IMMUTABLE = "public, max-age=31536000, immutable";
const REVALIDATE = "no-cache";

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function isMissing(cause: unknown): boolean {
  return cause instanceof Error && "code" in cause && (cause.code === "ENOENT" || cause.code === "EISDIR");
}

// Normalising the absolute pathname pins any ".." at the root, so the result
// always stays inside it; null for malformed encoding or a NUL byte.
export function safeRelativePath(pathname: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const relative = normalize(decoded).replace(/^[/\\]+/, "");
  if (decoded.includes("\0")) return null;
  return relative === "" ? INDEX : relative;
}

// Narrow views of node:http's request/response, so tests can pass structural stubs.
export interface StaticRequest { method?: string | undefined }
export interface StaticResponse {
  writeHead(status: number, headers?: Record<string, string>): StaticResponse;
  end(body?: Buffer | string): unknown;
}

export function createStaticHandler(root: string) {
  return async function serveStatic(req: StaticRequest, res: StaticResponse, url: URL): Promise<boolean> {
    if (req.method !== "GET" && req.method !== "HEAD") return false;
    const relative = safeRelativePath(url.pathname);
    if (relative === null) {
      res.writeHead(400).end("Bad path");
      return true;
    }
    const file = extname(relative) === "" ? INDEX : relative;
    let body: Buffer;
    try {
      body = await readFile(join(root, file));
    } catch (cause) {
      if (!isMissing(cause)) throw cause;
      res.writeHead(404).end("Not found");
      return true;
    }
    const type = CONTENT_TYPES[extname(file)] ?? "application/octet-stream";
    const cache = file.startsWith(HASHED_DIR) ? IMMUTABLE : REVALIDATE;
    res.writeHead(200, { "Content-Type": type, "Cache-Control": cache, "Content-Length": String(body.length) });
    res.end(req.method === "HEAD" ? undefined : body);
    return true;
  };
}
