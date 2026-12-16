"use client";

import { useEffect, useMemo, useState } from "react";

type Priority = "Low" | "Medium" | "High" | "Urgent";
type Task = {
  id: string;
  name: string;
  dueDate: string;
  dueTime: string;
  priority: Priority;
  category: string;
  description: string;
  estimatedMinutes: number;
  completed: boolean;
  createdAt: string;
};

const STORAGE_KEY = "atlasTasks";
const emptyForm = {
  name: "",
  dueDate: "",
  dueTime: "",
  priority: "Medium" as Priority,
  category: "Personal",
  description: "",
  estimatedMinutes: 30,
};

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : String(Date.now()) + Math.random().toString(36).slice(2);
}

function normalizeTask(item: Partial<Task> & { name?: string; dueDate?: string; priority?: string }, index: number): Task {
  const priorities: Priority[] = ["Low", "Medium", "High", "Urgent"];
  return {
    id: item.id || "legacy-" + index + "-" + makeId(),
    name: item.name || "Untitled task",
    dueDate: item.dueDate || "",
    dueTime: item.dueTime || "",
    priority: priorities.includes(item.priority as Priority) ? item.priority as Priority : "Medium",
    category: item.category || "Personal",
    description: item.description || "",
    estimatedMinutes: Number(item.estimatedMinutes) > 0 ? Number(item.estimatedMinutes) : 30,
    completed: Boolean(item.completed),
    createdAt: item.createdAt || new Date().toISOString(),
  };
}

function dueTimestamp(task: Task) {
  if (!task.dueDate) return Number.POSITIVE_INFINITY;
  return new Date(task.dueDate + "T" + (task.dueTime || "23:59")).getTime();
}

function formatDue(task: Task) {
  if (!task.dueDate) return "No due date";
  const date = new Date(task.dueDate + "T00:00:00");
  const dateText = date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  if (!task.dueTime) return dateText;
  const time = new Date("2000-01-01T" + task.dueTime).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return dateText + " · " + time;
}

function isOverdue(task: Task) {
  return !task.completed && Boolean(task.dueDate) && dueTimestamp(task) < Date.now();
}

function priorityStyle(priority: Priority) {
  if (priority === "Urgent") return "border-rose-400/30 bg-rose-400/10 text-rose-300";
  if (priority === "High") return "border-orange-400/30 bg-orange-400/10 text-orange-300";
  if (priority === "Low") return "border-slate-400/20 bg-slate-400/10 text-slate-300";
  return "border-blue-400/25 bg-blue-400/10 text-blue-300";
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filter, setFilter] = useState("Active");
  const [sort, setSort] = useState("Manual");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (Array.isArray(saved)) setTasks(saved.map((item, index) => normalizeTask(item, index)));
    } catch {
      setTasks([]);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks, loaded]);

  const categories = useMemo(() => ["All", ...Array.from(new Set(tasks.map((task) => task.category))).sort()], [tasks]);

  const filteredTasks = useMemo(() => {
    let result = tasks.filter((task) => {
      const matchesFilter =
        filter === "All" ||
        (filter === "Active" && !task.completed) ||
        (filter === "Completed" && task.completed) ||
        (filter === "Today" && !task.completed && task.dueDate === new Date().toISOString().slice(0, 10)) ||
        (filter === "Upcoming" && !task.completed && Boolean(task.dueDate) && dueTimestamp(task) >= Date.now()) ||
        (filter === "Overdue" && isOverdue(task));
      const matchesCategory = categoryFilter === "All" || task.category === categoryFilter;
      const matchesSearch = (task.name + " " + task.description + " " + task.category).toLowerCase().includes(search.toLowerCase());
      return matchesFilter && matchesCategory && matchesSearch;
    });
    if (sort === "Due date") result = [...result].sort((a, b) => dueTimestamp(a) - dueTimestamp(b));
    if (sort === "Priority") {
      const rank: Record<Priority, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
      result = [...result].sort((a, b) => rank[a.priority] - rank[b.priority]);
    }
    if (sort === "Recently added") result = [...result].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return result;
  }, [tasks, filter, categoryFilter, search, sort]);

  const activeCount = tasks.filter((task) => !task.completed).length;
  const completedCount = tasks.filter((task) => task.completed).length;
  const overdueCount = tasks.filter(isOverdue).length;

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const saveTask = () => {
    if (!form.name.trim()) return;
    if (editingId) {
      setTasks((current) => current.map((task) => task.id === editingId ? { ...task, ...form, name: form.name.trim() } : task));
    } else {
      const task: Task = { ...form, id: makeId(), name: form.name.trim(), completed: false, createdAt: new Date().toISOString() };
      setTasks((current) => [...current, task]);
    }
    resetForm();
  };

  const editTask = (task: Task) => {
    setForm({
      name: task.name,
      dueDate: task.dueDate,
      dueTime: task.dueTime,
      priority: task.priority,
      category: task.category,
      description: task.description,
      estimatedMinutes: task.estimatedMinutes,
    });
    setEditingId(task.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleComplete = (id: string) => {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, completed: !task.completed } : task));
  };

  const deleteTask = (id: string) => {
    setTasks((current) => current.filter((task) => task.id !== id));
  };

  const moveTask = (id: string, direction: -1 | 1) => {
    setTasks((current) => {
      const index = current.findIndex((task) => task.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      const temp = next[index];
      next[index] = next[nextIndex];
      next[nextIndex] = temp;
      return next;
    });
  };

  const reorderTask = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    setTasks((current) => {
      const next = [...current];
      const from = next.findIndex((task) => task.id === draggedId);
      const to = next.findIndex((task) => task.id === targetId);
      if (from < 0 || to < 0) return current;
      const moved = next.splice(from, 1)[0];
      next.splice(to, 0, moved);
      return next;
    });
    setDraggedId(null);
  };

  const fieldClass = "mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-sm text-[var(--foreground)] placeholder:text-slate-500 outline-none transition focus:border-blue-400/50";
  const panelClass = "rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl md:p-6";

  return (
    <main className="mx-auto max-w-6xl space-y-7 pb-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] text-blue-400">ATLAS PRODUCTIVITY</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Task manager</h1>
          <p className="mt-2 text-sm text-slate-400">Plan your work, set exact deadlines, and keep your priorities in order.</p>
        </div>
        <button onClick={() => { setShowForm((value) => !value); setEditingId(null); setForm(emptyForm); }} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500">
          {showForm && !editingId ? "Close form" : "+ New task"}
        </button>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className={panelClass}><p className="text-xs text-slate-400">Active tasks</p><p className="mt-2 text-3xl font-bold tabular-nums">{activeCount}</p></div>
        <div className={panelClass}><p className="text-xs text-slate-400">Completed</p><p className="mt-2 text-3xl font-bold tabular-nums">{completedCount}</p></div>
        <div className={panelClass}><p className="text-xs text-slate-400">Overdue</p><p className={"mt-2 text-3xl font-bold tabular-nums " + (overdueCount ? "text-rose-400" : "")}>{overdueCount}</p></div>
      </section>

      {showForm && (
        <section className={panelClass}>
          <div className="mb-5 flex items-center justify-between gap-3">
            <div><h2 className="text-xl font-semibold">{editingId ? "Edit task" : "Create a task"}</h2><p className="mt-1 text-sm text-slate-400">Add a deadline, time, priority and any useful context.</p></div>
            <button onClick={resetForm} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400 hover:bg-white/5">Cancel</button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-medium md:col-span-2">Task name<input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") saveTask(); }} placeholder="e.g. Finish accounting practice exam" className={fieldClass} /></label>
            <label className="text-sm font-medium">Due date<input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className={fieldClass} /></label>
            <label className="text-sm font-medium">Due time<input type="time" value={form.dueTime} onChange={(e) => setForm({ ...form, dueTime: e.target.value })} className={fieldClass} /></label>
            <label className="text-sm font-medium">Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })} className={fieldClass}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></label>
            <label className="text-sm font-medium">Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={fieldClass}>{["Personal", "School", "Work", "Project", "Errand", "Health", "Other"].map((category) => <option key={category}>{category}</option>)}</select></label>
            <label className="text-sm font-medium">Estimated time<select value={form.estimatedMinutes} onChange={(e) => setForm({ ...form, estimatedMinutes: Number(e.target.value) })} className={fieldClass}><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={45}>45 minutes</option><option value={60}>1 hour</option><option value={90}>1.5 hours</option><option value={120}>2 hours</option><option value={180}>3 hours</option><option value={240}>4 hours</option></select></label>
            <label className="text-sm font-medium md:col-span-2">Notes<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="Add details, links or steps to remember..." className={fieldClass + " resize-y"} /></label>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={saveTask} disabled={!form.name.trim()} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-40">{editingId ? "Save changes" : "Add task"}</button>
            <button onClick={resetForm} className="rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 hover:bg-white/5">Cancel</button>
          </div>
        </section>
      )}

      <section className={panelClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-xl font-semibold">Your tasks</h2><p className="mt-1 text-sm text-slate-400">{filteredTasks.length} shown · Drag tasks to reorder, or use the arrows.</p></div>
          <label className="text-xs text-slate-400">Sort by<select value={sort} onChange={(e) => setSort(e.target.value)} className="ml-2 rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-sm text-[var(--foreground)]"><option>Manual</option><option>Due date</option><option>Priority</option><option>Recently added</option></select></label>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks, notes or categories..." className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-[var(--foreground)] placeholder:text-slate-500 outline-none focus:border-blue-400/50" />
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-sm text-[var(--foreground)]"><option value="All">All categories</option>{categories.filter((item) => item !== "All").map((item) => <option key={item}>{item}</option>)}</select>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {["Active", "Today", "Upcoming", "Overdue", "Completed", "All"].map((item) => <button key={item} onClick={() => setFilter(item)} className={"rounded-full border px-3 py-2 text-xs font-medium transition " + (filter === item ? "border-blue-400/40 bg-blue-500/15 text-blue-300" : "border-white/10 text-slate-400 hover:bg-white/5")}>{item}{item === "Overdue" && overdueCount > 0 ? " · " + overdueCount : ""}</button>)}
        </div>

        <div className="mt-5 space-y-3">
          {!loaded ? <p className="py-10 text-center text-sm text-slate-400">Loading your tasks…</p> :
            filteredTasks.length === 0 ? <div className="rounded-xl border border-dashed border-white/15 px-5 py-12 text-center"><p className="text-lg font-semibold">Nothing here right now</p><p className="mt-2 text-sm text-slate-400">{filter === "Active" ? "Create a task to start organizing your work." : "Try another filter or search."}</p><button onClick={() => { setFilter("Active"); setCategoryFilter("All"); setSearch(""); setShowForm(true); }} className="mt-4 text-sm font-semibold text-blue-400 hover:text-blue-300">Create a task →</button></div> :
            filteredTasks.map((task, index) => (
              <article key={task.id} draggable={sort === "Manual"} onDragStart={() => setDraggedId(task.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => reorderTask(task.id)} onDragEnd={() => setDraggedId(null)} className={"rounded-xl border border-white/10 bg-slate-950/30 p-4 transition " + (draggedId === task.id ? "opacity-40" : "hover:border-blue-400/25")}>
                <div className="flex items-start gap-3">
                  <button onClick={() => toggleComplete(task.id)} aria-label={task.completed ? "Mark task active" : "Complete task"} className={"mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs transition " + (task.completed ? "border-emerald-400 bg-emerald-500 text-white" : "border-slate-500 hover:border-emerald-400")}>{task.completed ? "✓" : ""}</button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={"font-semibold " + (task.completed ? "text-slate-500 line-through" : "text-[var(--foreground)]")}>{task.name}</h3>
                      <span className={"rounded-full border px-2.5 py-1 text-[10px] font-semibold " + priorityStyle(task.priority)}>{task.priority}</span>
                      <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-slate-400">{task.category}</span>
                      {isOverdue(task) && <span className="rounded-full border border-rose-400/25 bg-rose-400/10 px-2.5 py-1 text-[10px] font-semibold text-rose-300">Overdue</span>}
                    </div>
                    <p className={"mt-2 text-xs " + (isOverdue(task) ? "text-rose-300" : "text-slate-400")}>◷ {formatDue(task)} <span className="mx-1">·</span> ◴ {task.estimatedMinutes >= 60 ? (task.estimatedMinutes / 60) + " hr" + (task.estimatedMinutes >= 120 ? "s" : "") : task.estimatedMinutes + " min"} estimated</p>
                    {task.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-400">{task.description}</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                    <button onClick={() => moveTask(task.id, -1)} title="Move up" aria-label="Move task up" className="rounded-lg border border-white/10 px-2 py-2 text-xs text-slate-400 hover:bg-white/5">↑</button>
                    <button onClick={() => moveTask(task.id, 1)} title="Move down" aria-label="Move task down" className="rounded-lg border border-white/10 px-2 py-2 text-xs text-slate-400 hover:bg-white/5">↓</button>
                    <button onClick={() => editTask(task)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5">Edit</button>
                    <button onClick={() => deleteTask(task.id)} className="rounded-lg border border-rose-400/20 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10">Delete</button>
                  </div>
                </div>
              </article>
            ))}
        </div>
      </section>
    </main>
  );
}
