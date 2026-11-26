import { describe, expect, it } from "vitest";
import { GatewayError } from "./errors.ts";
import { createFaviconHandler, parseFaviconDomain } from "./favicon.ts";
import type { DataResponse } from "./routes.ts";

const PNG = new Uint8Array([137, 80, 78, 71]);
const image = (body: BodyInit = PNG, type = "image/png", status = 200) => new Response(body, { status, headers: { "content-type": type } });

function serve(handler: ReturnType<typeof createFaviconHandler>, domain: string, beforeUpstream?: () => void) {
  const out = { status: 0, headers: {} as Record<string, string>, body: undefined as string | Uint8Array | undefined };
  const res: DataResponse = {
    writeHead(status, headers) {
      out.status = status;
      out.headers = headers;
    },
    end(body) {
      out.body = body;
    },
  };
  return handler(new URL(`http://x/data/favicon?domain=${encodeURIComponent(domain)}`), res, beforeUpstream).then(() => out);
}

describe("parseFaviconDomain", () => {
  it.each(["reuters.com", "WWW.CNBC.com", "finance.yahoo.com", "a-b.co.uk"])("accepts %s", (domain) => {
    expect(parseFaviconDomain(domain)).toBe(domain.toLowerCase());
  });
  it.each(["", "localhost", "127.0.0.1", "[::1]", "10.0.0.1", "intranet", "a.local", "evil.com/x", "a b.com", "x.com?y=1", "-a.com", "a".repeat(64) + ".com", `${"a.".repeat(130)}com`])("rejects %j", (domain) => {
    expect(() => parseFaviconDomain(domain)).toThrow(GatewayError);
  });
  it("rejects a missing parameter", () => expect(() => parseFaviconDomain(null)).toThrow("public hostname"));
});

describe("favicon route", () => {
  it("returns the bytes with a long Cache-Control and reads the upstream once", async () => {
    const urls: string[] = [];
    const handler = createFaviconHandler(async (url) => (urls.push(url), image()));
    const first = await serve(handler, "reuters.com");
    const second = await serve(handler, "reuters.com");
    expect(first.status).toBe(200);
    expect(first.headers["Content-Type"]).toBe("image/png");
    expect(first.headers["Cache-Control"]).toContain("max-age=604800");
    expect(first.body).toEqual(PNG);
    expect(second.body).toEqual(PNG);
    expect(urls).toEqual(["https://www.google.com/s2/favicons?domain=reuters.com&sz=64"]);
  });

  it("refetches once the TTL has passed", async () => {
    let calls = 0;
    let clock = 0;
    const handler = createFaviconHandler(async () => (calls++, image()), () => clock);
    await serve(handler, "cnbc.com");
    clock = 24 * 60 * 60 * 1000 + 1;
    await serve(handler, "cnbc.com");
    expect(calls).toBe(2);
  });

  it("rejects non-image and svg upstream responses without caching them", async () => {
    let calls = 0;
    const html = createFaviconHandler(async () => (calls++, image(PNG, "text/html")));
    await expect(serve(html, "a.com")).rejects.toThrow("not a bitmap");
    await expect(serve(html, "a.com")).rejects.toThrow("not a bitmap");
    expect(calls).toBe(2);
    const svg = createFaviconHandler(async () => image(PNG, "image/svg+xml"));
    await expect(serve(svg, "a.com")).rejects.toThrow("not a bitmap");
  });

  it("rejects an oversize body, declared or streamed", async () => {
    const big = new Uint8Array(70 * 1024);
    const streamed = createFaviconHandler(async () => image(big));
    await expect(serve(streamed, "a.com")).rejects.toThrow("larger than");
    const declared = createFaviconHandler(async () => new Response(PNG, { headers: { "content-type": "image/png", "content-length": "999999" } }));
    await expect(serve(declared, "a.com")).rejects.toThrow("larger than");
  });

  it("maps upstream failures to gateway errors", async () => {
    const missing = createFaviconHandler(async () => image(PNG, "image/png", 404));
    await expect(serve(missing, "a.com")).rejects.toMatchObject({ code: "not-found" });
    const down = createFaviconHandler(async () => {
      throw new Error("offline");
    });
    await expect(serve(down, "a.com")).rejects.toMatchObject({ code: "upstream-unavailable" });
  });

  it("never contacts the upstream for an invalid domain", async () => {
    let calls = 0;
    const handler = createFaviconHandler(async () => (calls++, image()));
    await expect(serve(handler, "127.0.0.1")).rejects.toMatchObject({ code: "bad-request" });
    expect(calls).toBe(0);
  });
});

describe("favicon upstream sharing and limit", () => {
  it("shares one upstream fetch between concurrent misses for a domain", async () => {
    let calls = 0;
    const handler = createFaviconHandler(async () => (calls++, image()));
    const [a, b] = await Promise.all([serve(handler, "ft.com"), serve(handler, "ft.com")]);
    expect(calls).toBe(1);
    expect([a.status, b.status]).toEqual([200, 200]);
  });

  it("charges the visitor limit on a cache miss only, and a refusal skips the upstream", async () => {
    let calls = 0;
    let charged = 0;
    const handler = createFaviconHandler(async () => (calls++, image()));
    await serve(handler, "wsj.com", () => charged++);
    await serve(handler, "wsj.com", () => charged++);
    expect(charged).toBe(1);
    const refuse = () => {
      throw new GatewayError("rate-limited", "Too many icon requests");
    };
    await expect(serve(handler, "bbc.com", refuse)).rejects.toThrow("Too many icon requests");
    expect(calls).toBe(1);
  });
});
