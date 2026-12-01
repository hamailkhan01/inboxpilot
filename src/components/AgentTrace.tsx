"use client";

import { useState } from "react";
import type { AgentEvent } from "@/lib/types";

const TOOL_LABEL: Record<string, { label: string; icon: string }> = {
  classify_message: { label: "Classify email", icon: "🏷️" },
  lookup_contact: { label: "Look up CRM", icon: "🔎" },
  upsert_contact: { label: "Update CRM", icon: "👤" },
  find_meeting_slots: { label: "Check calendar", icon: "📅" },
  create_task: { label: "Create task", icon: "✅" },
  draft_reply: { label: "Draft reply", icon: "✉️" },
  escalate_to_human: { label: "Escalate to owner", icon: "🚩" },
};

function summarizeResult(name: string, output: unknown): string {
  const o = output as Record<string, unknown>;
  if (!o || typeof o !== "object") return "";
  if (name === "lookup_contact") {
    const c = o.contact as { name?: string; stage?: string } | null;
    return o.found && c ? `Found: ${c.name} (${String(c.stage).replace("_", " ")})` : "Not in CRM yet";
  }
  if (name === "find_meeting_slots") {
    const slots = (o.slots as { label: string }[]) ?? [];
    return slots.length ? `${slots.length} free slots` : "No free slots";
  }
  if (name === "upsert_contact") return o.action === "created" ? "Contact created" : "Contact updated";
  if (name === "draft_reply") return "Saved for your approval";
  if (name === "create_task") return "Task added";
  if (name === "classify_message") return "Recorded";
  if (name === "escalate_to_human") return "Flagged";
  if (o.error) return String(o.error);
  return "Done";
}

export function AgentTrace({ events, running }: { events: AgentEvent[]; running: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const results = new Map<string, unknown>();
  for (const e of events) if (e.type === "tool_result") results.set(e.id, e.output);

  const steps = events.filter((e) => e.type === "thought" || e.type === "tool_call" || e.type === "error");

  return (
    <ol className="relative space-y-2 border-l-2 border-slate-200 pl-5">
      {steps.map((e, i) => {
        if (e.type === "thought") {
          return (
            <li key={i} className="relative">
              <span className="absolute -left-[27px] top-1 grid h-3.5 w-3.5 place-items-center rounded-full bg-slate-300" />
              <p className="text-sm italic text-slate-500">{e.text}</p>
            </li>
          );
        }
        if (e.type === "error") {
          return (
            <li key={i} className="relative">
              <span className="absolute -left-[27px] top-1 h-3.5 w-3.5 rounded-full bg-rose-500" />
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{e.message}</p>
            </li>
          );
        }
        if (e.type !== "tool_call") return null;
        const done = results.has(e.id);
        const meta = TOOL_LABEL[e.name] ?? { label: e.name, icon: "🔧" };
        const isOpen = open === e.id;
        return (
          <li key={e.id} className="relative">
            <span
              className={`absolute -left-[27px] top-2.5 h-3.5 w-3.5 rounded-full ring-4 ring-white ${
                done ? "bg-teal-500" : "animate-pulse bg-amber-400"
              }`}
            />
            <button
              onClick={() => setOpen(isOpen ? null : e.id)}
              className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm hover:border-slate-300"
            >
              <span>{meta.icon}</span>
              <span className="font-medium text-slate-800">{meta.label}</span>
              <code className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500 sm:inline">{e.name}</code>
              <span className="ml-auto text-xs text-slate-500">
                {done ? summarizeResult(e.name, results.get(e.id)) : "running…"}
              </span>
            </button>
            {isOpen && (
              <div className="mt-1.5 grid gap-1.5 text-xs sm:grid-cols-2">
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-2.5 text-slate-100">
                  {`input\n${JSON.stringify(e.input, null, 2)}`}
                </pre>
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-2.5 text-emerald-200">
                  {`output\n${done ? JSON.stringify(results.get(e.id), null, 2) : "…"}`}
                </pre>
              </div>
            )}
          </li>
        );
      })}
      {running && (
        <li className="relative">
          <span className="absolute -left-[27px] top-1 h-3.5 w-3.5 animate-ping rounded-full bg-teal-400" />
          <p className="text-sm text-slate-400">Agent is working…</p>
        </li>
      )}
    </ol>
  );
}
