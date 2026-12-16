import { NextRequest, NextResponse } from "next/server";

function getLocalOllamaUrl(value: unknown) {
  const raw = typeof value === "string" && value.trim()
    ? value.trim()
    : "http://127.0.0.1:11434";

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Enter a valid Ollama URL.");
  }

  const allowedHosts = ["localhost", "127.0.0.1", "::1", "[::1]", "host.docker.internal"];
  if (!["http:", "https:"].includes(url.protocol) || !allowedHosts.includes(url.hostname)) {
    throw new Error("For safety, Atlas currently connects only to an Ollama server running on this computer.");
  }

  return url.origin;
}

export async function GET(request: NextRequest) {
  try {
    const baseUrl = getLocalOllamaUrl(request.nextUrl.searchParams.get("baseUrl"));
    const response = await fetch(`${baseUrl}/api/tags`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return NextResponse.json({ error: "Ollama responded with an error." }, { status: 502 });
    }

    const data = await response.json();
    return NextResponse.json({ models: Array.isArray(data.models) ? data.models : [] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reach Ollama.";
    return NextResponse.json({ error: message.includes("For safety") || message.includes("valid Ollama") ? message : "Could not reach Ollama. Make sure the Ollama app is running and its local server is available." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const baseUrl = getLocalOllamaUrl(body.baseUrl);
    const model = typeof body.model === "string" ? body.model.trim() : "";
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";

    if (!model || !/^[a-zA-Z0-9._:/-]{1,120}$/.test(model)) {
      return NextResponse.json({ error: "Choose a valid local model in Settings." }, { status: 400 });
    }
    if (!prompt || prompt.length > 12000) {
      return NextResponse.json({ error: "Enter a message under 12,000 characters." }, { status: 400 });
    }

    const personality = ["balanced", "friendly", "professional", "concise"].includes(body.personality) ? body.personality : "balanced";
    const responseLength = ["concise", "balanced", "detailed"].includes(body.responseLength) ? body.responseLength : "balanced";
    const autonomy = ["approval", "guided", "manual"].includes(body.autonomy) ? body.autonomy : "approval";
    const history: Array<{ role: "user" | "assistant"; content: string }> = Array.isArray(body.history)
      ? body.history.filter((item: unknown): item is { role: "user" | "assistant"; content: string } => {
          if (!item || typeof item !== "object") return false;
          const candidate = item as { role?: unknown; content?: unknown };
          return (candidate.role === "user" || candidate.role === "assistant") &&
            typeof candidate.content === "string" &&
            candidate.content.length <= 12000;
        }).slice(-8)
      : [];

    const systemPrompt = [
      "You are Atlas, a capable personal AI workspace assistant.",
      "Help the user plan, reason, organize information, and work with their academic and productivity context.",
      "Be transparent about capabilities. Do not claim to have accessed apps, files, calendars, or the internet unless their contents are provided in this request.",
      "Never claim to have completed an external action. Ask for confirmation before any consequential action. This chat currently has no external-action tools.",
      `Personality: ${personality}. Response detail: ${responseLength}. Autonomy preference: ${autonomy}.`,
    ].join(" ");

    const response = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          { role: "system", content: systemPrompt },
          ...history.map((item) => ({
            role: item.role,
            content: item.content,
          })),
          { role: "user", content: prompt },
        ],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(120000),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      return NextResponse.json({ error: detail.slice(0, 500) || "Ollama could not complete the request." }, { status: 502 });
    }

    const data = await response.json();
    const reply = data?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return NextResponse.json({ error: "The selected model returned an empty response." }, { status: 502 });
    }

    return NextResponse.json({ reply });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Atlas could not contact Ollama.";
    const safeMessage = message.includes("For safety") || message.includes("valid Ollama")
      ? message
      : "Atlas could not contact Ollama. Check that Ollama is running and the selected model has been downloaded.";
    return NextResponse.json({ error: safeMessage }, { status: 503 });
  }
}
