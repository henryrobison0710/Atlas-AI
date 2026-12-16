
"use client";

import { useEffect, useState } from "react";

type ResearchRequest = {
  id: string;
  url: string;
  objective: string;
  depth: string;
  createdAt: string;
  status: string;
};

export default function WebsiteAnalyzerPage() {
  const [url, setUrl] = useState("");
  const [objective, setObjective] = useState("");
  const [depth, setDepth] = useState("Standard");
  const [requests, setRequests] = useState<ResearchRequest[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("atlasResearch");
    if (saved) {
      try {
        setRequests(JSON.parse(saved));
      } catch {
        console.error("Could not load research history.");
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("atlasResearch", JSON.stringify(requests));
  }, [requests]);

  const addRequest = () => {
    setError("");

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(url);
    } catch {
      setError("Please enter a valid website URL.");
      return;
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      setError("Only HTTP and HTTPS websites are supported.");
      return;
    }

    if (!objective.trim()) {
      setError("Please describe what you want to research.");
      return;
    }

    const request: ResearchRequest = {
      id: crypto.randomUUID(),
      url: parsedUrl.href,
      objective: objective.trim(),
      depth,
      createdAt: new Date().toLocaleString(),
      status: "Awaiting research engine",
    };

    setRequests((previous) => [request, ...previous]);
    setUrl("");
    setObjective("");
    setDepth("Standard");
  };

  const deleteRequest = (id: string) => {
    setRequests((previous) => previous.filter((r) => r.id !== id));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-7">
      <header>
        <p className="text-blue-400 text-sm font-semibold">RESEARCH CENTER</p>
        <h1 className="text-3xl font-bold mt-2">Website Analyzer</h1>
        <p className="text-slate-400 mt-2">
          Prepare websites for research and analysis by Atlas.
        </p>
      </header>

      <section className="bg-gradient-to-r from-blue-950 to-slate-900 border border-blue-900/50 rounded-2xl p-7">
        <h2 className="text-2xl font-bold">Start a research request</h2>
        <p className="text-slate-400 mt-2 mb-6">
          Tell Atlas what website to investigate and what information you need.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm mb-2">Website URL</label>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-4 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Research objective</label>
            <textarea
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="What should Atlas investigate? Example: Analyze the company's services, pricing, target market, and competitors."
              className="w-full min-h-32 bg-slate-950 border border-slate-700 rounded-xl p-4 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Research depth</label>
            <select
              value={depth}
              onChange={(e) => setDepth(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3"
            >
              <option>Quick</option>
              <option>Standard</option>
              <option>Deep Research</option>
            </select>
          </div>

          {error && (
            <p className="text-red-400 text-sm">{error}</p>
          )}

          <button
            onClick={addRequest}
            className="bg-blue-600 hover:bg-blue-500 rounded-xl px-6 py-3 font-semibold"
          >
            + Prepare Research Request
          </button>

          <p className="text-xs text-slate-400">
            This currently saves a research request locally. It does not
            retrieve or analyze website content yet.
          </p>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-4">Research history</h2>

        {requests.length === 0 ? (
          <div className="bg-slate-900 rounded-xl p-10 text-center text-slate-400">
            No research requests yet.
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => (
              <div
                key={request.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold break-all">{request.url}</h3>
                    <p className="text-slate-400 text-sm mt-2">
                      {request.objective}
                    </p>
                    <p className="text-xs text-slate-500 mt-3">
                      {request.depth} · {request.createdAt}
                    </p>
                  </div>

                  <span className="text-xs bg-yellow-950 text-yellow-300 rounded-full px-3 py-2 h-fit">
                    {request.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-3 mt-5">
                  <a
                    href={request.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-blue-600 hover:bg-blue-500 rounded-lg px-4 py-2 text-sm"
                  >
                    Open Website ↗
                  </a>

                  <button
                    onClick={() => deleteRequest(request.id)}
                    className="bg-slate-800 hover:bg-red-950 text-red-300 rounded-lg px-4 py-2 text-sm"
                  >
                    Delete Request
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
