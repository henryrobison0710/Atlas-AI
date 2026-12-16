# Atlas AI

Atlas is a personal AI workspace built with Next.js, React, and TypeScript. Its long-term direction is an AI agent at the center of the experience, with academic, productivity, research, and personal tools around it.

## Run Atlas locally

Requirements: Node.js and npm.

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Local AI with Ollama

Atlas includes a local Ollama chat route and model discovery in **Settings → AI Models**.

1. Install Ollama from [ollama.com/download](https://ollama.com/download).
2. In PowerShell, run `ollama pull llama3.2`.
3. Start Atlas with `npm run dev`.
4. Open [Settings → AI Models](http://localhost:3000/settings), then select **Test connection & find models**.
5. Open the dashboard and send a message to Atlas.

See [docs/OLLAMA_SETUP.md](docs/OLLAMA_SETUP.md) for the Windows setup and troubleshooting walkthrough.

## Current status

- Local Ollama chat and installed-model discovery: implemented.
- Workspace settings, appearance, accessibility, and assistant behavior preferences: implemented as local browser preferences.
- External account connections, cloud sync, live web research, background automations, and external actions: future work; not yet connected.

Atlas does not claim to have access to external services until their individual integrations and authorization flows are implemented.
