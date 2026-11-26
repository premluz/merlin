import { describe, expect, it } from "vitest";
import { decodeXmlEntities, readXmlElements } from "./xmlElements";

const attributesOf = (xml: string, name: string) =>
  readXmlElements(xml, name).map((element) => (element.ok ? Object.fromEntries(element.attributes) : element.reason));

describe("decodeXmlEntities", () => {
  it("decodes the five named entities and numeric references", () => {
    expect(decodeXmlEntities("A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos; &#65; &#x20AC;")).toEqual({
      ok: true,
      value: "A & B <C> \"D\" 'E' A €",
    });
  });

  it("rejects unknown entities, bare ampersands and out-of-range code points", () => {
    expect(decodeXmlEntities("&nbsp;")).toEqual({ ok: false, reason: "unknown entity &nbsp;" });
    expect(decodeXmlEntities("AT&T")).toEqual({ ok: false, reason: 'unescaped "&" in "AT&T"' });
    expect(decodeXmlEntities("&#x110000;")).toEqual({ ok: false, reason: "unknown entity &#x110000;" });
  });
});

describe("readXmlElements", () => {
  it("reads self-closing and open tags with either quote style, skipping similarly named elements", () => {
    const xml = `<OpenPositions><OpenPosition symbol="AMC" position='31'/>
      <OpenPosition
        symbol="BRK B" note="a > b" ></OpenPosition></OpenPositions>`;
    expect(attributesOf(xml, "OpenPosition")).toEqual([
      { symbol: "AMC", position: "31" },
      { symbol: "BRK B", note: "a > b" },
    ]);
  });

  it("surfaces an undecodable attribute as an error for that element only", () => {
    const xml = '<Row a="ok"/><Row a="x &bogus; y"/>';
    expect(attributesOf(xml, "Row")).toEqual([{ a: "ok" }, "attribute a: unknown entity &bogus;"]);
  });

  it("returns nothing when the element is absent", () => {
    expect(readXmlElements("<FlexQueryResponse/>", "OpenPosition")).toEqual([]);
  });
});
