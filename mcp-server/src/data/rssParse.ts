import { z } from "zod";
import { GatewayError } from "./errors.ts";

export const RssItemSchema = z.object({
  title: z.string().min(1),
  link: z.string().min(1),
  guid: z.string().min(1).optional(),
  pubDate: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  source: z.string().min(1).optional(),
});
export type RssItem = z.infer<typeof RssItemSchema>;

const NAMED_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'" };
const ITEM_BLOCK = /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g;
const CDATA = /^<!\[CDATA\[([\s\S]*?)\]\]>$/;
const MAX_CODE_POINT = 0x10ffff;

function decodeEntities(text: string): string {
  return text.replace(/&(?:#(\d+)|#x([0-9a-fA-F]+)|([a-zA-Z]+));/g, (whole, dec?: string, hex?: string, name?: string) => {
    if (name !== undefined) return NAMED_ENTITIES[name] ?? whole;
    const code = dec !== undefined ? Number(dec) : parseInt(hex ?? "", 16);
    return code > 0 && code <= MAX_CODE_POINT ? String.fromCodePoint(code) : whole;
  });
}

function clean(raw: string): string | undefined {
  const trimmed = raw.trim();
  const cdata = CDATA.exec(trimmed);
  const text = (cdata?.[1] ?? decodeEntities(trimmed)).trim();
  return text === "" ? undefined : text;
}

// Exact tag-name match, so `<title>` never matches `<media:title>`. Repeated
// tags (CoinDesk's dc:creator) keep the first, which is all we use.
function field(block: string, tag: string): string | undefined {
  const match = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(block);
  return match?.[1] === undefined ? undefined : clean(match[1]);
}

function parseItem(block: string, index: number): RssItem {
  const candidate = {
    title: field(block, "title"),
    link: field(block, "link"),
    guid: field(block, "guid"),
    pubDate: field(block, "pubDate"),
    description: field(block, "description"),
    source: field(block, "source"),
  };
  const parsed = RssItemSchema.safeParse(
    Object.fromEntries(Object.entries(candidate).filter(([, v]) => v !== undefined)),
  );
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new GatewayError("invalid-upstream-shape", `item ${index + 1} is malformed (${issues})`);
  }
  return parsed.data;
}

export function parseRssItems(xml: string, source: string): RssItem[] {
  const fail = (message: string): never => {
    throw new GatewayError("invalid-upstream-shape", `${source}: rss ${message}`, source);
  };
  if (!/<rss[\s>]/.test(xml) || !/<channel[\s>]/.test(xml)) fail("document has no <rss><channel> root");
  const opened = (xml.match(/<item[\s>]/g) ?? []).length;
  const blocks = [...xml.matchAll(ITEM_BLOCK)].map((m) => m[1] ?? "");
  if (opened !== blocks.length) fail(`has ${opened} <item> opened but ${blocks.length} closed`);
  return blocks.map((block, i) => {
    try {
      return parseItem(block, i);
    } catch (cause) {
      return fail(cause instanceof Error ? cause.message : String(cause));
    }
  });
}
