import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";

export const runtime = "nodejs";
type DocumentMeta = {
  id: string; name: string; originalName: string; extension: string; mimeType: string;
  size: number; uploadedAt: string; status: "analyzed" | "saved_unanalyzed";
  summary: string; keyPoints: string[]; tags: string[]; extractedCharacters: number;
  analyzedAt: string | null; model: string | null; questionsCount: number;
};
type DocumentRecord = DocumentMeta & {
  extractedText: string;
  conversation: Array<{ role: "user" | "assistant"; content: string; createdAt: string }>;
};
const ROOT = path.join(process.cwd(), ".atlas-data", "documents");
const UPLOADS = path.join(ROOT, "uploads");
const RECORDS = path.join(ROOT, "records");
const INDEX = path.join(ROOT, "index.json");
const MAX_FILE_BYTES = 100 * 1024 * 1024;
const MAX_EXTRACTED_CHARS = 120_000;
const TEXT_EXTENSIONS = new Set(["txt", "md", "csv", "json", "xml", "html", "htm", "log", "yaml", "yml", "tsv", "rtf"]);

async function ensureStorage() {
  await mkdir(UPLOADS, { recursive: true });
  await mkdir(RECORDS, { recursive: true });
}
async function readIndex(): Promise<DocumentMeta[]> {
  await ensureStorage();
  try {
    const parsed = JSON.parse(await readFile(INDEX, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}
async function writeIndex(items: DocumentMeta[]) {
  await writeFile(INDEX, JSON.stringify(items, null, 2), "utf8");
}
function cleanName(value: string) {
  return value.split("/").join("_").split("\\").join("_").replace(/[\\:*?"<>|\u0000-\u001f]/g, "_").slice(0, 150) || "file";
}
function getExtension(name: string) {
  const extension = name.split(".").pop()?.toLowerCase() || "";
  return /^[a-z0-9]{1,20}$/.test(extension) ? extension : "bin";
}
async function extractText(buffer: Buffer, extension: string) {
  if (extension === "pdf") {
    const parsed = await pdfParse(buffer);
    return parsed.text || "";
  }
  if (extension === "docx") {
    const parsed = await mammoth.extractRawText({ buffer });
    return parsed.value || "";
  }
  if (TEXT_EXTENSIONS.has(extension)) {
    const text = buffer.toString("utf8");
    if (extension === "json") {
      try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return text; }
    }
    return text;
  }
  return "";
}
async function summarizeWithOllama(text: string, baseUrl: string, model: string) {
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model, stream: false,
      messages: [
        { role: "system", content: "You are Atlas, a careful document analyst. Analyze only the supplied document. Do not invent facts. Return valid JSON with exactly these keys: summary (a useful 2-4 sentence overview), keyPoints (array of 3-8 concise strings), tags (array of 3-8 short topic labels). If the document is unclear, say so in the summary." },
        { role: "user", content: `Analyze this document. Preserve important names, dates, deadlines, amounts, requirements, and decisions.\n\nDOCUMENT:\n${text.slice(0, MAX_EXTRACTED_CHARS)}` }
      ],
      options: { temperature: 0.2 }
    }),
    cache: "no-store", signal: AbortSignal.timeout(120000)
  });
  if (!response.ok) throw new Error("The selected Ollama model could not analyze this document.");
  const data = await response.json();
  const raw = data?.message?.content;
  if (typeof raw !== "string") throw new Error("The model returned no analysis.");
  const fence = String.fromCharCode(96).repeat(3);
  const cleaned = raw.replaceAll(fence + "json", "").replaceAll(fence, "").trim();
  const start = cleaned.indexOf("{"); const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("The model returned an unreadable analysis.");
  const parsed = JSON.parse(cleaned.slice(start, end + 1));
  return {
    summary: typeof parsed.summary === "string" ? parsed.summary : "Document analyzed.",
    keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints.filter((v: unknown): v is string => typeof v === "string").slice(0, 10) : [],
    tags: Array.isArray(parsed.tags) ? parsed.tags.filter((v: unknown): v is string => typeof v === "string").slice(0, 10) : []
  };
}
export async function GET() {
  try {
    const documents = await readIndex();
    return NextResponse.json({ documents: documents.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)) });
  } catch {
    return NextResponse.json({ error: "Atlas could not read its local file library." }, { status: 500 });
  }
}
export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "Files must be between 1 byte and 100 MB. Larger video files need chunked upload support." }, { status: 413 });
    }
    const originalName = cleanName(file.name);
    const extension = getExtension(originalName);
    await ensureStorage();
    const id = randomUUID();
    const buffer = Buffer.from(await file.arrayBuffer());
    let extractedText = "";
    let extractionNote = "";
    try {
      extractedText = (await extractText(buffer, extension)).replace(/\u0000/g, "").trim();
    } catch {
      extractionNote = "The original file was saved, but Atlas could not extract text from it.";
    }
    if (!extractedText && !extractionNote) {
      if (extension === "pdf") extractionNote = "This PDF appears to be scanned or image-based. The original is saved, but OCR is not enabled yet.";
      else if (["png", "jpg", "jpeg", "webp", "gif", "bmp", "tif", "tiff"].includes(extension)) extractionNote = "Image saved. Image OCR and visual analysis are not enabled yet.";
      else if (["mp4", "mov", "m4v", "webm", "avi", "mkv", "mp3", "wav", "m4a", "aac", "ogg"].includes(extension)) extractionNote = "Media file saved. Playback and transcription/analysis are separate capabilities and are not enabled yet.";
      else extractionNote = "File saved. This format is stored safely, but text extraction is not available for it yet.";
    }
    const clippedText = extractedText.slice(0, MAX_EXTRACTED_CHARS);
    const baseUrl = (typeof form.get("baseUrl") === "string" ? String(form.get("baseUrl")) : "http://127.0.0.1:11434").replace(/\/$/, "");
    const model = typeof form.get("model") === "string" ? String(form.get("model")).trim() : "";
    let analysis = {
      summary: extractionNote || "Saved successfully. Connect Ollama and analyze this file to generate its summary.",
      keyPoints: [] as string[], tags: [extractedText ? "Awaiting analysis" : "Stored file"]
    };
    let status: DocumentMeta["status"] = "saved_unanalyzed";
    let analyzedAt: string | null = null;
    if (clippedText && model && /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|::1)(:\d+)?$/i.test(baseUrl)) {
      try {
        analysis = await summarizeWithOllama(clippedText, baseUrl, model);
        status = "analyzed";
        analyzedAt = new Date().toISOString();
      } catch {
        analysis.summary = "Text extracted and saved. AI analysis can be run again when Ollama is available.";
      }
    }
    const meta: DocumentMeta = {
      id, name: originalName, originalName, extension, mimeType: file.type || "application/octet-stream",
      size: file.size, uploadedAt: new Date().toISOString(), status, summary: analysis.summary,
      keyPoints: analysis.keyPoints, tags: analysis.tags, extractedCharacters: extractedText.length,
      analyzedAt, model: status === "analyzed" ? model : null, questionsCount: 0
    };
    const record: DocumentRecord = { ...meta, extractedText: clippedText, conversation: [] };
    await writeFile(path.join(UPLOADS, `${id}.${extension}`), buffer);
    await writeFile(path.join(RECORDS, `${id}.json`), JSON.stringify(record, null, 2), "utf8");
    const index = await readIndex();
    await writeIndex([meta, ...index]);
    return NextResponse.json({ document: meta, message: status === "analyzed" ? "Uploaded and analyzed." : "File uploaded and saved. " + analysis.summary }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Upload failed." }, { status: 500 });
  }
}
export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id") || "";
    if (!/^[a-f0-9-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid file ID." }, { status: 400 });
    const index = await readIndex();
    const item = index.find((doc) => doc.id === id);
    if (!item) return NextResponse.json({ error: "File not found." }, { status: 404 });
    await Promise.all([
      unlink(path.join(RECORDS, `${id}.json`)).catch(() => undefined),
      unlink(path.join(UPLOADS, `${id}.${item.extension}`)).catch(() => undefined)
    ]);
    await writeIndex(index.filter((doc) => doc.id !== id));
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "Atlas could not delete this file." }, { status: 500 });
  }
}
