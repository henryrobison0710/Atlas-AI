
"use client";

import { useEffect, useState } from "react";

type Assignment = {
  id: string;
  title: string;
  course: string;
  dueDate: string;
  status: string;
};

export default function AssignmentsPage() {
  const [items, setItems] = useState<Assignment[]>([]);
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    const saved = localStorage.getItem("atlasAssignments");
    if (saved) {
      try {
        setItems(JSON.parse(saved));
      } catch {
        console.error("Could not load assignments.");
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("atlasAssignments", JSON.stringify(items));
  }, [items]);

  const addAssignment = () => {
    if (!title.trim()) return;

    setItems((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        title: title.trim(),
        course: course.trim(),
        dueDate,
        status: "In Progress",
      },
    ]);

    setTitle("");
    setCourse("");
    setDueDate("");
  };

  const updateStatus = (id: string, status: string) => {
    setItems((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, status } : item
      )
    );
  };

  const removeAssignment = (id: string) => {
    setItems((previous) => previous.filter((item) => item.id !== id));
  };

  const filtered = items.filter((item) =>
    filter === "All" ? true : item.status === filter
  );

  return (
    <div className="max-w-6xl mx-auto space-y-7">
      <header>
        <p className="text-blue-400 text-sm font-semibold">ACADEMIC WORKSPACE</p>
        <h1 className="text-3xl font-bold mt-2">Assignments</h1>
        <p className="text-slate-400 mt-2">
          Manage deadlines and track your academic progress.
        </p>
      </header>

      <div className="grid sm:grid-cols-3 gap-4">
        {[
          ["Total", items.length],
          ["In Progress", items.filter((i) => i.status === "In Progress").length],
          ["Completed", items.filter((i) => i.status === "Completed").length],
        ].map(([label, count]) => (
          <div key={label} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <p className="text-slate-400 text-sm">{label}</p>
            <p className="text-3xl font-bold mt-2">{count}</p>
          </div>
        ))}
      </div>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-5">Add assignment</h2>

        <div className="grid md:grid-cols-3 gap-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Assignment title"
            className="bg-slate-950 border border-slate-700 rounded-xl p-3"
          />

          <input
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            placeholder="Course name"
            className="bg-slate-950 border border-slate-700 rounded-xl p-3"
          />

          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl p-3 text-white"
          />
        </div>

        <button
          onClick={addAssignment}
          disabled={!title.trim()}
          className="mt-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 rounded-xl px-6 py-3 font-semibold"
        >
          + Add Assignment
        </button>
      </section>

      <section>
        <div className="flex flex-wrap justify-between gap-4 mb-5">
          <h2 className="text-xl font-bold">Assignment queue</h2>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg p-2"
          >
            <option>All</option>
            <option>In Progress</option>
            <option>Completed</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-slate-900 rounded-xl p-10 text-center text-slate-400">
            No assignments found. Add one above.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-wrap justify-between items-center gap-4">
                <div>
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="text-sm text-slate-400 mt-1">
                    {item.course || "No course"} · Due: {item.dueDate || "No deadline"}
                  </p>
                </div>

                <div className="flex gap-3 items-center">
                  <select
                    value={item.status}
                    onChange={(e) => updateStatus(item.id, e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm"
                  >
                    <option>In Progress</option>
                    <option>Completed</option>
                  </select>

                  <button
                    onClick={() => removeAssignment(item.id)}
                    className="text-red-400 hover:text-red-300 text-sm"
                  >
                    Delete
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
