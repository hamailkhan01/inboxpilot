import { getMode, runLLMAgent } from "@/lib/agent";
import { runDemoAgent } from "@/lib/demoAgent";
import { isRateLimited } from "@/lib/rateLimit";
import type { AgentEvent, BusinessProfile, InboxMessage, Workspace } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Body = { message?: InboxMessage; workspace?: Workspace; profile?: BusinessProfile };

const s = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

function validMessage(m: unknown): InboxMessage | null {
  const x = m as InboxMessage;
  if (!x || typeof x.body !== "string" || typeof x.fromEmail !== "string") return null;
  return {
    id: s(x.id, 64) || "msg",
    fromName: s(x.fromName, 100) || "Unknown",
    fromEmail: s(x.fromEmail, 200),
    subject: s(x.subject, 300),
    body: s(x.body, 8000),
    receivedAt: Number(x.receivedAt) || Date.now(),
    status: "new",
  };
}

function validWorkspace(w: unknown): Workspace {
  const x = w as Workspace;
  return {
    contacts: Array.isArray(x?.contacts) ? x.contacts.slice(0, 500) : [],
    tasks: Array.isArray(x?.tasks) ? x.tasks.slice(0, 500) : [],
    slots: Array.isArray(x?.slots) ? x.slots.slice(0, 100) : [],
  };
}

function validProfile(p: unknown): BusinessProfile {
  const x = p as BusinessProfile;
  return {
    name: s(x?.name, 80) || "Our business",
    owner: s(x?.owner, 60) || "The team",
    services: s(x?.services, 1000),
    pricing: s(x?.pricing, 1000),
    policies: s(x?.policies, 1000),
  };
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (isRateLimited(ip)) return Response.json({ error: "Too many runs. Please wait a minute." }, { status: 429 });

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const message = validMessage(body.message);
  if (!message || !message.body.trim()) return Response.json({ error: "A message with a body is required." }, { status: 400 });
  const workspace = validWorkspace(body.workspace);
  const profile = validProfile(body.profile);
  const mode = getMode();

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (e: AgentEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
      emit({ type: "start", mode });
      try {
        if (mode === "demo") await runDemoAgent(message, workspace, profile, emit);
        else await runLLMAgent(mode, message, workspace, profile, emit, req.signal);
      } catch (err) {
        console.error("[agent] error:", err);
        emit({ type: "error", message: "The AI provider failed to respond. Please try again." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
