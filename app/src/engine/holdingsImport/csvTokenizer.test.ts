import { describe, expect, it } from "vitest";
import { detectDelimiter, tokenizeCsv } from "./csvTokenizer";

const fieldsOf = (text: string, delimiter: "," | ";" | "\t" = ",") => tokenizeCsv(text, delimiter).map((record) => record.fields);

describe("tokenizeCsv", () => {
  it("reads quoted fields with escaped quotes, delimiters and newlines", () => {
    expect(fieldsOf('a,"b ""quoted"", c","line\nbreak"\nd,e,f')).toEqual([
      ["a", 'b "quoted", c', "line\nbreak"],
      ["d", "e", "f"],
    ]);
  });

  it("keeps each record's starting source line across embedded newlines and CRLF", () => {
    const records = tokenizeCsv('x,"one\r\ntwo"\r\ny,z\r\n', ",");
    expect(records.map((record) => record.line)).toEqual([1, 3]);
  });

  it("drops a leading byte-order mark and keeps trailing empty fields", () => {
    expect(fieldsOf("﻿Symbol,Qty,\nVTI,1,")).toEqual([["Symbol", "Qty", ""], ["VTI", "1", ""]]);
  });

  it("emits a blank line as a record of one empty field", () => {
    expect(fieldsOf("a,b\n\nc,d")).toEqual([["a", "b"], [""], ["c", "d"]]);
  });
});

describe("detectDelimiter", () => {
  it("prefers semicolon when a European file also carries decimal commas", () => {
    expect(detectDelimiter("Ticker;Shares;Price\nSAP;12;142,35\nASML;3;612,40")).toBe(";");
  });

  it("finds tab-separated tables", () => {
    expect(detectDelimiter("Symbol\tQuantity\nVTI\t4")).toBe("\t");
  });

  it("falls back to comma for US exports", () => {
    expect(detectDelimiter('Symbol,Quantity,Value\nVTI,4,"$1,000.00"')).toBe(",");
  });

  it("reports no delimiter for single-column text", () => {
    expect(detectDelimiter("just a sentence\nand another")).toBeUndefined();
  });
});
