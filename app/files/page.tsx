"use client";

import { useState } from "react";

export default function FilesPage() {
  const [files, setFiles] = useState<string[]>([]);

  const handleFile = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setFiles((prev) => [...prev, file.name]);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white p-10">

      <h1 className="text-4xl font-bold mb-6">
        Files
      </h1>

      <div className="bg-slate-900 p-6 rounded-xl mb-6">
        <h2 className="text-xl font-bold mb-4">
          Upload Files
        </h2>

        <input
          type="file"
          onChange={handleFile}
        />
      </div>

      <div className="bg-slate-900 p-6 rounded-xl mb-6">

        <h2 className="text-xl font-bold mb-4">
          My Files
        </h2>

        {files.length === 0 ? (
          <p>No files uploaded.</p>
        ) : (
          <ul>
            {files.map((file, i) => (
              <li key={i}>
                📄 {file}
              </li>
            ))}
          </ul>
        )}

      </div>

      <div className="bg-slate-900 p-6 rounded-xl">

        <h2 className="text-xl font-bold mb-4">
          File Analysis
        </h2>

        <p>
          Future analysis results will appear here.
        </p>

      </div>

    </main>
  );
}