
"use client";

import { useEffect, useState } from "react";

type Settings = {
  theme: string;
  approvalRequired: boolean;
  researchEnabled: boolean;
  saveHistory: boolean;
  notifications: boolean;
};

const defaults: Settings = {
  theme: "Dark",
  approvalRequired: true,
  researchEnabled: true,
  saveHistory: true,
  notifications: true,
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>(defaults);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("atlasSettings");
    if (stored) {
      try {
        setSettings({ ...defaults, ...JSON.parse(stored) });
      } catch {
        console.error("Could not load settings.");
      }
    }
  }, []);

  const update = (key: keyof Settings, value: string | boolean) => {
    setSettings((previous) => ({ ...previous, [key]: value }));
    setSaved(false);
  };

  const saveSettings = () => {
    localStorage.setItem("atlasSettings", JSON.stringify(settings));
    setSaved(true);
  };

  const resetSettings = () => {
    setSettings(defaults);
    localStorage.setItem("atlasSettings", JSON.stringify(defaults));
    setSaved(true);
  };

  const Toggle = ({
    label,
    description,
    setting,
  }: {
    label: string;
    description: string;
    setting: keyof Settings;
  }) => (
    <div className="flex justify-between items-center gap-4 py-4 border-b border-slate-800">
      <div>
        <h3 className="font-semibold">{label}</h3>
        <p className="text-sm text-slate-400 mt-1">{description}</p>
      </div>
      <input
        type="checkbox"
        checked={settings[setting] as boolean}
        onChange={(e) => update(setting, e.target.checked)}
        className="h-5 w-5 accent-blue-500"
      />
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-7">
      <header>
        <p className="text-blue-400 text-sm font-semibold">PREFERENCES</p>
        <h1 className="text-3xl font-bold mt-2">Settings</h1>
        <p className="text-slate-400 mt-2">
          Customize your Atlas Agent workspace.
        </p>
      </header>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-3">Appearance</h2>
        <p className="text-sm text-slate-400 mb-4">
          Choose your workspace appearance.
        </p>

        <select
          value={settings.theme}
          onChange={(e) => update("theme", e.target.value)}
          className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3"
        >
          <option>Dark</option>
          <option>Light</option>
        </select>
        <p className="text-xs text-slate-500 mt-2">
          Theme preference is saved. Applying the light theme across the
          application will be implemented in a later update.
        </p>
      </section>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-2">Agent behavior</h2>
        <Toggle
          label="Require approval"
          description="Require your permission before external actions."
          setting="approvalRequired"
        />
        <Toggle
          label="Enable research preferences"
          description="Allow research requests to be prepared."
          setting="researchEnabled"
        />
      </section>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-2">Privacy and security</h2>
        <Toggle
          label="Save activity history"
          description="Store your local workspace history."
          setting="saveHistory"
        />
        <Toggle
          label="Notifications"
          description="Enable notification preferences."
          setting="notifications"
        />
        <p className="text-xs text-slate-500 mt-4">
          These are local preferences, not yet connected to a secure
          server-side permission system.
        </p>
      </section>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={saveSettings}
          className="bg-blue-600 hover:bg-blue-500 px-6 py-3 rounded-xl font-semibold"
        >
          Save Settings
        </button>

        <button
          onClick={resetSettings}
          className="bg-slate-800 hover:bg-slate-700 px-6 py-3 rounded-xl"
        >
          Reset Defaults
        </button>
      </div>

      {saved && (
        <p className="text-emerald-400 text-sm">
          ✓ Your preferences have been saved locally.
        </p>
      )}
    </div>
  );
}
