// استخراج النصوص محلياً في المتصفح من ملفات DOCX و PDF و TXT/MD بدون أي سيرفر

interface PdfViewportPage {
  getTextContent: () => Promise<{ items: { str?: string }[] }>;
}
interface PdfDoc {
  numPages: number;
  getPage: (n: number) => Promise<PdfViewportPage>;
}
interface PdfJsLib {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: { data: ArrayBuffer }) => { promise: Promise<PdfDoc> };
}

async function extractPdfText(buf: ArrayBuffer): Promise<string> {
  const cdnUrl = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/+esm";
  const pdfjs = (await import(/* webpackIgnore: true */ cdnUrl)) as unknown as PdfJsLib;
  pdfjs.GlobalWorkerOptions.workerSrc =
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((it) => it.str ?? "").join(" "));
  }
  return pages.join("\n").replace(/[ \t]{2,}/g, " ").trim();
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("DOCX decompression is not supported in this browser.");
  }
  const stream = new DecompressionStream("deflate-raw");
  const writer = stream.writable.getWriter();
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  await writer.write(copy);
  await writer.close();
  const out = await new Response(stream.readable).arrayBuffer();
  return new Uint8Array(out);
}

async function extractDocxText(buf: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);

  // البحث عن نهاية Central Directory (EOCD: 0x06054b50)
  let eocd = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) throw new Error("Invalid DOCX archive.");

  const cdOffset = view.getUint32(eocd + 16, true);
  const totalEntries = view.getUint16(eocd + 10, true);
  const decoder = new TextDecoder("utf-8");

  let pos = cdOffset;
  let xmlBytes: Uint8Array | null = null;

  for (let i = 0; i < totalEntries; i++) {
    if (pos + 46 > bytes.length || view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localOffset = view.getUint32(pos + 42, true);
    const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));

    if (name === "word/document.xml") {
      if (view.getUint32(localOffset, true) !== 0x04034b50) {
        throw new Error("Corrupted DOCX entry.");
      }
      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);
      if (method === 0) xmlBytes = slice;
      else if (method === 8) xmlBytes = await inflateRaw(slice);
      else throw new Error("Unsupported DOCX compression method.");
      break;
    }
    pos += 46 + nameLen + extraLen + commentLen;
  }

  if (!xmlBytes) throw new Error("Could not locate word/document.xml inside DOCX.");
  const xmlText = decoder.decode(xmlBytes);
  const doc = new DOMParser().parseFromString(xmlText, "application/xml");
  const paragraphs = Array.from(doc.getElementsByTagName("w:p"));
  const lines: string[] = [];

  for (const p of paragraphs) {
    const runs = Array.from(p.getElementsByTagName("w:t"));
    const text = runs.map((r) => r.textContent ?? "").join("").trim();
    if (text) lines.push(text);
  }
  return lines.join("\n").trim();
}

export async function extractDocumentText(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".pdf")) {
    return extractPdfText(await file.arrayBuffer());
  }
  if (lower.endsWith(".docx")) {
    return extractDocxText(await file.arrayBuffer());
  }
  return (await file.text()).trim();
}
