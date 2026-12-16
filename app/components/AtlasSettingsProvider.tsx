"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type AtlasSettings = {
  displayName: string;
  language: string;
  theme: "dark" | "light" | "system";
  contrast: "auto" | "light-text" | "dark-text";
  accent: "blue" | "violet" | "cyan" | "emerald";
  glass: "subtle" | "balanced" | "strong";
  animations: boolean;
  dyslexiaFont: boolean;
  reducedMotion: boolean;
  focusMode: boolean;
  fontScale: "small" | "medium" | "large";
  fontFamily: string;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  backgroundImage: string;
  backgroundOverlay: number;
  panelOpacity: number;
  personality: "balanced" | "friendly" | "professional" | "concise";
  responseLength: "concise" | "balanced" | "detailed";
  autonomy: "approval" | "guided" | "manual";
  memoryEnabled: boolean;
  provider: "ollama";
  ollamaBaseUrl: string;
  ollamaModel: string;
  notifications: boolean;
  reminders: boolean;
  researchUpdates: boolean;
  saveHistory: boolean;
  usageAnalytics: boolean;
  developerMode: boolean;
};

export const defaultAtlasSettings: AtlasSettings = {
  displayName: "",
  language: "en",
  theme: "dark",
  contrast: "auto",
  accent: "blue",
  glass: "balanced",
  animations: true,
  dyslexiaFont: false,
  reducedMotion: false,
  focusMode: false,
  fontScale: "medium",
  fontFamily: "Arial, Helvetica, sans-serif",
  backgroundColor: "#070d19",
  textColor: "#f8fafc",
  accentColor: "#3b82f6",
  backgroundImage: "",
  backgroundOverlay: 35,
  panelOpacity: 12,
  personality: "balanced",
  responseLength: "balanced",
  autonomy: "approval",
  memoryEnabled: true,
  provider: "ollama",
  ollamaBaseUrl: "http://127.0.0.1:11434",
  ollamaModel: "llama3.2",
  notifications: true,
  reminders: true,
  researchUpdates: true,
  saveHistory: true,
  usageAnalytics: false,
  developerMode: false,
};

type SettingsContextValue = {
  settings: AtlasSettings;
  loaded: boolean;
  updateSetting: <K extends keyof AtlasSettings>(key: K, value: AtlasSettings[K]) => void;
  resetSettings: () => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function AtlasSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AtlasSettings>(defaultAtlasSettings);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("atlasSettings");
      if (stored) setSettings({ ...defaultAtlasSettings, ...JSON.parse(stored) });
    } catch {
      console.warn("Atlas settings could not be loaded; defaults are active.");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem("atlasSettings", JSON.stringify(settings));

    const root = document.documentElement;
    const resolvedTheme = settings.theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
      : settings.theme;

    document.body.dataset.atlasTheme = resolvedTheme;
    root.style.setProperty("--background", settings.backgroundColor);
    document.body.style.setProperty("--background", settings.backgroundColor);
    document.body.style.setProperty("--foreground", settings.textColor);
    root.style.setProperty("--foreground", settings.textColor);
    root.style.setProperty("--atlas-accent", settings.accentColor);
    document.body.style.setProperty("--atlas-accent", settings.accentColor);
    root.style.setProperty("--atlas-font-family", settings.fontFamily);
    root.style.setProperty("--atlas-panel-opacity", `${settings.panelOpacity}%`);
    root.style.setProperty("--atlas-background-overlay", String(settings.backgroundOverlay / 100));
    root.style.setProperty("--atlas-background-image", settings.backgroundImage ? `url("${settings.backgroundImage}")` : "none");
    document.body.dataset.atlasContrast = settings.contrast;
    document.body.dataset.atlasAccent = settings.accent;
    document.body.dataset.atlasGlass = settings.glass;
    document.body.dataset.atlasFontScale = settings.fontScale;
    document.body.dataset.atlasDyslexia = String(settings.dyslexiaFont);
    document.body.dataset.atlasFocus = String(settings.focusMode);
    document.body.dataset.atlasReducedMotion = String(settings.reducedMotion || !settings.animations);
    root.style.colorScheme = resolvedTheme;
    window.dispatchEvent(new CustomEvent("atlas-settings-updated", { detail: settings }));
  }, [settings, loaded]);

  useEffect(() => {
    if (settings.theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const update = () => {
      const resolvedTheme = media.matches ? "light" : "dark";
      document.body.dataset.atlasTheme = resolvedTheme;
      document.documentElement.style.colorScheme = resolvedTheme;
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [settings.theme]);

  const updateSetting = <K extends keyof AtlasSettings>(key: K, value: AtlasSettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const resetSettings = () => setSettings(defaultAtlasSettings);

  const value = useMemo(() => ({ settings, loaded, updateSetting, resetSettings }), [settings, loaded]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useAtlasSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useAtlasSettings must be used inside AtlasSettingsProvider");
  return context;
}
