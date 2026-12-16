"use client";

import { ChangeEvent, DragEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useAtlasSettings } from "../components/AtlasSettingsProvider";

type DocumentMeta = {
  id: string; name: string; originalName: string; extension: string; mimeType: string;
  size: number; uploadedAt: string; status: "analyzed" | "saved_unanalyzed";
  summary: string; keyPoints: string[]; tags: string[]; extractedCharacters: number;
  analyzedAt: string | null; model: string | null; questionsCount: number;
};
type Message = { role: "user" | "assistant"; content: string; createdAt?: string };

const categories = ["All documents", "Analyzed", "Needs analysis"];

function formatBytes(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}
function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
function fileGlyph(extension: string) {
  if (extension === "pdf") return "PDF";
  if (extension === "docx") return "DOC";
  if (extension === "csv") return "CSV";
  if (extension === "json") return "{ }";
  return "TXT";
}

export default function FilesPage() {
  const { settings, loaded } = useAtlasSettings();
  const [documents, setDocuments] = useState<DocumentMeta[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [conversation, setConversation] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All documents");
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "ask">("overview");
  const [libraryQuestion, setLibraryQuestion] = useState("");
  const [libraryConversation, setLibraryConversation] = useState<Message[]>([]);
  const [libraryAsking, setLibraryAsking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = documents.find((doc) => doc.id === selectedId) || null;

  async function loadDocuments() {
    try {
      const response = await fetch("/api/files", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load your library.");
      setDocuments(data.documents || []);
      setSelectedId((current) => current && data.documents?.some((doc: DocumentMeta) => doc.id === current)
        ? current : (data.documents?.[0]?.id || ""));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your library.");
    }
  }

  useEffect(() => { loadDocuments(); }, []);

  useEffect(() => {
    fetch("/api/files/ask", { cache: "no-store" }).then((response) => response.json()).then((data) => setLibraryConversation(data.conversation || [])).catch(() => setLibraryConversation([]));
  }, []);

  useEffect(() => {
    if (!selectedId) { setConversation([]); return; }
    let cancelled = false;
    fetch(`/api/files/${selectedId}/ask`, { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => { if (!cancelled) setConversation(data.conversation || []); })
      .catch(() => { if (!cancelled) setConversation([]); });
    return () => { cancelled = true; };
  }, [selectedId]);

  const filteredDocuments = useMemo(() => {
    const term = search.trim().toLowerCase();
    return documents.filter((doc) => {
      const matchesCategory = category === "All documents" ||
        (category === "Analyzed" ? doc.status === "analyzed" : doc.status !== "analyzed");
      const matchesSearch = !term || [doc.name, doc.summary, ...doc.tags, ...doc.keyPoints]
        .join(" ").toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [documents, search, category]);

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (!files.length) return;
    setError(""); setNotice(""); setUploading(true);
    let uploaded = 0;
    try {
      for (const file of files) {
        const form = new FormData();
        form.append("file", file);
        form.append("baseUrl", settings.ollamaBaseUrl || "http://127.0.0.1:11434");
        form.append("model", settings.ollamaModel || "");
        const response = await fetch("/api/files", { method: "POST", body: form });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || `Could not upload ${file.name}.`);
        uploaded += 1;
        setSelectedId(data.document.id);
      }
      await loadDocuments();
      setNotice(uploaded === 1 ? "File saved to your local Atlas library." : `${uploaded} files saved to your local Atlas library.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
      await loadDocuments();
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) void uploadFiles(event.target.files);
  }
  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault(); setDragging(false);
    if (event.dataTransfer.files.length) void uploadFiles(event.dataTransfer.files);
  }

  async function askLibrary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = libraryQuestion.trim();
    if (!prompt) return;
    setLibraryQuestion(""); setError(""); setLibraryAsking(true);
    const optimistic: Message = { role: "user", content: prompt, createdAt: new Date().toISOString() };
    setLibraryConversation((current) => [...current, optimistic]);
    try {
      const response = await fetch("/api/files/ask", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt, baseUrl: settings.ollamaBaseUrl, model: settings.ollamaModel })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Atlas could not search your library.");
      setLibraryConversation(data.conversation || []);
    } catch (err) {
      setLibraryConversation((current) => current.filter((message) => message !== optimistic));
      setLibraryQuestion(prompt);
      setError(err instanceof Error ? err.message : "Atlas could not search your library.");
    } finally { setLibraryAsking(false); }
  }

  async function reanalyze() {
    if (!selected) return;
    setError(""); setNotice(""); setAnalyzing(true);
    try {
      const response = await fetch(`/api/files/${selected.id}/ask`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reanalyze", baseUrl: settings.ollamaBaseUrl, model: settings.ollamaModel })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed.");
      setDocuments((current) => current.map((doc) => doc.id === selected.id ? { ...doc, ...data.document } : doc));
      setNotice("Atlas finished analyzing this document.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
    } finally { setAnalyzing(false); }
  }

  async function askDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !question.trim()) return;
    const prompt = question.trim();
    setQuestion(""); setError(""); setAsking(true);
    const optimistic: Message = { role: "user", content: prompt, createdAt: new Date().toISOString() };
    setConversation((current) => [...current, optimistic]);
    try {
      const response = await fetch(`/api/files/${selected.id}/ask`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt, baseUrl: settings.ollamaBaseUrl, model: settings.ollamaModel })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Atlas could not answer.");
      setConversation(data.conversation || []);
      setDocuments((current) => current.map((doc) => doc.id === selected.id ? { ...doc, questionsCount: doc.questionsCount + 1 } : doc));
    } catch (err) {
      setConversation((current) => current.filter((message) => message !== optimistic));
      setQuestion(prompt);
      setError(err instanceof Error ? err.message : "Atlas could not answer.");
    } finally { setAsking(false); }
  }

  async function deleteDocument(doc: DocumentMeta) {
    if (!window.confirm(`Permanently delete "${doc.name}" and its saved AI notes?`)) return;
    setError(""); setNotice("");
    try {
      const response = await fetch(`/api/files?id=${doc.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Delete failed.");
      setDocuments((current) => current.filter((item) => item.id !== doc.id));
      if (selectedId === doc.id) { setSelectedId(""); setConversation([]); }
      setNotice("Document and its saved analysis were deleted from this device.");
    } catch (err) { setError(err instanceof Error ? err.message : "Delete failed."); }
  }

  const analyzedCount = documents.filter((doc) => doc.status === "analyzed").length;
  const needsAnalysisCount = documents.length - analyzedCount;

  return (
    <main className="atlas-shell min-h-screen px-4 py-6 text-white sm:px-6 lg:px-9 lg:py-9">
      <div className="mx-auto max-w-7xl space-y-7">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.22em] text-blue-300">
              <span className="h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_12px_rgba(96,165,250,.9)]" />
              Atlas knowledge base
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">File Library</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              A home for documents, images, audio, video, spreadsheets, presentations, archives, and more. Atlas extracts text when the format supports it.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => inputRef.current?.click()} disabled={uploading}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/40 transition hover:bg-blue-500 disabled:opacity-60">
              {uploading ? "Importing…" : "＋ Add documents"}
            </button>
            <input ref={inputRef} type="file" multiple accept="*/*" onChange={onInputChange} className="hidden" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label="Files stored" value={documents.length.toString()} detail="Saved on this device" icon="▤" />
          <StatCard label="AI analyzed" value={analyzedCount.toString()} detail="Summaries and key points" icon="✧" />
          <StatCard label="Awaiting analysis" value={needsAnalysisCount.toString()} detail="Ready for Atlas to review" icon="◷" />
        </div>

        {(error || notice) && <div role="status" className={`rounded-xl border px-4 py-3 text-sm ${error ? "border-rose-400/20 bg-rose-500/10 text-rose-200" : "border-emerald-400/20 bg-emerald-500/10 text-emerald-200"}`}>{error || notice}</div>}

        <div
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`rounded-2xl border border-dashed p-5 transition sm:p-6 ${dragging ? "border-blue-300 bg-blue-500/10" : "border-white/15 bg-white/[.025]"}`}
        >
          <div className="flex flex-col items-center justify-center gap-3 text-center sm:flex-row sm:text-left">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-2xl text-blue-300">⇧</div>
            <div className="flex-1">
              <p className="font-semibold text-slate-100">{dragging ? "Drop files to add them to Atlas" : "Bring your knowledge into Atlas"}</p>
              <p className="mt-1 text-xs leading-5 text-slate-400">Drag and drop or browse. Any file type · up to 100 MB per file. Text extraction and AI analysis depend on the format.</p>
            </div>
            <button onClick={() => inputRef.current?.click()} className="rounded-lg border border-white/10 bg-white/[.06] px-4 py-2 text-sm text-slate-200 hover:bg-white/10">Browse files</button>
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/[.09] via-white/[.035] to-indigo-500/[.06] shadow-xl shadow-black/10 backdrop-blur-xl">
          <div className="flex flex-col gap-4 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-blue-300/20 bg-blue-400/10 text-xl text-blue-200">✧</div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">Ask your entire library</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">Ask questions across saved documents. Atlas retrieves relevant passages and identifies the source documents it used.</p>
              </div>
              <span className="hidden rounded-full border border-blue-300/15 bg-blue-400/[.08] px-2.5 py-1 text-[10px] text-blue-200 sm:inline-flex">Cross-document memory</span>
            </div>
            {libraryConversation.length > 0 && <div className="max-h-64 space-y-3 overflow-y-auto rounded-xl border border-white/[.07] bg-slate-950/25 p-3">
              {libraryConversation.slice(-6).map((message, index) => <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[92%] whitespace-pre-wrap rounded-xl px-3 py-2.5 text-xs leading-5 ${message.role === "user" ? "bg-blue-600/20 text-blue-50" : "bg-white/[.05] text-slate-300"}`}>{message.content}</div>
              </div>)}
              {libraryAsking && <p className="text-xs text-blue-300">Atlas is searching your saved documents…</p>}
            </div>}
            <form onSubmit={askLibrary} className="flex flex-col gap-2 sm:flex-row">
              <input value={libraryQuestion} onChange={(event) => setLibraryQuestion(event.target.value)} placeholder="e.g. What deadlines are mentioned across my class documents?" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-950/45 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400/40" />
              <button type="submit" disabled={libraryAsking || !libraryQuestion.trim() || documents.length === 0} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-40">{libraryAsking ? "Searching…" : "Ask Atlas ↗"}</button>
            </form>
            <p className="text-[10px] text-slate-500">Local keyword-based retrieval across your saved document text and summaries. Atlas cites document names in its answers.</p>
          </div>
        </section>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(300px,.85fr)_minmax(0,1.5fr)]">
          <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[.035] shadow-2xl shadow-black/10 backdrop-blur-xl">
            <div className="border-b border-white/10 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold text-white">Your library</h2>
                <span className="rounded-full border border-white/10 bg-white/[.05] px-2.5 py-1 text-xs text-slate-400">{filteredDocuments.length} items</span>
              </div>
              <div className="relative mt-4">
                <span className="absolute left-3 top-2.5 text-slate-500">⌕</span>
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search files, topics, notes…" className="w-full rounded-xl border border-white/10 bg-slate-950/50 py-2.5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400/40" />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={`rounded-lg px-2.5 py-1.5 text-xs transition ${category === item ? "bg-blue-500/20 text-blue-200" : "text-slate-500 hover:bg-white/5 hover:text-slate-300"}`}>{item}</button>)}
              </div>
            </div>
            <div className="max-h-[660px] space-y-1 overflow-y-auto p-2">
              {filteredDocuments.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[.05] text-xl text-slate-500">▤</div>
                  <p className="text-sm font-medium text-slate-300">{documents.length ? "No matching documents" : "Your library starts here"}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{documents.length ? "Try a different search or filter." : "Upload a document and Atlas will build its knowledge profile."}</p>
                </div>
              ) : filteredDocuments.map((doc) => (
                <button key={doc.id} onClick={() => { setSelectedId(doc.id); setActiveTab("overview"); setError(""); setNotice(""); }}
                  className={`w-full rounded-xl border p-3 text-left transition ${selectedId === doc.id ? "border-blue-400/25 bg-blue-500/[.10]" : "border-transparent hover:border-white/10 hover:bg-white/[.04]"}`}>
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[.05] text-[10px] font-bold tracking-wide text-blue-200">{fileGlyph(doc.extension)}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-100">{doc.name}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{formatDate(doc.uploadedAt)} · {formatBytes(doc.size)}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className={`h-1.5 w-1.5 rounded-full ${doc.status === "analyzed" ? "bg-emerald-400" : "bg-amber-400"}`} />
                        <span className="text-[10px] text-slate-400">{doc.status === "analyzed" ? "AI analyzed" : "Needs analysis"}</span>
                        {doc.questionsCount > 0 && <span className="text-[10px] text-slate-500">· {doc.questionsCount} questions</span>}
                      </div>
                    </div>
                    <span className="pt-1 text-slate-600">›</span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="min-h-[620px] overflow-hidden rounded-2xl border border-white/10 bg-white/[.035] shadow-2xl shadow-black/10 backdrop-blur-xl">
            {selected ? (
              <>
                <div className="border-b border-white/10 p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-xs font-bold text-blue-200">{fileGlyph(selected.extension)}</div>
                      <div className="min-w-0">
                        <h2 className="break-words text-lg font-semibold text-white">{selected.name}</h2>
                        <p className="mt-1 text-xs text-slate-500">{formatBytes(selected.size)} · Added {formatDate(selected.uploadedAt)} · {selected.extractedCharacters.toLocaleString()} characters indexed</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {selected.tags.slice(0, 6).map((tag) => <span key={tag} className="rounded-full border border-blue-300/10 bg-blue-400/[.08] px-2 py-1 text-[10px] text-blue-200">{tag}</span>)}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <a href={`/api/files/${selected.id}/download`} className="rounded-lg border border-white/10 bg-white/[.05] px-3 py-2 text-xs text-slate-300 hover:bg-white/10">↓ Download</a>
                      <button onClick={() => void deleteDocument(selected)} className="rounded-lg border border-rose-400/15 bg-rose-500/[.06] px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10">Delete</button>
                    </div>
                  </div>
                  <div className="mt-5 flex gap-1 border-b border-white/10">
                    <button onClick={() => setActiveTab("overview")} className={`border-b-2 px-3 pb-2 text-sm ${activeTab === "overview" ? "border-blue-400 text-blue-200" : "border-transparent text-slate-500 hover:text-slate-300"}`}>File insights</button>
                    <button onClick={() => setActiveTab("ask")} className={`border-b-2 px-3 pb-2 text-sm ${activeTab === "ask" ? "border-blue-400 text-blue-200" : "border-transparent text-slate-500 hover:text-slate-300"}`}>Ask Atlas <span className="ml-1 rounded-full bg-white/[.07] px-1.5 py-0.5 text-[10px]">{conversation.length / 2}</span></button>
                  </div>
                </div>

                {activeTab === "overview" ? (
                  <div className="space-y-6 p-5 sm:p-6">
                    {selected.mimeType.startsWith("video/") && <video controls preload="metadata" className="max-h-[420px] w-full rounded-xl bg-black" src={`/api/files/${selected.id}/download`} />}
                    {selected.mimeType.startsWith("audio/") && <audio controls className="w-full" src={`/api/files/${selected.id}/download`} />}
                    {selected.mimeType.startsWith("image/") && <img alt={selected.name} className="max-h-[420px] max-w-full rounded-xl object-contain" src={`/api/files/${selected.id}/download`} />}
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <h3 className="text-sm font-semibold text-slate-100">Atlas summary</h3>
                        <span className={`rounded-full px-2.5 py-1 text-[10px] ${selected.status === "analyzed" ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-400/10 text-amber-200"}`}>{selected.status === "analyzed" ? "Analysis complete" : "Awaiting analysis"}</span>
                      </div>
                      <p className="rounded-xl border border-white/[.07] bg-slate-950/30 p-4 text-sm leading-7 text-slate-300">{selected.summary}</p>
                    </div>
                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-slate-100">Key information</h3>
                      {selected.keyPoints.length ? <ul className="space-y-2">{selected.keyPoints.map((point, index) => <li key={index} className="flex gap-3 rounded-xl border border-white/[.06] bg-white/[.025] p-3 text-sm leading-6 text-slate-300"><span className="mt-0.5 text-blue-300">✦</span><span>{point}</span></li>)}</ul> : <p className="text-sm text-slate-500">Key points will appear after analysis.</p>}
                    </div>
                    <div className="rounded-xl border border-blue-400/15 bg-blue-500/[.06] p-4">
                      <div className="flex items-start gap-3">
                        <div className="text-xl text-blue-300">✧</div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-blue-100">Let Atlas study this file</p>
                          <p className="mt-1 text-xs leading-5 text-slate-400">Atlas extracts text and creates a searchable summary when the file format supports it. Other file types are stored for preview or download.</p>
                          <button onClick={() => void reanalyze()} disabled={analyzing || !loaded} className="mt-3 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50">{analyzing ? "Analyzing with Ollama…" : selected.status === "analyzed" ? "Refresh analysis" : "Analyze with Atlas"}</button>
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] leading-5 text-slate-500">Stored locally on this computer. Last analyzed: {selected.analyzedAt ? new Date(selected.analyzedAt).toLocaleString() : "Not yet analyzed"}{selected.model ? ` · Model: ${selected.model}` : ""}</p>
                  </div>
                ) : (
                  <div className="flex min-h-[480px] flex-col">
                    <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
                      <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-blue-400/15 bg-blue-500/[.07] p-4">
                        <p className="mb-1 text-xs font-semibold text-blue-200">Atlas · Document intelligence</p>
                        <p className="text-sm leading-6 text-slate-300">Ask me anything about <span className="font-medium text-slate-100">{selected.name}</span>. I'll use the saved document text and remember this conversation when you return.</p>
                      </div>
                      {conversation.map((message, index) => <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}><div className={`max-w-[90%] whitespace-pre-wrap rounded-2xl p-4 text-sm leading-6 ${message.role === "user" ? "rounded-tr-sm border border-blue-400/20 bg-blue-600/20 text-blue-50" : "rounded-tl-sm border border-white/10 bg-white/[.05] text-slate-300"}`}>{message.role === "assistant" && <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-blue-300">Atlas</p>}{message.content}</div></div>)}
                      {asking && <div className="text-xs text-blue-300">Atlas is reviewing the document…</div>}
                    </div>
                    <form onSubmit={askDocument} className="border-t border-white/10 p-4 sm:p-5">
                      <div className="flex items-end gap-2 rounded-xl border border-white/10 bg-slate-950/50 p-2 focus-within:border-blue-400/30">
                        <textarea value={question} onChange={(event) => setQuestion(event.target.value)} rows={2} placeholder="Ask about deadlines, requirements, key ideas…" className="max-h-32 min-h-[48px] flex-1 resize-y bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-slate-500" />
                        <button type="submit" disabled={asking || !question.trim()} className="rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-40">Ask ↗</button>
                      </div>
                      <p className="mt-2 text-[10px] text-slate-500">Answers are grounded in this document. Atlas will tell you when the document doesn't contain an answer.</p>
                    </form>
                  </div>
                )}
              </>
            ) : (
              <div className="flex min-h-[620px] flex-col items-center justify-center px-8 text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl border border-blue-400/15 bg-blue-500/[.08] text-3xl text-blue-300">✧</div>
                <h2 className="text-xl font-semibold text-white">Your knowledge, connected</h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">Choose a document from your library or add your first file. Atlas will build a persistent knowledge profile as you go.</p>
                <button onClick={() => inputRef.current?.click()} className="mt-5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">Add your first document</button>
              </div>
            )}
          </section>
        </div>
        <p className="text-center text-[10px] leading-5 text-slate-600">Atlas local library · Original files, extracted text, summaries, tags, and document conversations are saved in the local .atlas-data folder.</p>
      </div>
    </main>
  );
}

function StatCard({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: string }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[.035] p-4 shadow-lg shadow-black/10 backdrop-blur-xl">
    <div className="flex items-center justify-between"><span className="text-xs text-slate-400">{label}</span><span className="text-lg text-blue-300">{icon}</span></div>
    <p className="mt-2 text-3xl font-semibold tracking-tight text-white">{value}</p>
    <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
  </div>;
}
