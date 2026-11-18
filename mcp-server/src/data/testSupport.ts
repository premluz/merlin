import type { createDataHandler, DataResponse } from "./routes.ts";

export async function call(handler: ReturnType<typeof createDataHandler>, path: string) {
  const out = { status: 0, body: "", headers: {} as Record<string, unknown> };
  const res: DataResponse = {
    writeHead(status, headers) {
      out.status = status;
      out.headers = headers;
    },
    end(body) {
      out.body = body ?? "";
    },
  };
  const handled = await handler({ method: "GET" }, res, new URL(path, "http://x"));
  return { handled, ...out, json: out.body ? JSON.parse(out.body) : null };
}
