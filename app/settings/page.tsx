"use client";

import { useEffect, useState } from "react";
import { atlasFeatures } from "../lib/feature-registry";
import { useAtlasSettings, type AtlasSettings } from "../components/AtlasSettingsProvider";

const sections = [
  { id: "general", label: "General", icon: "◉", description: "Your profile and workspace defaults" },
  { id: "appearance", label: "Appearance", icon: "◐", description: "Theme, color, glass and motion" },
  { id: "accessibility", label: "Accessibility", icon: "◎", description: "Make Atlas more comfortable to use" },
  { id: "behavior", label: "AI Behavior", icon: "✦", description: "How Atlas communicates and acts" },
  { id: "models", label: "AI Models", icon: "◇", description: "Choose your local AI model" },
  { id: "privacy", label: "Privacy & Security", icon: "⬡", description: "History, memory and permissions" },
  { id: "integrations", label: "Integrations", icon: "⛓", description: "Connect your existing services" },
  { id: "notifications", label: "Notifications", icon: "♧", description: "Reminders and activity updates" },
  { id: "features", label: "Features", icon: "▦", description: "Choose which Atlas modules appear" },
  { id: "advanced", label: "Advanced", icon: "⌘", description: "Developer tools and diagnostics" },
] as const;

type SectionId = (typeof sections)[number]["id"];

function ToggleRow({ title, description, checked, onChange }: {
  title: string; description: string; checked: boolean; onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-5 border-b border-white/10 py-4 last:border-0">
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="mt-1 block text-xs leading-relaxed text-slate-400">{description}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-5 w-5 shrink-0 accent-blue-500" />
    </label>
  );
}

function SelectRow<K extends keyof AtlasSettings>({ title, description, value, options, onChange }: {
  title: string; description: string; value: AtlasSettings[K]; options: { value: string; label: string }[];
  onChange: (value: AtlasSettings[K]) => void;
}) {
  return (
    <label className="block border-b border-white/10 py-4 last:border-0">
      <span className="block text-sm font-semibold">{title}</span>
      <span className="mt-1 block text-xs text-slate-400">{description}</span>
      <select value={String(value)} onChange={(event) => onChange(event.target.value as AtlasSettings[K])} className="mt-3 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-3 text-sm outline-none focus:border-blue-400/50">
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

function Panel({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl md:p-6">
      <div className="mb-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-400">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const { settings, loaded, updateSetting, resetSettings } = useAtlasSettings();
  const [active, setActive] = useState<SectionId>("general");
  const [models, setModels] = useState<{ name: string }[]>([]);
  const [modelStatus, setModelStatus] = useState("");
  const [ollamaVersion, setOllamaVersion] = useState<string | null>(null);
  const [modelBusy, setModelBusy] = useState(false);
  const [enabledFeatures, setEnabledFeatures] = useState<string[]>([]);
  const [featureLoaded, setFeatureLoaded] = useState(false);

  useEffect(() => {
    const loadFeatures = () => {
      try {
        const saved = localStorage.getItem("atlasEnabledFeatures");
        const parsed = saved ? JSON.parse(saved) : atlasFeatures.filter((item) => item.defaultEnabled).map((item) => item.id);
        setEnabledFeatures(Array.isArray(parsed) ? parsed : atlasFeatures.filter((item) => item.defaultEnabled).map((item) => item.id));
      } catch {
        setEnabledFeatures(atlasFeatures.filter((item) => item.defaultEnabled).map((item) => item.id));
      }
      setFeatureLoaded(true);
    };
    loadFeatures();
  }, []);

  const toggleFeature = (id: string) => {
    const next = enabledFeatures.includes(id) ? enabledFeatures.filter((item) => item !== id) : [...enabledFeatures, id];
    setEnabledFeatures(next);
    localStorage.setItem("atlasEnabledFeatures", JSON.stringify(next));
    window.dispatchEvent(new Event("atlas-features-updated"));
  };

  const checkOllama = async () => {
    setModelBusy(true);
    setModelStatus("Checking your local Ollama server…");
    try {
      const response = await fetch(`/api/agent?baseUrl=${encodeURIComponent(settings.ollamaBaseUrl)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not connect.");
      setModels(data.models || []);
      setOllamaVersion(data.version || null);
      setModelStatus(data.models?.length ? `Connected. Found ${data.models.length} local model(s).` : "Connected, but no models are installed yet. Download one in Ollama first.");
      if (data.models?.length && !data.models.some((model: { name: string }) => model.name === settings.ollamaModel)) {
        updateSetting("ollamaModel", data.models[0].name);
      }
    } catch (error) {
      setModels([]);
      setOllamaVersion(null);
      setModelStatus(error instanceof Error ? error.message : "Ollama is unavailable.");
    } finally {
      setModelBusy(false);
    }
  };

  const activeSection = sections.find((section) => section.id === active)!;

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] text-blue-400">ATLAS CONTROL CENTER</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Settings</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">Configure how Atlas looks, thinks, communicates and connects to your workspace.</p>
        </div>
        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-xs text-emerald-300">Preferences save automatically</span>
      </header>

      <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
        <nav className="h-fit rounded-2xl border border-white/10 bg-white/[0.025] p-2 lg:sticky lg:top-6">
          {sections.map((section) => (
            <button key={section.id} onClick={() => setActive(section.id)} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${active === section.id ? "border border-blue-400/20 bg-blue-500/10 text-blue-200" : "text-slate-400 hover:bg-white/[0.05] hover:text-white"}`}>
              <span className="w-5 text-center text-lg">{section.icon}</span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">{section.label}</span>
                <span className="mt-0.5 block text-[10px] text-slate-500">{section.description}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className="min-w-0 space-y-5">
          <div className="border-b border-white/10 pb-4">
            <p className="text-xs font-semibold tracking-widest text-blue-400">CONFIGURATION</p>
            <h2 className="mt-1 text-2xl font-bold">{activeSection.label}</h2>
            <p className="mt-1 text-sm text-slate-400">{activeSection.description}</p>
          </div>

          {!loaded && <Panel title="Loading preferences"><p className="text-sm text-slate-400">Loading your saved settings…</p></Panel>}

          {loaded && active === "general" && <>
            <Panel title="Your profile" description="Personalize the Atlas workspace on this device.">
              <label className="block py-3"><span className="text-sm font-semibold">Display name</span><input value={settings.displayName} onChange={(e) => updateSetting("displayName", e.target.value)} placeholder="What should Atlas call you?" className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm outline-none focus:border-blue-400/50" /></label>
              <SelectRow title="Language" description="Interface language preference." value={settings.language} options={[{value:"en",label:"English"},{value:"es",label:"Español"},{value:"fr",label:"Français"}]} onChange={(value) => updateSetting("language", value)} />
            </Panel>
            <Panel title="Workspace defaults"><p className="text-sm text-slate-400">Atlas currently stores preferences in this browser on this device. Account sign-in and cross-device profile sync will be added with the authentication layer.</p></Panel>
          </>}

          {loaded && active === "appearance" && <>
            <Panel title="Interface theme" description="Theme changes are applied across the Atlas application.">
              <SelectRow title="Color theme" description="Choose dark, light, or follow your operating system." value={settings.theme} options={[{value:"dark",label:"Dark"},{value:"light",label:"Light"},{value:"system",label:"System default"}]} onChange={(value) => updateSetting("theme", value)} />
              <SelectRow title="Text contrast" description="Automatically pair light backgrounds with dark text and dark backgrounds with light text, or choose a fixed text color." value={settings.contrast} options={[{value:"auto",label:"Automatic — follow theme"},{value:"light-text",label:"Always light text"},{value:"dark-text",label:"Always dark text"}]} onChange={(value) => updateSetting("contrast", value)} />
              <SelectRow title="Accent preset" description="Choose a starting accent palette." value={settings.accent} options={[{value:"blue",label:"Atlas blue"},{value:"violet",label:"Violet"},{value:"cyan",label:"Cyan"},{value:"emerald",label:"Emerald"}]} onChange={(value) => updateSetting("accent", value)} />
              <div className="grid gap-4 py-4 sm:grid-cols-2">
                <label className="block"><span className="text-sm font-semibold">Background color</span><input type="color" value={settings.backgroundColor} onChange={(e) => updateSetting("backgroundColor", e.target.value)} className="mt-2 h-12 w-full cursor-pointer rounded-xl border border-white/10 bg-transparent p-1" /></label>
                <label className="block"><span className="text-sm font-semibold">Main text color</span><input type="color" value={settings.textColor} onChange={(e) => updateSetting("textColor", e.target.value)} className="mt-2 h-12 w-full cursor-pointer rounded-xl border border-white/10 bg-transparent p-1" /></label>
                <label className="block"><span className="text-sm font-semibold">Accent / highlight color</span><input type="color" value={settings.accentColor} onChange={(e) => updateSetting("accentColor", e.target.value)} className="mt-2 h-12 w-full cursor-pointer rounded-xl border border-white/10 bg-transparent p-1" /></label>
              </div>
              <label className="block border-b border-white/10 py-4"><span className="text-sm font-semibold">Background image</span><span className="mt-1 block text-xs text-slate-400">Choose an image from your computer. Small images are saved in this browser with your settings.</span><input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; if (file.size > 1500000) { window.alert("Please choose an image under 1.5 MB so it can be saved reliably in browser settings."); e.target.value = ""; return; } const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === "string") updateSetting("backgroundImage", reader.result); }; reader.readAsDataURL(file); }} className="mt-3 block w-full text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-3 file:py-2 file:text-white" />{settings.backgroundImage && <button type="button" onClick={() => updateSetting("backgroundImage", "")} className="mt-3 rounded-lg border border-white/10 px-3 py-2 text-xs">Remove background image</button>}</label>
              <label className="block border-b border-white/10 py-4"><span className="text-sm font-semibold">Background image overlay: {settings.backgroundOverlay}%</span><input type="range" min="0" max="90" value={settings.backgroundOverlay} onChange={(e) => updateSetting("backgroundOverlay", Number(e.target.value))} className="mt-3 w-full" /></label>
              <label className="block border-b border-white/10 py-4"><span className="text-sm font-semibold">Panel transparency: {settings.panelOpacity}%</span><input type="range" min="0" max="80" value={settings.panelOpacity} onChange={(e) => updateSetting("panelOpacity", Number(e.target.value))} className="mt-3 w-full" /></label>
              <SelectRow title="Glass intensity" description="Adjust the visual weight of translucent panels." value={settings.glass} options={[{value:"subtle",label:"Subtle"},{value:"balanced",label:"Balanced"},{value:"strong",label:"Strong"}]} onChange={(value) => updateSetting("glass", value)} />
              <ToggleRow title="Interface animations" description="Enable smooth transitions and interface motion." checked={settings.animations} onChange={(value) => updateSetting("animations", value)} />
            </Panel>
          </>}

          {loaded && active === "accessibility" && <>
            <Panel title="Reading and layout" description="Tune the interface to reduce friction and visual overload.">
              <SelectRow title="Text size" description="Scale the overall interface typography." value={settings.fontScale} options={[{value:"small",label:"Small"},{value:"medium",label:"Medium"},{value:"large",label:"Large"}]} onChange={(value) => updateSetting("fontScale", value)} />
              <SelectRow title="Font family" description="Choose a readable typeface across Atlas." value={settings.fontFamily} options={[{value:"Arial, Helvetica, sans-serif",label:"Arial"},{value:"Verdana, Geneva, sans-serif",label:"Verdana"},{value:"Tahoma, Geneva, sans-serif",label:"Tahoma"},{value:"Georgia, serif",label:"Georgia"},{value:"'Trebuchet MS', sans-serif",label:"Trebuchet"},{value:"'Courier New', monospace",label:"Monospace"}]} onChange={(value) => updateSetting("fontFamily", value)} />
              <ToggleRow title="Dyslexia-friendly spacing mode" description="Use a clear system font with increased letter spacing and line height for easier reading." checked={settings.dyslexiaFont} onChange={(value) => updateSetting("dyslexiaFont", value)} />
              <ToggleRow title="Reduce motion" description="Minimize animations and transitions throughout Atlas." checked={settings.reducedMotion} onChange={(value) => updateSetting("reducedMotion", value)} />
              <ToggleRow title="Focus mode" description="Reduce the workspace width and visual distractions." checked={settings.focusMode} onChange={(value) => updateSetting("focusMode", value)} />
            </Panel>
          </>}

          {loaded && active === "behavior" && <>
            <Panel title="Atlas personality" description="Set the way Atlas communicates with you.">
              <SelectRow title="Personality" description="The assistant's conversational style." value={settings.personality} options={[{value:"balanced",label:"Balanced"},{value:"friendly",label:"Friendly and encouraging"},{value:"professional",label:"Professional"},{value:"concise",label:"Direct and concise"}]} onChange={(value) => updateSetting("personality", value)} />
              <SelectRow title="Response detail" description="How much explanation Atlas should normally provide." value={settings.responseLength} options={[{value:"concise",label:"Concise"},{value:"balanced",label:"Balanced"},{value:"detailed",label:"Detailed"}]} onChange={(value) => updateSetting("responseLength", value)} />
            </Panel>
            <Panel title="Autonomy and memory">
              <SelectRow title="Action permission level" description="This preference will govern future tools. External actions are not enabled yet." value={settings.autonomy} options={[{value:"approval",label:"Ask before every external action"},{value:"guided",label:"Guided — ask for important actions"},{value:"manual",label:"Manual — never act without my request"}]} onChange={(value) => updateSetting("autonomy", value)} />
              <ToggleRow title="Personalization memory" description="Allow Atlas to use saved preferences and conversation context when available. This does not connect external accounts." checked={settings.memoryEnabled} onChange={(value) => updateSetting("memoryEnabled", value)} />
            </Panel>
          </>}

          {loaded && active === "models" && <>
            <Panel title="Local AI provider" description="Atlas can send prompts to an Ollama server running on your computer.">
              <div className="rounded-xl border border-blue-400/20 bg-blue-500/[0.06] p-4 text-sm text-slate-300"><p className="font-semibold text-blue-200">Prepare your local AI</p><ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-slate-400"><li>Install the Ollama app for Windows from <a href="https://ollama.com/download" target="_blank" rel="noreferrer" className="text-blue-300 underline">ollama.com/download</a>.</li><li>Open PowerShell and run <code className="rounded bg-black/30 px-1.5 py-0.5 text-blue-200">ollama pull llama3.2</code>.</li><li>Keep Ollama running, then test the connection below.</li></ol><p className="mt-3 text-xs text-slate-400">Full walkthrough: <a href="https://github.com/henryrobison0710/Atlas-AI/blob/main/docs/OLLAMA_SETUP.md" target="_blank" rel="noreferrer" className="text-blue-300 underline">Windows Ollama setup guide</a>.</p></div>
              <label className="mt-4 block"><span className="text-sm font-semibold">Ollama server address</span><input value={settings.ollamaBaseUrl} onChange={(e) => updateSetting("ollamaBaseUrl", e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm" /></label>
              <label className="mt-4 block"><span className="text-sm font-semibold">Model name</span><input list="atlas-ollama-models" value={settings.ollamaModel} onChange={(e) => updateSetting("ollamaModel", e.target.value)} placeholder="e.g. llama3.2" className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm" /><datalist id="atlas-ollama-models">{models.map((model) => <option key={model.name} value={model.name} />)}</datalist></label>
              <div className="mt-4 flex flex-wrap items-center gap-3"><button onClick={checkOllama} disabled={modelBusy} className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold hover:bg-blue-500 disabled:opacity-50">{modelBusy ? "Checking…" : "Test connection & find models"}</button><span className="text-xs text-slate-400">{modelStatus}</span></div>
              {ollamaVersion && <p className="mt-3 text-xs text-slate-400">Ollama version: {ollamaVersion}</p>}{models.length > 0 && <p className="mt-3 text-xs text-emerald-300">Installed models: {models.map((model) => model.name).join(", ")}</p>}
            </Panel>
          </>}

          {loaded && active === "privacy" && <>
            <Panel title="Local data controls" description="These options currently affect this browser's local Atlas preferences and history.">
              <ToggleRow title="Save research and activity history" description="Keep locally stored workspace history." checked={settings.saveHistory} onChange={(value) => updateSetting("saveHistory", value)} />
              <ToggleRow title="Personalization memory" description="Allow Atlas to include saved preferences in its assistant behavior." checked={settings.memoryEnabled} onChange={(value) => updateSetting("memoryEnabled", value)} />
              <ToggleRow title="Anonymous usage analytics" description="Preference only; analytics collection is not currently implemented." checked={settings.usageAnalytics} onChange={(value) => updateSetting("usageAnalytics", value)} />
            </Panel>
            <Panel title="Security status"><p className="text-sm text-slate-400">Atlas does not yet have user authentication, encrypted cloud storage, or account-level permissions. Do not enter passwords, API keys, or other secrets into ordinary workspace fields.</p></Panel>
          </>}

          {loaded && active === "integrations" && <>
            <Panel title="Connected services" description="These are planned integration points. They are not connected until an authorization flow is implemented.">
              {["Google Workspace","Microsoft 365","Canvas LMS","Discord","Spotify","Apple"].map((name) => <div key={name} className="flex items-center justify-between gap-4 border-b border-white/10 py-4 last:border-0"><div><p className="text-sm font-semibold">{name}</p><p className="mt-1 text-xs text-slate-400">Account authorization not configured</p></div><span className="rounded-full border border-amber-400/20 bg-amber-400/5 px-3 py-1.5 text-xs text-amber-300">Not connected</span></div>)}
            </Panel>
          </>}

          {loaded && active === "notifications" && <>
            <Panel title="Notification preferences" description="Choose which types of Atlas reminders you want enabled. Actual delivery channels will be connected later.">
              <ToggleRow title="Notifications" description="Master preference for Atlas notifications." checked={settings.notifications} onChange={(value) => updateSetting("notifications", value)} />
              <ToggleRow title="Task and deadline reminders" description="Allow future task and assignment reminders." checked={settings.reminders} onChange={(value) => updateSetting("reminders", value)} />
              <ToggleRow title="Research updates" description="Allow future notifications when research jobs finish." checked={settings.researchUpdates} onChange={(value) => updateSetting("researchUpdates", value)} />
            </Panel>
          </>}

          {loaded && active === "features" && <>
            <Panel title="Atlas modules" description="Enable or hide modules in the workspace navigation. Changes apply immediately.">
              {featureLoaded && atlasFeatures.map((feature) => <ToggleRow key={feature.id} title={feature.name} description={feature.description} checked={enabledFeatures.includes(feature.id)} onChange={() => toggleFeature(feature.id)} />)}
            </Panel>
          </>}

          {loaded && active === "advanced" && <>
            <Panel title="Developer options">
              <ToggleRow title="Developer mode" description="Show additional diagnostics and implementation details in future Atlas updates." checked={settings.developerMode} onChange={(value) => updateSetting("developerMode", value)} />
              <div className="mt-4 rounded-xl border border-white/10 bg-slate-950/40 p-4"><p className="text-sm font-semibold">Runtime diagnostics</p><p className="mt-2 text-xs text-slate-400">Frontend: Next.js · React · TypeScript</p><p className="mt-1 text-xs text-slate-400">AI provider: Ollama local API · {settings.ollamaBaseUrl}</p><p className="mt-1 text-xs text-slate-400">Preferences: browser localStorage</p></div>
            </Panel>
            <Panel title="Reset workspace preferences" description="Restore the Atlas settings to their original defaults.">
              <button onClick={() => { if (window.confirm("Reset all Atlas settings to defaults?")) resetSettings(); }} className="rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 hover:bg-red-500/15">Reset all settings</button>
            </Panel>
          </>}
          <p className="px-1 text-xs text-slate-500">Changes are saved automatically on this device. Features marked as planned are not yet connected to external services.</p>
        </div>
      </div>
    </div>
  );
}
