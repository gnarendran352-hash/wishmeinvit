/* ============================================================
   WEDDINGCRAFT — PDF → Fabric.js Canvas Converter
   Uses pdf.js to render PDF pages into base64 image layers.
   Each page becomes a Fabric.js Image object on the canvas.
   ============================================================ */

export interface PdfPageResult {
  dataUrl: string;     // base64 JPEG of the rendered page
  width:   number;     // rendered pixel width
  height:  number;     // rendered pixel height
  pageNum: number;
}

export interface PdfParseResult {
  pages:      PdfPageResult[];
  pageCount:  number;
  warnings:   string[];
  errors:     string[];
}

/**
 * Render a PDF file's pages into base64 JPEG images.
 * @param buffer  - ArrayBuffer of the PDF file
 * @param maxPages - Max pages to render (default 1 for invitation use-case)
 * @param scale    - Render scale (2 = 2× resolution for crisp output)
 */
export async function parsePdfToImages(
  buffer: ArrayBuffer,
  maxPages = 1,
  scale    = 2
): Promise<PdfParseResult> {
  const warnings: string[] = [];
  const errors:   string[] = [];
  const pages:    PdfPageResult[] = [];

  try {
    // Dynamic import to avoid SSR issues and keep bundle small
    const pdfjsLib = await import("pdfjs-dist");

    // Set worker source — use CDN to avoid bundling issues
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const totalPages = pdf.numPages;
    const limit = Math.min(maxPages, totalPages);

    if (totalPages > 1) {
      warnings.push(`PDF has ${totalPages} pages — only the first ${limit} will be imported.`);
    }

    for (let i = 1; i <= limit; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale });

      // Render into an offscreen canvas
      const offscreen = document.createElement("canvas");
      offscreen.width  = viewport.width;
      offscreen.height = viewport.height;

      const ctx = offscreen.getContext("2d");
      if (!ctx) { errors.push(`Could not get 2D context for page ${i}`); continue; }

      // pdf.js v4 render() accepts the canvas element directly
      await page.render({ canvasContext: ctx, viewport, canvas: offscreen } as any).promise;

      // Export as JPEG (smaller than PNG for photos)
      const dataUrl = offscreen.toDataURL("image/jpeg", 0.88);

      pages.push({
        dataUrl,
        width:   viewport.width,
        height:  viewport.height,
        pageNum: i,
      });
    }

    return { pages, pageCount: totalPages, warnings, errors };

  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errors.push(`PDF parsing failed: ${msg}`);
    return { pages, pageCount: 0, warnings, errors };
  }
}
