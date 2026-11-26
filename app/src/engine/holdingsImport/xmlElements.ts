// Minimal reader for flat, attribute-only XML elements such as IBKR's
// <OpenPosition .../>. The app has no DOMParser in its node test runtime and
// no XML dependency, and Flex reports carry all data in attributes, so start
// tags and their attributes are all this needs to understand.

export type XmlAttributes = ReadonlyMap<string, string>;
export type XmlElementReading = { ok: true; attributes: XmlAttributes } | { ok: false; reason: string };

const NAMED_ENTITIES: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const ENTITY = /&(#x[0-9a-fA-F]+|#\d+|[A-Za-z]+);/g;
const BARE_AMPERSAND = /&(?!#x[0-9a-fA-F]+;|#\d+;|[A-Za-z]+;)/;
// Quoted values may legally contain ">", so a tag ends at the first ">"
// outside quotes.
const START_TAG_BODY = String.raw`((?:[^>"']|"[^"]*"|'[^']*')*?)\s*\/?>`;
const ATTRIBUTE = /([A-Za-z_:][\w.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const HEX_RADIX = 16;
const DECIMAL_RADIX = 10;

const MAX_CODE_POINT = 0x10ffff;

function fromCodePoint(codePoint: number): string | undefined {
  return codePoint <= MAX_CODE_POINT ? String.fromCodePoint(codePoint) : undefined;
}

function decodeEntity(entity: string): string | undefined {
  if (entity.startsWith("#x")) return fromCodePoint(Number.parseInt(entity.slice(2), HEX_RADIX));
  if (entity.startsWith("#")) return fromCodePoint(Number.parseInt(entity.slice(1), DECIMAL_RADIX));
  return NAMED_ENTITIES[entity];
}

/** Decodes XML entities; an unknown entity or a bare "&" is an error, not passed through. */
export function decodeXmlEntities(raw: string): { ok: true; value: string } | { ok: false; reason: string } {
  if (BARE_AMPERSAND.test(raw)) return { ok: false, reason: `unescaped "&" in "${raw}"` };
  let unknown: string | undefined;
  const value = raw.replace(ENTITY, (match, entity: string) => {
    const decoded = decodeEntity(entity);
    if (decoded === undefined) unknown ??= match;
    return decoded ?? match;
  });
  return unknown === undefined ? { ok: true, value } : { ok: false, reason: `unknown entity ${unknown}` };
}

function readAttributes(body: string): XmlElementReading {
  const attributes = new Map<string, string>();
  for (const match of body.matchAll(ATTRIBUTE)) {
    const [, name, doubleQuoted, singleQuoted] = match;
    if (name === undefined) continue;
    const decoded = decodeXmlEntities(doubleQuoted ?? singleQuoted ?? "");
    if (!decoded.ok) return { ok: false, reason: `attribute ${name}: ${decoded.reason}` };
    attributes.set(name, decoded.value);
  }
  return { ok: true, attributes };
}

const escapeForPattern = (name: string): string => name.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

/** Every start (or self-closing) tag named `elementName`, in document order. */
export function readXmlElements(xml: string, elementName: string): XmlElementReading[] {
  const tag = new RegExp(String.raw`<${escapeForPattern(elementName)}(?=[\s/>])` + START_TAG_BODY, "g");
  return [...xml.matchAll(tag)].map((match) => readAttributes(match[1] ?? ""));
}
