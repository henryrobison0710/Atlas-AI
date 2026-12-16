
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  atlasFeatures,
  type FeatureCategory,
} from "../lib/feature-registry";

const categories: FeatureCategory[] = [
  "Academic",
  "Productivity",
  "AI Tools",
  "Personal",
  "Career",
];

export default function FeaturesPage() {
  const [enabledFeatures, setEnabledFeatures] = useState<string[]>(
    atlasFeatures
      .filter((feature) => feature.defaultEnabled)
      .map((feature) => feature.id)
  );

  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("atlasEnabledFeatures");

    if (saved) {
      try {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setEnabledFeatures(parsed);
        }
      } catch {
        console.error("Could not load saved Atlas features.");
      }
    }

    setLoaded(true);
  }, []);

  function toggleFeature(id: string) {
    const updated = enabledFeatures.includes(id)
      ? enabledFeatures.filter((featureId) => featureId !== id)
      : [...enabledFeatures, id];

    setEnabledFeatures(updated);

    localStorage.setItem(
      "atlasEnabledFeatures",
      JSON.stringify(updated)
    );

    window.dispatchEvent(new Event("atlas-features-updated"));
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="space-y-3">
        <p className="text-sm font-medium uppercase tracking-[0.25em] text-cyan-400">
          Atlas Workspace
        </p>

        <h1 className="text-4xl font-semibold tracking-tight">
          Feature Center
        </h1>

        <p className="max-w-2xl text-gray-400">
          Customize your Atlas workspace. Explore available tools
          and choose the features you want to use.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className="text-sm text-gray-400">Available features</p>
          <p className="mt-2 text-3xl font-semibold">
            {atlasFeatures.length}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className="text-sm text-gray-400">Enabled features</p>
          <p className="mt-2 text-3xl font-semibold text-cyan-400">
            {loaded ? enabledFeatures.length : "--"}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className="text-sm text-gray-400">Categories</p>
          <p className="mt-2 text-3xl font-semibold">
            {categories.length}
          </p>
        </div>
      </section>

      {categories.map((category) => {
        const features = atlasFeatures.filter(
          (feature) => feature.category === category
        );

        if (features.length === 0) return null;

        return (
          <section key={category} className="space-y-4">
            <h2 className="text-xl font-semibold">{category}</h2>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {features.map((feature) => {
                const enabled = enabledFeatures.includes(feature.id);

                return (
                  <article
                    key={feature.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition hover:border-cyan-400/30 hover:bg-white/[0.06]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">
                          {feature.name}
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-gray-400">
                          {feature.description}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs ${
                          enabled
                            ? "bg-cyan-400/10 text-cyan-300"
                            : "bg-white/10 text-gray-400"
                        }`}
                      >
                        {enabled ? "Enabled" : "Disabled"}
                      </span>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3">
                      <button
                        onClick={() => toggleFeature(feature.id)}
                        className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                          enabled
                            ? "border border-white/15 text-gray-300 hover:bg-white/10"
                            : "bg-cyan-400 text-slate-950 hover:bg-cyan-300"
                        }`}
                      >
                        {enabled ? "Disable" : "Enable"}
                      </button>

                      {enabled && feature.href !== "/settings" && (
                        <Link
                          href={feature.href}
                          className="text-sm text-cyan-300 hover:text-cyan-200"
                        >
                          Open feature →
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
