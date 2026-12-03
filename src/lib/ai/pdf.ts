export async function extractPdf(bytes: Uint8Array) {
  // Load PDF dependencies only when a PDF is processed; text-only requests should not depend on native canvas initialization.
  await import("pdf-parse/worker");
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: bytes, isEvalSupported: false });
  try {
    const info = await parser.getInfo();
    if (info.total > 30) throw new Error("PDFs must be 30 pages or fewer.");
    const result = await parser.getText();
    return { text: result.text.slice(0, 100_000), scanned: result.pages.some(page => page.text.replace(/\s/g, "").length < 40) };
  } finally { await parser.destroy(); }
}
