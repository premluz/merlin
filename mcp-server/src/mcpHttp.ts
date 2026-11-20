import { randomUUID, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";

// Phase 29: one transport (and one McpServer) per MCP session, so more than one
// external agent can connect over a process's lifetime. When hosted, /mcp needs
// the bearer token: push_scene reaches every visitor's open page.

const SESSION_HEADER = "mcp-session-id";
const BEARER = "Bearer ";

function tokenMatches(header: string | undefined, token: string): boolean {
  if (header === undefined || !header.startsWith(BEARER)) return false;
  const given = Buffer.from(header.slice(BEARER.length));
  const expected = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  return chunks.length > 0 ? JSON.parse(Buffer.concat(chunks).toString("utf-8")) : undefined;
}

function rpcError(res: ServerResponse, status: number, message: string): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32000, message }, id: null }));
}

export function createMcpHandler(buildServer: () => McpServer, token: string | undefined) {
  const sessions = new Map<string, StreamableHTTPServerTransport>();

  return async function handleMcp(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (token !== undefined && !tokenMatches(req.headers.authorization, token)) {
      rpcError(res, 401, "Missing or wrong bearer token for /mcp");
      return;
    }
    const sessionHeader = req.headers[SESSION_HEADER];
    const sessionId = typeof sessionHeader === "string" ? sessionHeader : undefined;
    let body: unknown;
    try {
      body = req.method === "POST" ? await readJsonBody(req) : undefined;
    } catch (cause) {
      rpcError(res, 400, `Request body is not JSON (${cause instanceof Error ? cause.message : String(cause)})`);
      return;
    }
    const existing = sessionId === undefined ? undefined : sessions.get(sessionId);
    if (existing !== undefined) {
      await existing.handleRequest(req, res, body);
      return;
    }
    if (sessionId !== undefined || !isInitializeRequest(body)) {
      rpcError(res, 400, sessionId === undefined ? "No session: start with an initialize request" : `Unknown session ${sessionId}`);
      return;
    }
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      onsessioninitialized: (id) => void sessions.set(id, transport),
    });
    transport.onclose = () => {
      if (transport.sessionId !== undefined) sessions.delete(transport.sessionId);
    };
    await buildServer().connect(transport);
    await transport.handleRequest(req, res, body);
  };
}
