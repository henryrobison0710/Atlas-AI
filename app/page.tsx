
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Stats = {
  tasks: number;
  assignments: number;
  research: number;
};

type Course = {
  id: number;
  name: string;
  credits: number;
  grade: string;
};

type WidgetId =
  | "ai"
  | "statistics"
  | "features"
  | "workspace";

const gradePoints: Record<string, number> = {
  "A": 4.0,
  "A-": 3.7,
  "B+": 3.3,
  "B": 3.0,
  "B-": 2.7,
  "C+": 2.3,
  "C": 2.0,
  "C-": 1.7,
  "D+": 1.3,
  "D": 1.0,
  "D-": 0.7,
  "F": 0.0,
};

const defaultWidgets: {
  id: WidgetId;
  name: string;
  description: string;
}[] = [
  {
    id: "ai",
    name: "AI Command Center",
    description: "Your central Atlas assistant",
  },
  {
    id: "statistics",
    name: "Workspace Statistics",
    description: "Tasks, assignments and research",
  },
  {
    id: "features",
    name: "Feature Launcher",
    description: "Quick access to Atlas modules",
  },
  {
    id: "workspace",
    name: "Workspace Overview",
    description: "Your productivity workspace",
  },
];

const features = [
  {
    name: "Assignments",
    description: "Organize academic deadlines",
    icon: "▤",
    href: "/assignments",
    category: "Academic",
  },
  {
    name: "Tasks",
    description: "Manage priorities and projects",
    icon: "✓",
    href: "/tasks",
    category: "Productivity",
  },
  {
    name: "Website Analyzer",
    description: "Research and analyze websites",
    icon: "◎",
    href: "/website-analyzer",
    category: "AI Tools",
  },
  {
    name: "Files",
    description: "Access your workspace resources",
    icon: "▣",
    href: "/files",
    category: "Workspace",
  },
  {
    name: "Settings",
    description: "Manage your Atlas experience",
    icon: "⚙",
    href: "/settings",
    category: "System",
  },
];

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    tasks: 0,
    assignments: 0,
    research: 0,
  });

  const [courses, setCourses] = useState<Course[]>([]);
  const [command, setCommand] = useState("");
  const [agentMessages, setAgentMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentError, setAgentError] = useState("");
  const [customizing, setCustomizing] = useState(false);

  const [enabledWidgets, setEnabledWidgets] = useState<WidgetId[]>([
    "ai",
    "statistics",
    "features",
    "workspace",
  ]);

  const [ready, setReady] = useState(false);

  // Load dashboard data, GPA courses and saved preferences.
  useEffect(() => {
    try {
      const tasks = JSON.parse(
        localStorage.getItem("atlasTasks") || "[]"
      );

      const assignments = JSON.parse(
        localStorage.getItem("atlasAssignments") || "[]"
      );

      const research = JSON.parse(
        localStorage.getItem("atlasResearch") || "[]"
      );

      const savedCourses = JSON.parse(
        localStorage.getItem("atlasGPACourses") || "[]"
      );

      setStats({
        tasks: Array.isArray(tasks)
          ? tasks.filter(
              (t: { completed?: boolean }) => !t.completed
            ).length
          : 0,

        assignments: Array.isArray(assignments)
          ? assignments.length
          : 0,

        research: Array.isArray(research)
          ? research.length
          : 0,
      });

      if (Array.isArray(savedCourses)) {
        setCourses(savedCourses);
      }

      const savedHistory = localStorage.getItem("atlasChatHistory");
      const savedSettings = JSON.parse(localStorage.getItem("atlasSettings") || "{}");
      if (savedSettings.saveHistory !== false && savedHistory) {
        const history = JSON.parse(savedHistory);
        if (Array.isArray(history)) setAgentMessages(history.slice(-12));
      }

      const savedWidgets = localStorage.getItem(
        "atlasDashboardWidgets"
      );

      if (savedWidgets) {
        const parsed = JSON.parse(savedWidgets);

        if (
          Array.isArray(parsed) &&
          parsed.every((id) =>
            defaultWidgets.some((widget) => widget.id === id)
          )
        ) {
          setEnabledWidgets(parsed);
        }
      }
    } catch {
      console.error("Could not load Atlas dashboard data.");
    }

    setReady(true);
  }, []);

  // Save widget preferences.
  useEffect(() => {
    if (ready) {
      localStorage.setItem(
        "atlasDashboardWidgets",
        JSON.stringify(enabledWidgets)
      );
    }
  }, [enabledWidgets, ready]);

  // Calculate GPA from saved courses.
  const totalCredits = courses.reduce(
    (total, course) => total + (Number(course.credits) || 0),
    0
  );

  const totalGradePoints = courses.reduce(
    (total, course) =>
      total +
      (gradePoints[course.grade] ?? 0) *
        (Number(course.credits) || 0),
    0
  );

  const currentGPA =
    totalCredits > 0 ? totalGradePoints / totalCredits : null;

  const toggleWidget = (id: WidgetId) => {
    setEnabledWidgets((current) =>
      current.includes(id)
        ? current.filter((widget) => widget !== id)
        : [...current, id]
    );
  };

  const submitCommand = async () => {
    if (!command.trim() || agentBusy) return;

    const prompt = command.trim();
    setCommand("");
    setAgentError("");
    setAgentBusy(true);
    const userMessage = { role: "user" as const, content: prompt };
    const nextMessages = [...agentMessages, userMessage].slice(-12);
    setAgentMessages(nextMessages);
    localStorage.setItem("atlasLastCommand", prompt);

    try {
      const savedSettings = JSON.parse(localStorage.getItem("atlasSettings") || "{}");
      const tasks = JSON.parse(localStorage.getItem("atlasTasks") || "[]");
      const assignments = JSON.parse(localStorage.getItem("atlasAssignments") || "[]");
      const taskSummary = Array.isArray(tasks) ? tasks.filter((item: { completed?: boolean }) => !item.completed).slice(0, 12).map((item: { name?: string; dueDate?: string; dueTime?: string; priority?: string; category?: string; estimatedMinutes?: number }) => ({
        task: item.name || "Untitled task",
        due: item.dueDate || "No due date",
        time: item.dueTime || "No set time",
        priority: item.priority || "Normal",
        category: item.category || "General",
        estimatedMinutes: item.estimatedMinutes || 30
      })) : [];
      const assignmentSummary = Array.isArray(assignments) ? assignments.slice(0, 8).map((item: { title?: string; course?: string; dueDate?: string; status?: string }) => ({
        assignment: item.title || "Untitled assignment", course: item.course || "No course", due: item.dueDate || "No due date", status: item.status || "Unknown"
      })) : [];
      const workspaceContext = [
        "Current Atlas workspace data (read-only context):",
        `Tasks: ${JSON.stringify(taskSummary)}`,
        `Assignments: ${JSON.stringify(assignmentSummary)}`,
        "Use this context to answer questions and suggest plans. Do not claim to have changed or completed any workspace item."
      ].join("\n");

      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseUrl: savedSettings.ollamaBaseUrl || "http://127.0.0.1:11434",
          model: savedSettings.ollamaModel || "llama3.2",
          prompt: `${prompt}\n\n${workspaceContext}`,
          personality: savedSettings.personality || "balanced",
          responseLength: savedSettings.responseLength || "balanced",
          autonomy: savedSettings.autonomy || "approval",
          history: savedSettings.memoryEnabled !== false ? agentMessages.slice(-8) : []
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Atlas could not complete the request.");

      const updatedMessages = [...nextMessages, { role: "assistant" as const, content: data.reply }].slice(-12);
      setAgentMessages(updatedMessages);
      if (savedSettings.saveHistory !== false) {
        localStorage.setItem("atlasChatHistory", JSON.stringify(updatedMessages));
      }
    } catch (error) {
      setAgentError(error instanceof Error ? error.message : "Atlas encountered an unexpected error.");
    } finally {
      setAgentBusy(false);
    }
  };

  const clearChat = () => {
    if (agentBusy) return;
    const confirmed = window.confirm(
      "Clear this conversation? This will delete the saved Atlas chat history from this browser."
    );
    if (!confirmed) return;
    setAgentMessages([]);
    setAgentError("");
    localStorage.removeItem("atlasChatHistory");
    localStorage.removeItem("atlasLastCommand");
  };

  const totalItems =
    stats.tasks + stats.assignments + stats.research;

  return (
    <main className="mx-auto max-w-[1600px] space-y-8 pb-12">

      {/* DASHBOARD HEADER */}
      <header className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] text-blue-400">
            ATLAS INTELLIGENCE PLATFORM
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            I'm Atlas. What are we working on?
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Your AI agent for planning, research, academics, and getting things done.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-4 py-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-xs text-emerald-300">
              Workspace available
            </span>
          </div>

          <button
            onClick={() => setCustomizing(!customizing)}
            className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10"
          >
            {customizing ? "✓ Done" : "⚙ Customize"}
          </button>
        </div>
      </header>

      {/* AI COMMAND CENTER */}
      {enabledWidgets.includes("ai") && (
        <section className="relative overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-blue-950/80 via-[#101b35]/90 to-[#111827]/90 p-6 shadow-2xl shadow-blue-950/20 backdrop-blur-2xl md:p-9">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />

          <div className="relative max-w-3xl">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-300/20 bg-blue-400/10 text-xl">
                ✦
              </div>

              <div>
                <p className="text-xs font-semibold tracking-widest text-blue-300">
                  ATLAS AI
                </p>
                <p className="text-xs text-slate-400">
                  Your intelligent workspace
                </p>
              </div>
            </div>

            <h2 className="text-2xl font-bold md:text-3xl">
              Let's make progress.
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Research ideas, organize projects, analyze websites
              and prepare your next task.
            </p>

            <textarea
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void submitCommand();
                }
              }}
              placeholder="Ask Atlas to research something, organize a project, or analyze a website... (Enter to send, Shift+Enter for a new line)"
              className="mt-6 min-h-32 w-full resize-y rounded-2xl border border-white/10 bg-black/30 p-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/10"
            />

            <div className="mt-3 flex flex-wrap gap-2">
              {[
                "Help me plan my day using my tasks and deadlines.",
                "Review my upcoming assignments and help me prioritize.",
                "Help me understand a difficult class topic.",
                "Break my current project into manageable steps.",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setCommand(suggestion)}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300 transition hover:border-blue-400/30 hover:bg-blue-500/10 hover:text-blue-200"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {agentError && <p role="alert" className="mt-4 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{agentError}</p>}

            {agentMessages.length > 0 && (
              <>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                    Conversation history
                  </p>
                  <button
                    type="button"
                    onClick={clearChat}
                    disabled={agentBusy}
                    className="rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Clear chat
                  </button>
                </div>
                <div className="mt-3 max-h-[420px] space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-black/20 p-4">
                {agentMessages.map((message, index) => (
                  <div key={index} className={`rounded-xl p-4 text-sm leading-relaxed whitespace-pre-wrap ${message.role === "user" ? "ml-8 bg-blue-500/15 text-blue-100" : "mr-4 border border-white/10 bg-white/[0.04] text-slate-200"}`}>
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">{message.role === "user" ? "You" : "Atlas"}</p>
                    {message.content}
                  </div>
                ))}
                </div>
              </>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Powered by your selected local Ollama model. Configure it in Settings → AI Models.
              </p>

              <button
                onClick={submitCommand}
                disabled={!command.trim() || agentBusy}
                className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {agentBusy ? "Atlas is thinking…" : "Send to Atlas →"}
              </button>
            </div>
          </div>
        </section>
      )}


      {/* ACADEMIC OVERVIEW / GPA */}
      <section className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-cyan-950/60 via-[#101b35]/90 to-[#111827]/90 p-6 shadow-xl shadow-cyan-950/10 backdrop-blur-2xl md:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-cyan-300">
                ACADEMIC CENTER
              </p>

              <h2 className="mt-2 text-2xl font-bold">
                Academic Overview
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Keep track of your grades and academic progress.
              </p>
            </div>

            <span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-xs text-amber-300">
              Manual grade tracking
            </span>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-cyan-300/15 bg-black/20 p-5">
              <p className="text-sm text-slate-400">
                Current GPA
              </p>

              <p className="mt-2 text-4xl font-bold text-cyan-300 tabular-nums">
                {ready
                  ? currentGPA !== null
                    ? currentGPA.toFixed(2)
                    : "--"
                  : "--"}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                {currentGPA !== null
                  ? "Calculated from entered courses"
                  : "Add courses to calculate your GPA"}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <p className="text-sm text-slate-400">
                Courses Tracked
              </p>

              <p className="mt-2 text-4xl font-bold tabular-nums">
                {ready ? courses.length : "--"}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Courses in your GPA calculator
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <p className="text-sm text-slate-400">
                Total Credits
              </p>

              <p className="mt-2 text-4xl font-bold tabular-nums">
                {ready ? totalCredits : "--"}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Credits entered
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-xl text-xs leading-relaxed text-slate-400">
              Your GPA currently uses the grades and credits
              entered in Atlas. Canvas synchronization is not
              connected yet.
            </p>

            <Link
              href="/academic"
              className="rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Open GPA Calculator →
            </Link>
          </div>
        </div>
      </section>

      {/* CUSTOMIZATION PANEL */}
      {customizing && (
        <section className="rounded-2xl border border-blue-400/20 bg-blue-500/[0.06] p-5 backdrop-blur-xl">
          <div className="mb-5">
            <h2 className="text-lg font-bold">
              Customize your dashboard
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Choose which sections appear on your homepage.
              Your preferences are saved automatically.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {defaultWidgets.map((widget) => (
              <label
                key={widget.id}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-slate-950/40 p-4 hover:bg-white/[0.05]"
              >
                <input
                  type="checkbox"
                  checked={enabledWidgets.includes(widget.id)}
                  onChange={() => toggleWidget(widget.id)}
                  className="h-4 w-4 accent-blue-500"
                />

                <div>
                  <p className="text-sm font-semibold">
                    {widget.name}
                  </p>

                  <p className="text-xs text-slate-400">
                    {widget.description}
                  </p>
                </div>
              </label>
            ))}
          </div>

          <button
            onClick={() =>
              setEnabledWidgets(defaultWidgets.map((w) => w.id))
            }
            className="mt-4 text-xs text-blue-400 hover:text-blue-300"
          >
            Restore default dashboard
          </button>
        </section>
      )}

      {/* STATISTICS */}
      {enabledWidgets.includes("statistics") && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">
                Workspace intelligence
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                An overview of your current workspace.
              </p>
            </div>

            <span className="text-xs text-slate-500">
              Live local data
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[
              {
                title: "Active Tasks",
                value: stats.tasks,
                icon: "✓",
                href: "/tasks",
                color: "text-blue-400",
              },
              {
                title: "Assignments",
                value: stats.assignments,
                icon: "▤",
                href: "/assignments",
                color: "text-violet-400",
              },
              {
                title: "Research Requests",
                value: stats.research,
                icon: "◎",
                href: "/website-analyzer",
                color: "text-emerald-400",
              },
            ].map((item) => (
              <Link
                href={item.href}
                key={item.title}
                className="group rounded-2xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-xl transition hover:-translate-y-1 hover:border-blue-400/30 hover:bg-white/[0.06]"
              >
                <div className="flex items-center justify-between">
                  <span className={`text-2xl ${item.color}`}>
                    {item.icon}
                  </span>

                  <span className="text-xs text-slate-500 transition group-hover:text-blue-400">
                    View →
                  </span>
                </div>

                <p className="mt-5 text-3xl font-bold tabular-nums">
                  {item.value}
                </p>

                <p className="mt-1 text-sm text-slate-400">
                  {item.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FEATURE LAUNCHER */}
      {enabledWidgets.includes("features") && (
        <section>
          <div className="mb-5">
            <h2 className="text-xl font-bold">
              Your Atlas applications
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Your connected tools and workspace modules.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {features.map((feature) => (
              <Link
                key={feature.href}
                href={feature.href}
                className="group rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl transition hover:border-blue-400/30 hover:bg-blue-500/[0.06]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-xl text-blue-300">
                    {feature.icon}
                  </span>

                  <span className="text-[10px] uppercase tracking-wider text-slate-500">
                    {feature.category}
                  </span>
                </div>

                <h3 className="mt-5 font-semibold transition group-hover:text-blue-300">
                  {feature.name}
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  {feature.description}
                </p>

                <p className="mt-4 text-xs text-blue-400">
                  Open application →
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* WORKSPACE OVERVIEW */}
      {enabledWidgets.includes("workspace") && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-xl md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">
                Workspace overview
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Your current tracked workspace items.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
              <p className="text-2xl font-bold">
                {totalItems}
              </p>

              <p className="text-xs text-slate-400">
                Total tracked items
              </p>
            </div>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-400">Tasks</p>
              <p className="mt-1 text-lg font-semibold">
                {stats.tasks} active
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Assignments</p>
              <p className="mt-1 text-lg font-semibold">
                {stats.assignments} tracked
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Research</p>
              <p className="mt-1 text-lg font-semibold">
                {stats.research} saved
              </p>
            </div>
          </div>
        </section>
      )}

      {/* EMPTY DASHBOARD */}
      {enabledWidgets.length === 0 && (
        <section className="rounded-2xl border border-dashed border-white/20 p-12 text-center">
          <div className="text-3xl">✦</div>

          <h2 className="mt-4 text-xl font-bold">
            Your workspace is ready.
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Add dashboard sections using Customize.
          </p>

          <button
            onClick={() => setCustomizing(true)}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500"
          >
            Customize dashboard
          </button>
        </section>
      )}

      {/* FOOTER */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-500">
        <p>ATLAS AGENT · PERSONAL EDITION</p>
        <p>Built to grow with you.</p>
      </footer>
    </main>
  );
}
