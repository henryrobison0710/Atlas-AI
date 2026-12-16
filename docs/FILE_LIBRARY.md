# Atlas Document Library

The Files page is a local-first document library. It stores the original upload, extracted text, AI summary, key points, tags, and per-document question history on the computer running the Atlas development server.

## Supported formats

- PDF (text-based PDFs)
- DOCX
- TXT
- Markdown (MD)
- CSV
- JSON

Maximum upload size: 15 MB per file. Text extraction is capped at 120,000 characters per document for model requests. Scanned/image-only PDFs are not OCR processed yet.

## Install and run

After pulling the latest GitHub changes:

```powershell
npm install
npm run dev
```

The install adds `pdf-parse` and `mammoth` for PDF and DOCX text extraction. Keep Ollama running and choose an installed model in **Settings → AI Models**.

## Where documents are stored

Atlas creates this folder automatically:

```text
.atlas-data/
  documents/
    index.json
    uploads/   # Original uploaded files
    records/   # Extracted text, analysis, and conversation history
```

The folder is intentionally excluded by `.gitignore`. It is not committed to GitHub. Back up `.atlas-data` if you want a separate copy of your local document library. Deleting a document in Atlas removes its original upload, extracted text, summary, and saved Q&A history from this local store.

## Privacy and deployment limitations

Document analysis and questions are sent to the local Ollama server configured in Atlas, not to a hosted AI API. The document library itself is stored on the computer running the Next.js server.

This implementation is intended for a private local development environment. Atlas does not yet have user authentication or per-user authorization for these file endpoints. Do not expose this development server to the public internet or use it as a multi-user hosted document service until authentication, authorization, encrypted storage, backups, and production storage are added.

If Atlas is later deployed to a hosted platform, the local `.atlas-data` folder is not a durable shared cloud database. A persistent database and object-storage provider will be needed for cross-device/cloud access.

## Current limitations

- Scanned PDF OCR is not implemented.
- Library-wide Q&A is implemented with local keyword-based passage retrieval across saved documents. It can cite document names and remembers the library-wide conversation. This is not yet embedding/vector semantic search, so wording and keyword overlap affect retrieval quality.
- Per-document Ask Atlas conversations are also saved separately.
- Original files and extracted text survive app restarts as long as the local `.atlas-data` folder is kept.
