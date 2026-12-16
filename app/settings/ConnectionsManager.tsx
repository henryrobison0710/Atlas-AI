"use client";

import { useEffect, useState } from "react";

const providers = [
  ["Google Workspace", "Google OAuth", "Gmail, Calendar, Drive, Docs, and Tasks"],
  ["Canvas LMS", "Institution-approved OAuth or server-stored API token", "Courses, assignments, grades, modules, and announcements"],
  ["Microsoft 365 / Outlook", "Microsoft identity platform OAuth", "Outlook, Calendar, OneDrive, and supported Graph data"],
  ["Apple", "Service-specific Apple authorization", "Only Apple services exposed through supported APIs"],
  ["Discord", "Discord OAuth2", "Authorized identity and permitted server or bot data"],
  ["Spotify", "Spotify OAuth", "Profile, playlists, and playback data allowed by granted scopes"],
  ["Notion", "Notion OAuth integration", "Pages and databases shared with the Atlas integration"],
  ["Western Washington University", "WWU-approved APIs or institutional authorization", "Campus calendar and student resources where access is provided"],
  ["Other services", "OAuth, API token, or supported connector", "A custom service configured by the Atlas administrator"],
] as const;

type RequestItem = { id: string; prompt: string; createdAt: string };
type Prefs = { enabled: boolean; cadence: string; notifications: boolean; sources: string[] };
const defaultPrefs: Prefs = { enabled: false, cadence: "daily", notifications: true, sources: ["Canvas", "Google Calendar", "Google Drive", "WWU resources"] };

export default function ConnectionsManager() {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [prompt, setPrompt] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedPrefs = localStorage.getItem("atlasIntegrationPrefs");
      if (savedPrefs) setPrefs({ ...defaultPrefs, ...JSON.parse(savedPrefs) });
      const savedRequests = localStorage.getItem("atlasIntegrationRequests");
      if (savedRequests) {
        const parsed = JSON.parse(savedRequests);
        if (Array.isArray(parsed)) setRequests(parsed);
      }
    } catch {
      // Keep safe defaults if browser data is unavailable.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem("atlasIntegrationPrefs", JSON.stringify(prefs));
    localStorage.setItem("atlasIntegrationRequests", JSON.stringify(requests));
  }, [prefs, requests, loaded]);

  const toggleSource = (source: string) => setPrefs((current) => ({
    ...current,
    sources: current.sources.includes(source) ? current.sources.filter((item) => item !== source) : [...current.sources, source],
  }));

  const addRequest = () => {
    const value = prompt.trim();
    if (!value) return;
    setRequests((current) => [{ id: String(Date.now()), prompt: value, createdAt: new Date().toISOString() }, ...current].slice(0, 30));
    setPrompt("");
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-blue-400/20 bg-blue-500/[0.06] p-5 md:p-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-blue-300">ATLAS CONNECTIONS</p>
        <h3 className="mt-2 text-xl font-semibold">Bring your digital workspace into Atlas</h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">Manage the services Atlas may use, choose what it can analyze, and review requests before it takes action. These are connection targets, not active account links yet.</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-amber-300/20 bg-amber-300/5 px-3 py-1.5 text-amber-200">0 services connected</span>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-slate-300">External actions require your approval</span>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl md:p-6">
        <h3 className="text-lg font-semibold">Your services</h3>
        <p className="mb-4 mt-1 text-sm text-slate-400">Select a service to review its planned authorization and access.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {providers.map(([name, method, access]) => (
            <div key={name} className="rounded-xl border border-white/10 bg-slate-950/30 p-4">
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-semibold">{name}</p><p className="mt-1 text-xs text-slate-400">{access}</p></div>
                <span className="shrink-0 rounded-full border border-amber-300/20 bg-amber-300/5 px-2.5 py-1 text-[10px] text-amber-200">Not connected</span>
              </div>
              <button type="button" onClick={() => setExpanded(expanded === name ? null : name)} className="mt-4 rounded-lg border border-blue-400/20 px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-500/10">{expanded === name ? "Hide details" : "Connection details"}</button>
              {expanded === name && <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-xs font-semibold">Authorization method</p><p className="mt-1 text-xs text-slate-400">{method}</p><p className="mt-2 text-xs text-slate-400">The sign-in flow and server-side credential storage still need to be configured. This screen does not collect passwords or API tokens.</p></div>}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl md:p-6">
        <h3 className="text-lg font-semibold">Automatic analysis</h3>
        <p className="mt-1 text-sm text-slate-400">Choose what Atlas should review after accounts and a background scheduler are connected.</p>
        <label className="mt-4 flex items-center justify-between gap-4 border-b border-white/10 py-4"><span><span className="block text-sm font-semibold">Enable automatic analysis</span><span className="mt-1 block text-xs text-slate-400">Save your preference for future scheduled checks.</span></span><input type="checkbox" checked={prefs.enabled} onChange={(e) => setPrefs({ ...prefs, enabled: e.target.checked })} className="h-5 w-5 accent-blue-500" /></label>
        <label className="block border-b border-white/10 py-4"><span className="text-sm font-semibold">Check frequency</span><select value={prefs.cadence} onChange={(e) => setPrefs({ ...prefs, cadence: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-3 text-sm"><option value="hourly">Every hour</option><option value="morning">Every morning</option><option value="daily">Once a day</option><option value="weekly">Once a week</option></select></label>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {["Canvas", "Google Calendar", "Google Drive", "Microsoft / Outlook", "WWU resources"].map((source) => <label key={source} className="flex items-start gap-3 border-b border-white/10 py-3 text-sm"><input type="checkbox" checked={prefs.sources.includes(source)} onChange={() => toggleSource(source)} className="mt-0.5 h-4 w-4 accent-blue-500" /><span className="text-slate-300">{source}</span></label>)}
        </div>
        <label className="mt-2 flex items-center justify-between gap-4 py-3"><span><span className="block text-sm font-semibold">Notify me about important findings</span><span className="mt-1 block text-xs text-slate-400">Notification delivery needs a channel to be configured.</span></span><input type="checkbox" checked={prefs.notifications} onChange={(e) => setPrefs({ ...prefs, notifications: e.target.checked })} className="h-5 w-5 accent-blue-500" /></label>
        <div className="mt-3 rounded-xl border border-amber-300/20 bg-amber-300/[0.05] p-3 text-xs leading-relaxed text-amber-100/80">Preferences save in this browser. Scheduled checks are not running yet: they require live provider connections, server-side credentials, and a background job service.</div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl md:p-6">
        <h3 className="text-lg font-semibold">Ask Atlas for an analysis</h3>
        <p className="mt-1 text-sm text-slate-400">Save a request for Atlas to run when the relevant data source is available.</p>
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} placeholder="Review my Canvas assignments and Google Calendar for the next seven days. Flag conflicts and help me prioritize." className="mt-4 w-full rounded-xl border border-white/10 bg-slate-950/70 p-3 text-sm outline-none focus:border-blue-400/50" />
        <button type="button" onClick={addRequest} disabled={!prompt.trim()} className="mt-3 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50">Save analysis request</button>
        {requests.length > 0 && <div className="mt-5 space-y-3"><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Saved requests</p>{requests.map((item) => <div key={item.id} className="rounded-xl border border-white/10 bg-slate-950/30 p-3"><div className="flex items-start justify-between gap-3"><p className="text-sm text-slate-200">{item.prompt}</p><button type="button" onClick={() => setRequests((current) => current.filter((request) => request.id !== item.id))} className="shrink-0 text-xs text-slate-500 hover:text-red-300">Remove</button></div><p className="mt-2 text-xs text-amber-200">Saved locally · Waiting for connected services</p></div>)}</div>}
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl md:p-6">
        <h3 className="text-lg font-semibold">Permissions and approval queue</h3>
        <div className="mt-3 rounded-xl border border-emerald-300/20 bg-emerald-300/[0.05] p-3 text-sm text-emerald-100">Atlas may read data you authorize, but must ask before sending messages, editing files, changing records, or submitting anything.</div>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">When action tools are implemented, proposed actions will appear here with the service, exact change, and approve or reject controls. No external action is currently available, so this queue cannot execute changes yet.</p>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl md:p-6">
        <h3 className="text-lg font-semibold">Security and setup</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-400"><li>Use official OAuth sign-in whenever a provider supports it.</li><li>For Canvas or another service that requires an API token, store secrets only on the server in an encrypted credential store—not in browser storage, GitHub, or chat.</li><li>Request minimum permissions, support disconnect/revocation, and log reads and approved actions.</li></ul>
        <p className="mt-4 text-xs text-slate-500">See <a href="https://github.com/henryrobison0710/Atlas-AI/blob/main/docs/INTEGRATIONS_SETUP.md" target="_blank" rel="noreferrer" className="text-blue-300 underline">the integrations setup guide</a> for the implementation roadmap.</p>
      </section>
    </div>
  );
}
