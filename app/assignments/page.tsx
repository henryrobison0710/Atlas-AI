"use client";

import { useEffect, useState, type FormEvent } from "react";

type Assignment = {
  id: string;
  title: string;
  course: string;
  dueDate: string;
  status: "Not started" | "In progress" | "Completed";
};

const STORAGE_KEY = "atlasAssignments";

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [dueDate, setDueDate] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (Array.isArray(saved)) setAssignments(saved);
    } catch {
      console.warn("Atlas assignments could not be loaded.");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments));
  }, [assignments, loaded]);

  function addAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;

    setAssignments((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        title: title.trim(),
        course: course.trim(),
        dueDate,
        status: "Not started",
      },
    ]);
    setTitle("");
    setCourse("");
    setDueDate("");
  }

  function updateStatus(id: string, status: Assignment["status"]) {
    setAssignments((current) =>
      current.map((assignment) =>
        assignment.id === id ? { ...assignment, status } : assignment
      )
    );
  }

  function removeAssignment(id: string) {
    setAssignments((current) =>
      current.filter((assignment) => assignment.id !== id)
    );
  }

  const sortedAssignments = [...assignments].sort((a, b) =>
    (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31")
  );

  return (
    <main className="mx-auto max-w-5xl space-y-7">
      <header>
        <p className="text-xs font-semibold tracking-[0.25em] text-blue-400">ATLAS ACADEMIC WORKSPACE</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Assignments</h1>
        <p className="mt-2 text-sm text-slate-400">Keep coursework, due dates, and progress organized in one place.</p>
      </header>

      <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl md:p-6">
        <h2 className="text-lg font-semibold">Add an assignment</h2>
        <form onSubmit={addAssignment} className="mt-4 grid gap-3 md:grid-cols-2">
          <input value={title} onChange={(event) => setTitle(event.target.value)} required placeholder="Assignment name" className="rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm outline-none focus:border-blue-400/50" />
          <input value={course} onChange={(event) => setCourse(event.target.value)} placeholder="Course (optional)" className="rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm outline-none focus:border-blue-400/50" />
          <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm outline-none focus:border-blue-400/50" />
          <button type="submit" className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500">Add assignment</button>
        </form>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl md:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Your assignments</h2>
          <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400">{assignments.length} total</span>
        </div>
        {!loaded ? (
          <p className="mt-5 text-sm text-slate-400">Loading assignments…</p>
        ) : sortedAssignments.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-white/15 p-8 text-center">
            <p className="font-medium">No assignments yet</p>
            <p className="mt-1 text-sm text-slate-400">Add your first assignment above to start tracking coursework.</p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-white/10">
            {sortedAssignments.map((assignment) => (
              <article key={assignment.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <h3 className="font-medium">{assignment.title}</h3>
                  <p className="mt-1 text-xs text-slate-400">{assignment.course || "No course"}{assignment.dueDate ? ` · Due ${assignment.dueDate}` : " · No due date"}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select aria-label={`Status for ${assignment.title}`} value={assignment.status} onChange={(event) => updateStatus(assignment.id, event.target.value as Assignment["status"])} className="rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-xs">
                    <option>Not started</option>
                    <option>In progress</option>
                    <option>Completed</option>
                  </select>
                  <button type="button" onClick={() => removeAssignment(assignment.id)} className="rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10">Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <p className="text-xs text-slate-500">Assignments are currently saved in this browser on this device.</p>
    </main>
  );
}
