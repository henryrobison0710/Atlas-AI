
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { atlasFeatures } from "../lib/feature-registry";

const navigation = [
  { name: "Dashboard", href: "/", icon: "⌂", alwaysVisible: true },
  { name: "Assignments", href: "/assignments", icon: "▤" },
  { name: "Files", href: "/files", icon: "▣" },
  { name: "Tasks", href: "/tasks", icon: "✓" },
  { name: "Website Analyzer", href: "/website-analyzer", icon: "◎" },
  { name: "Feature Center", href: "/features", icon: "✧", alwaysVisible: true },
  { name: "Settings", href: "/settings", icon: "⚙", alwaysVisible: true },
];

export default function Sidebar() {
  const pathname = usePathname();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [enabledFeatures, setEnabledFeatures] = useState<string[]>([]);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

  useEffect(() => {
    const loadFeatures = () => {
      const saved = localStorage.getItem("atlasEnabledFeatures");

      if (saved) {
        try {
          const parsed = JSON.parse(saved);

          if (Array.isArray(parsed)) {
            setEnabledFeatures(parsed);
          }
        } catch {
          console.error("Could not load Atlas feature preferences.");
        }
      } else {
        setEnabledFeatures(
          atlasFeatures
            .filter((feature) => feature.defaultEnabled)
            .map((feature) => feature.id)
        );
      }

      setPreferencesLoaded(true);
    };

    loadFeatures();

    window.addEventListener("storage", loadFeatures);
    window.addEventListener("atlas-features-updated", loadFeatures);

    return () => {
      window.removeEventListener("storage", loadFeatures);
      window.removeEventListener("atlas-features-updated", loadFeatures);
    };
  }, []);

  const visibleNavigation = navigation.filter((item) => {
    if (item.alwaysVisible) return true;

    const matchingFeature = atlasFeatures.find(
      (feature) => feature.href === item.href
    );

    return (
      matchingFeature &&
      (!preferencesLoaded ||
        enabledFeatures.includes(matchingFeature.id))
    );
  });

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {/* Mobile navigation header */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-white/10 bg-[#0b1220]/80 backdrop-blur-xl">
        <Link href="/" className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-blue-600 flex items-center justify-center font-bold">
            A
          </div>
          <span className="font-bold text-lg">Atlas Agent</span>
        </Link>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
          aria-expanded={mobileOpen}
          className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 hover:bg-white/10"
        >
          {mobileOpen ? "✕" : "☰"}
        </button>
      </header>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          h-screen w-72
          border-r border-white/10
          bg-[#0b1220]/95 backdrop-blur-2xl
          shadow-2xl shadow-black/30
          transition-all duration-300 ease-in-out
          flex flex-col p-5 text-white
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
          ${collapsed ? "md:w-20" : "md:w-64"}
          md:sticky md:top-0 md:translate-x-0
          md:shrink-0 md:bg-[#0b1220]/75
        `}
      >
        {/* Brand */}
        <div className="flex items-center justify-between mb-10">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 min-w-0"
          >
            <div className="h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xl font-bold shadow-lg shadow-blue-900/40">
              A
            </div>

            {!collapsed && (
              <div className="overflow-hidden">
                <h1 className="text-lg font-bold tracking-tight">
                  Atlas Agent
                </h1>
                <p className="text-xs text-slate-400">
                  Personal AI workspace
                </p>
              </div>
            )}
          </Link>

          {/* Desktop collapse button */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar width"
            aria-expanded={!collapsed}
            className="hidden md:block rounded-lg p-2 text-slate-400 hover:text-white hover:bg-white/10"
          >
            {collapsed ? "→" : "←"}
          </button>

          {/* Mobile close button */}
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="md:hidden rounded-lg p-2 text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Navigation heading */}
        <div className="mb-3">
          {!collapsed && (
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500 font-semibold">
              Workspace
            </p>
          )}
        </div>

        {/* Navigation links */}
        <nav className="space-y-2">
          {visibleNavigation.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.name : undefined}
                className={`
                  relative flex items-center gap-3 rounded-xl
                  px-4 py-3 transition-all duration-200
                  ${
                    active
                      ? "bg-blue-500/15 text-blue-300 border border-blue-400/20 shadow-lg shadow-blue-950/20"
                      : "border border-transparent text-slate-400 hover:bg-white/[0.06] hover:text-white"
                  }
                `}
              >
                <span className="text-xl w-5 text-center shrink-0">
                  {item.icon}
                </span>

                {!collapsed && (
                  <span className="text-sm font-medium whitespace-nowrap">
                    {item.name}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Agent status */}
        <div className="mt-auto pt-8">
          <div className="rounded-xl border border-blue-400/15 bg-blue-500/[0.06] p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]" />

              {!collapsed && (
                <span className="text-sm font-semibold">
                  Agent workspace
                </span>
              )}
            </div>

            {!collapsed && (
              <p className="text-xs text-slate-400 leading-relaxed">
                Your personal AI workspace is ready to grow.
              </p>
            )}
          </div>

          {!collapsed && (
            <div className="mt-5 text-[10px] tracking-widest text-slate-600">
              ATLAS AGENT · PERSONAL EDITION
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
