"use client";

import { useState } from "react";
import { downloadCsv, useLog, useWorkspace } from "@/lib/store";
import { formatSlot } from "@/lib/tools";
import { Badge, CategoryBadge, btnSecondary, timeAgo } from "./ui";

type Tab = "crm" | "tasks" | "calendar" | "log";

const STAGE_CLS: Record<string, string> = {
  new_lead: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  qualified: "bg-teal-50 text-teal-700 ring-teal-200",
  customer: "bg-sky-50 text-sky-700 ring-sky-200",
  partner: "bg-violet-50 text-violet-700 ring-violet-200",
  other: "bg-slate-50 text-slate-600 ring-slate-200",
};

export function SidePanel() {
  const [tab, setTab] = useState<Tab>("crm");
  const [workspace, setWorkspace] = useWorkspace();
  const [log] = useLog();
  const openTasks = workspace.tasks.filter((t) => !t.done).length;

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "crm", label: "CRM", count: workspace.contacts.length },
    { id: "tasks", label: "Tasks", count: openTasks },
    { id: "calendar", label: "Calendar" },
    { id: "log", label: "Activity log", count: log.length },
  ];

  return (
    <section className="flex max-h-[560px] flex-col rounded-2xl border border-slate-200 bg-white lg:max-h-none lg:min-h-0">
      <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3 pt-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px whitespace-nowrap border-b-2 px-2.5 py-2 text-sm font-medium ${
              tab === t.id ? "border-teal-600 text-teal-700" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
            {t.count !== undefined && <span className="ml-1 text-xs text-slate-400">{t.count}</span>}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {tab === "crm" && (
          <>
            <div className="mb-2 flex justify-end">
              <button
                className={`${btnSecondary} py-1 text-xs`}
                onClick={() =>
                  downloadCsv("crm-contacts.csv", [
                    ["Name", "Email", "Company", "Stage", "Budget", "Notes"],
                    ...workspace.contacts.map((c) => [c.name, c.email, c.company ?? "", c.stage, c.budget ?? "", c.notes.join(" | ")]),
                  ])
                }
              >
                Export CSV
              </button>
            </div>
            <ul className="space-y-2">
              {[...workspace.contacts]
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .map((c) => (
                  <li key={c.id} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">{c.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {c.company ? `${c.company} · ` : ""}
                          {c.email}
                        </p>
                      </div>
                      <Badge className={STAGE_CLS[c.stage]}>{c.stage.replace("_", " ")}</Badge>
                    </div>
                    {c.budget && <p className="mt-1.5 text-xs text-slate-600">Budget: {c.budget}</p>}
                    {c.notes.length > 0 && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">{c.notes[c.notes.length - 1]}</p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-400">Updated {timeAgo(c.updatedAt)}</p>
                  </li>
                ))}
            </ul>
          </>
        )}

        {tab === "tasks" && (
          <ul className="space-y-2">
            {workspace.tasks.length === 0 && <li className="text-sm text-slate-500">No tasks yet. Run the agent on an email.</li>}
            {[...workspace.tasks]
              .sort((a, b) => Number(a.done) - Number(b.done) || a.dueAt - b.dueAt)
              .map((t) => (
                <li key={t.id} className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3">
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() =>
                      setWorkspace((w) => ({ ...w, tasks: w.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) }))
                    }
                    className="mt-0.5 h-4 w-4 accent-teal-600"
                  />
                  <div className="min-w-0">
                    <p className={`text-sm ${t.done ? "text-slate-400 line-through" : "text-slate-800"}`}>{t.title}</p>
                    <p className="text-xs text-slate-500">
                      Due {new Date(t.dueAt).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                      {t.contactEmail ? ` · ${t.contactEmail}` : ""}
                    </p>
                  </div>
                </li>
              ))}
          </ul>
        )}

        {tab === "calendar" && (
          <>
            <p className="mb-2 text-xs text-slate-500">Discovery call slots the agent can offer (UTC).</p>
            <ul className="space-y-1.5">
              {[...workspace.slots]
                .sort((a, b) => a.start - b.start)
                .map((s) => (
                  <li key={s.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <span className={s.booked ? "text-slate-400" : "text-slate-800"}>{formatSlot(s.start)}</span>
                    <Badge className={s.booked ? "bg-slate-100 text-slate-500 ring-slate-200" : "bg-teal-50 text-teal-700 ring-teal-200"}>
                      {s.booked ? "booked" : "free"}
                    </Badge>
                  </li>
                ))}
            </ul>
          </>
        )}

        {tab === "log" && (
          <>
            <div className="mb-2 flex justify-end">
              <button
                className={`${btnSecondary} py-1 text-xs`}
                disabled={!log.length}
                onClick={() =>
                  downloadCsv("inboxpilot-activity.csv", [
                    ["Time", "From", "Subject", "Category", "Priority", "Outcome"],
                    ...log.map((l) => [new Date(l.at).toISOString(), l.from, l.subject, l.category, l.priority, l.outcome]),
                  ])
                }
              >
                Export CSV
              </button>
            </div>
            <ul className="space-y-2">
              {log.length === 0 && <li className="text-sm text-slate-500">Every agent run and approval is logged here.</li>}
              {log.map((l) => (
                <li key={l.id} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-slate-800">{l.subject}</p>
                    {l.category !== "unknown" && <CategoryBadge category={l.category} />}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{l.outcome}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {l.from} · {timeAgo(l.at)}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
