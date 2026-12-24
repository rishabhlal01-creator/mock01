import type { Word } from './layout';

/** About 4.5 million pixels: enough for small print, and still quick on a phone. */
const PIXELS = 4_500_000;
const UNSURE = 60; // confidence out of 100, below which a number is worth a second look

export interface Page {
  words: Word[];
  /** Numbers the reader was not sure about. */
  unsure: string[];
}

type Canvas = HTMLCanvasElement;
/** `share` runs from 0 to 1 within a step. */
type Progress = (step: string, share: number) => void;

function canvasOf(width: number, height: number): [Canvas, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const context = canvas.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  return [canvas, context];
}

/** Small screenshots are enlarged, because the reader misses small print; big photos are shrunk. */
async function pictureOf(file: File): Promise<Canvas> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("This picture can't be opened. Save it as JPG or PNG, or take a screenshot of it, and try again");
  });
  const scale = Math.min(2.2, Math.sqrt(PIXELS / (image.width * image.height)));
  const [canvas, context] = canvasOf(image.width * scale, image.height * scale);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** A PDF's own text with its positions, or a picture of each page when it is a scan. */
async function openPdf(file: File): Promise<(Page | Canvas)[]> {
  const [pdf, worker] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
  pdf.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdf.getDocument({ data: await file.arrayBuffer() }).promise.catch(() => {
    throw new Error("This PDF can't be opened. If it has a password, take a screenshot instead");
  });
  const pages: (Page | Canvas)[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, 10); n++) {
    const page = await doc.getPage(n);
    const items = (await page.getTextContent()).items.flatMap((i) => ('str' in i && i.str.trim() ? [i] : []));
    const view = page.getViewport({ scale: 1 });
    if (items.length > 0) {
      const words = items.map((i): Word => {
        const [, , , , x, y] = i.transform;
        return { text: i.str.trim(), x0: x, x1: x + i.width, y0: view.height - y - i.height, y1: view.height - y };
      });
      pages.push({ words, unsure: [] });
      continue;
    }
    const viewport = page.getViewport({ scale: Math.sqrt(PIXELS / (view.width * view.height)) });
    const [canvas] = canvasOf(viewport.width, viewport.height);
    await page.render({ canvas, viewport }).promise;
    pages.push(canvas);
  }
  return pages;
}

/** Reads photos, screenshots and PDFs, giving the pages of each file. Everything runs in this browser; no file leaves it. */
export async function readPhotos(files: File[], progress: Progress): Promise<Page[][]> {
  progress('Opening', 0);
  const parts: (Page | Canvas)[][] = [];
  for (const file of files) parts.push(file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? await openPdf(file) : [await pictureOf(file)]);
  const pictures = parts.flat().filter((p) => p instanceof HTMLCanvasElement).length;
  if (pictures === 0) return parts as Page[][];

  let done = 0;
  const ocr = `${import.meta.env.BASE_URL}ocr`;
  const { createWorker } = await import('tesseract.js');
  // Paths point to our own copies: by default the library loads them from another site.
  const reader = await createWorker('eng', 1, {
    workerPath: `${ocr}/worker.min.js`,
    corePath: ocr,
    langPath: ocr,
    workerBlobURL: false,
    logger: (m) => (m.status === 'recognizing text' ? progress('Reading', (done + m.progress) / pictures) : progress('Getting the text reader ready', m.progress)),
    errorHandler: () => {},
  }).catch(() => {
    throw new Error("The text reader couldn't be loaded. The first time needs internet. Check your connection and try again");
  });
  try {
    const read = async (part: Page | Canvas): Promise<Page> => {
      if (!(part instanceof HTMLCanvasElement)) return part;
      const { data } = await reader.recognize(part, { rotateAuto: true }, { blocks: true });
      done++;
      const found = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
      return { words: found.map((w) => ({ text: w.text, ...w.bbox })), unsure: found.filter((w) => /\d/.test(w.text) && w.confidence < UNSURE).map((w) => w.text) };
    };
    const out: Page[][] = [];
    for (const pages of parts) {
      out.push([]);
      for (const part of pages) out.at(-1)!.push(await read(part));
    }
    return out;
  } finally {
    await reader.terminate();
  }
}
