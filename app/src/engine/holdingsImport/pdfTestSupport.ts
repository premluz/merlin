// Test-only: builds a minimal PDF from positioned text so tests exercise the
// real pdf.js without committing binary fixtures. Helvetica is a standard
// font, so nothing is embedded.

import { parsePdfPositions } from "./parsePdfPositions";

export interface TestPdfText {
  text: string;
  x: number;
  y: number;
  size: number;
}

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const ZERO_PAD = 10;
const ENCRYPT_ENTRY = "/Encrypt << /Filter /Standard /V 1 /R 2 /P -4 /O <" + "00".repeat(32) + "> /U <" + "00".repeat(32) + "> >>";
const FILE_ID = "<" + "11".repeat(16) + ">";

const escapeText = (text: string): string => text.replace(/[\\()]/g, (char) => `\\${char}`);

function pageStream(texts: readonly TestPdfText[]): string {
  return texts.map((t) => `BT /F1 ${t.size} Tf ${t.x} ${t.y} Td (${escapeText(t.text)}) Tj ET`).join("\n");
}

/** Object bodies in order: catalog, page tree, font, then a (page, content) pair per page. */
function buildObjects(pages: readonly (readonly TestPdfText[])[]): string[] {
  const firstPageObject = 4;
  const kids = pages.map((_, index) => `${firstPageObject + index * 2} 0 R`).join(" ");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  for (const [index, texts] of pages.entries()) {
    const stream = pageStream(texts);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${firstPageObject + index * 2 + 1} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    );
  }
  return objects;
}

function serialise(objects: readonly string[], trailerExtra: string): Uint8Array {
  let body = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const [index, object] of objects.entries()) {
    offsets.push(body.length);
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xrefAt = body.length;
  body += `xref\n0 ${objects.length + 1}\n${"0".repeat(ZERO_PAD)} 65535 f \n`;
  for (const offset of offsets) body += `${String(offset).padStart(ZERO_PAD, "0")} 00000 n \n`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R ${trailerExtra} >>\nstartxref\n${xrefAt}\n%%EOF\n`;
  return new TextEncoder().encode(body);
}

export const buildTestPdf = (pages: readonly (readonly TestPdfText[])[]): Uint8Array => serialise(buildObjects(pages), "");

/** Carries an /Encrypt dictionary whose password check cannot pass. */
export const buildEncryptedTestPdf = (): Uint8Array =>
  serialise(buildObjects([[{ text: "x", x: 10, y: 10, size: 10 }]]), `${ENCRYPT_ENTRY} /ID [${FILE_ID} ${FILE_ID}]`);

// pdf.js and its in-process worker load on first use. On a loaded machine that
// one-time cost can exceed a single test's budget, so PDF suites pay it once in
// beforeAll under this larger budget and each test times only its own parse.
export const PDFJS_WARMUP_TIMEOUT_MS = 30_000;

export async function warmPdfJs(): Promise<void> {
  await parsePdfPositions(buildTestPdf([[]]));
}
