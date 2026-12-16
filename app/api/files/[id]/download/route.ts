import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import { readFile } from "node:fs/promises";

const ROOT = path.join(process.cwd(), ".atlas-data", "documents");

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!/^[a-f0-9-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid document ID." }, { status: 400 });
    const index = JSON.parse(await readFile(path.join(ROOT, "index.json"), "utf8")) as Array<{ id: string; name: string; extension: string; mimeType: string }>;
    const item = index.find((doc) => doc.id === id);
    if (!item || !/^(pdf|docx|txt|md|csv|json)$/.test(item.extension)) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }
    const bytes = await readFile(path.join(ROOT, "uploads", `${id}.${item.extension}`));
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": item.mimeType || "application/octet-stream",
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(item.name)}`,
        "Cache-Control": "no-store"
      }
    });
  } catch {
    return NextResponse.json({ error: "The original file could not be downloaded." }, { status: 404 });
  }
}
