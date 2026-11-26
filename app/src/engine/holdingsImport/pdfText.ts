import type { PdfTextItem } from "./pdfRecords";

export type PdfFailure =
  | { kind: "encrypted" }
  | { kind: "corrupt"; cause: string }
  | { kind: "no-text" };

export type PdfExtraction = { ok: true; items: PdfTextItem[] } | { ok: false; failure: PdfFailure };

// The legacy build, not the default one: the default needs Promise.try, which
// Node 22 (the test runtime) and older browsers lack. One build serves both.
type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs");

// pdf.js reports a number-typed matrix as any[]; narrow each entry instead of casting.
function numberAt(values: readonly unknown[], index: number): number {
  const value = values[index];
  if (typeof value !== "number") throw new Error(`PDF text matrix entry ${index} is not a number`);
  return value;
}

// Browsers run pdf.js in a Web Worker, bundled by Vite as a separate asset.
// Node has no global Worker; pdf.js there falls back to its own in-process
// worker, which is what the tests use, so workerSrc is left at its default.
async function configureWorker(pdfjs: PdfJs): Promise<void> {
  if (typeof Worker === "undefined") return;
  const worker = await import("pdfjs-dist/legacy/build/pdf.worker.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
}

async function readPages(document: Awaited<ReturnType<PdfJs["getDocument"]>["promise"]>): Promise<PdfTextItem[]> {
  const items: PdfTextItem[] = [];
  for (let page = 1; page <= document.numPages; page += 1) {
    const content = await (await document.getPage(page)).getTextContent();
    for (const item of content.items) {
      if (!("str" in item)) continue;
      items.push({
        text: item.str,
        x: numberAt(item.transform, 4),
        y: numberAt(item.transform, 5),
        width: item.width,
        height: item.height > 0 ? item.height : Math.abs(numberAt(item.transform, 3)),
        page,
      });
    }
  }
  return items;
}

/** Reads the text layer of a PDF with its positions. Never renders, never needs a canvas. */
export async function extractPdfItems(bytes: Uint8Array): Promise<PdfExtraction> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  await configureWorker(pdfjs);
  // pdf.js transfers the buffer to its worker, which would detach the caller's copy.
  const task = pdfjs.getDocument({ data: bytes.slice(), verbosity: pdfjs.VerbosityLevel.ERRORS });
  try {
    const items = await readPages(await task.promise);
    return items.some((item) => item.text.trim() !== "") ? { ok: true, items } : { ok: false, failure: { kind: "no-text" } };
  } catch (error) {
    if (error instanceof pdfjs.PasswordException) return { ok: false, failure: { kind: "encrypted" } };
    const cause = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    return { ok: false, failure: { kind: "corrupt", cause } };
  } finally {
    await task.destroy();
  }
}
