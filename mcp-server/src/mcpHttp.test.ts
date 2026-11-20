import { createServer, type Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMcpHandler } from "./mcpHttp.ts";

const TOKEN = "test-token";
let server: Server | undefined;

function buildServer(): McpServer {
  const mcp = new McpServer({ name: "test", version: "1.0.0" });
  mcp.registerTool("ping", { description: "ping" }, () => ({ content: [{ type: "text", text: "pong" }] }));
  return mcp;
}

async function start(token: string | undefined): Promise<URL> {
  const handle = createMcpHandler(buildServer, token);
  server = createServer((req, res) => void handle(req, res));
  await new Promise<void>((resolve) => server?.listen(0, resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error(`test server has no TCP address (${String(address)})`);
  return new URL(`http://127.0.0.1:${address.port}/mcp`);
}

async function connect(url: URL, headers: Record<string, string> = {}): Promise<Client> {
  const client = new Client({ name: "agent", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(url, { requestInit: { headers } }));
  return client;
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
  server = undefined;
});

describe("MCP over HTTP", () => {
  it("gives each client its own session, so a second agent can connect", async () => {
    const url = await start(undefined);
    const first = await connect(url);
    const second = await connect(url);
    expect((await first.listTools()).tools.map((t) => t.name)).toEqual(["ping"]);
    expect((await second.listTools()).tools.map((t) => t.name)).toEqual(["ping"]);
    await first.close();
    await second.close();
  });

  it("requires the bearer token when one is set", async () => {
    const url = await start(TOKEN);
    await expect(connect(url)).rejects.toThrow();
    await expect(connect(url, { authorization: "Bearer wrong-token" })).rejects.toThrow();
    const client = await connect(url, { authorization: `Bearer ${TOKEN}` });
    expect((await client.listTools()).tools).toHaveLength(1);
    await client.close();
  });
});
