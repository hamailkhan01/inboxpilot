"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AgentTrace } from "@/components/AgentTrace";
import { SidePanel } from "@/components/SidePanel";
import { NewMessageModal, ProfileModal } from "@/components/Modals";
import { Badge, CategoryBadge, PriorityBadge, btnPrimary, btnSecondary, input, timeAgo } from "@/components/ui";
import { Logo } from "@/components/Logo";
import { resetDemo, uid, useInbox, useLog, useProfile, useRuns, useWorkspace } from "@/lib/store";
import type { AgentEvent, AgentResult, Draft, InboxMessage, LogEntry, Mode, RunRecord } from "@/lib/types";

const MODE_LABEL: Record<Mode, string> = {
  anthropic: "Live AI · Claude",
  openai: "Live AI · OpenAI",
  demo: "Demo mode · rule-based planner",
};

const STATUS_STYLE: Record<InboxMessage["status"], string> = {
  new: "bg-teal-50 text-teal-700 ring-teal-200",
  processed: "bg-amber-50 text-amber-800 ring-amber-200",
  replied: "bg-slate-100 text-slate-600 ring-slate-200",
  archived: "bg-slate-50 text-slate-400 ring-slate-200",
};

const STATUS_LABEL: Record<InboxMessage["status"], string> = {
  new: "new",
  processed: "needs approval",
  replied: "replied",
  archived: "archived",
};

export default function WorkspacePage() {
  const [inbox, setInbox, loaded] = useInbox();
  const [workspace, setWorkspace] = useWorkspace();
  const [runs, setRuns] = useRuns();
  const [, setLog] = useLog();
  const [profile, setProfile] = useProfile();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [batch, setBatch] = useState(false);
  const [mode, setMode] = useState<Mode | null>(null);
  const [modal, setModal] = useState<"new" | "profile" | null>(null);
  const [toast, setToast] = useState("");

  // Refs keep the latest values for sequential batch runs.
  const wsRef = useRef(workspace);
  const profileRef = useRef(profile);
  useEffect(() => void (wsRef.current = workspace), [workspace]);
  useEffect(() => void (profileRef.current = profile), [profile]);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d: { mode: Mode }) => setMode(d.mode))
      .catch(() => setMode(null));
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3500);
  };

  const sorted = [...inbox].sort((a, b) => b.receivedAt - a.receivedAt);
  const selected = sorted.find((m) => m.id === selectedId) ?? sorted[0];
  const run: RunRecord | undefined = selected ? runs[selected.id] : undefined;
  const newCount = inbox.filter((m) => m.status === "new").length;

  const addLog = (entry: Omit<LogEntry, "id" | "at">) => setLog((l) => [{ id: uid(), at: Date.now(), ...entry }, ...l].slice(0, 300));

  async function runAgent(msg: InboxMessage) {
    setRunning(msg.id);
    setSelectedId(msg.id);
    const events: AgentEvent[] = [];
    const record = (result: AgentResult | null) =>
      setRuns((r) => ({ ...r, [msg.id]: { messageId: msg.id, events: [...events], result, at: Date.now() } }));
    const push = (e: AgentEvent) => {
      events.push(e);
      record(null);
    };
    record(null);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, workspace: wsRef.current, profile: profileRef.current }),
      });
      if (!res.ok || !res.body) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        push({ type: "error", message: d.error || "Request failed. Please try again." });
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let result: AgentResult | null = null;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const e = JSON.parse(line) as AgentEvent;
          if (e.type === "start") setMode(e.mode);
          if (e.type === "final") result = e.result;
          else push(e);
        }
      }
      if (!result) return;

      wsRef.current = result.workspace;
      setWorkspace(result.workspace);
      record(result);
      const spam = result.classification?.category === "spam";
      const status: InboxMessage["status"] = spam || !result.draft ? "archived" : "processed";
      setInbox((list) => list.map((m) => (m.id === msg.id ? { ...m, status } : m)));
      addLog({
        messageId: msg.id,
        from: msg.fromName,
        subject: msg.subject,
        category: result.classification?.category ?? "unknown",
        priority: result.classification?.priority ?? "unknown",
        outcome: spam ? "Classified as spam and archived" : result.actions.join("; ") || "No actions",
      });
    } catch {
      push({ type: "error", message: "Connection lost. Please try again." });
    } finally {
      setRunning(null);
    }
  }

  async function runAll() {
    const queue = sorted.filter((m) => m.status === "new");
    if (!queue.length) return;
    setBatch(true);
    for (const m of queue) await runAgent(m);
    setBatch(false);
    flash(`Processed ${queue.length} email${queue.length > 1 ? "s" : ""}. Review the drafts that need approval.`);
  }

  function approve(msg: InboxMessage, draft: Draft) {
    setRuns((r) => {
      const rec = r[msg.id];
      return rec?.result ? { ...r, [msg.id]: { ...rec, result: { ...rec.result, draft } } } : r;
    });
    setInbox((list) => list.map((m) => (m.id === msg.id ? { ...m, status: "replied" } : m)));
    addLog({
      messageId: msg.id,
      from: msg.fromName,
      subject: msg.subject,
      category: runs[msg.id]?.result?.classification?.category ?? "unknown",
      priority: runs[msg.id]?.result?.classification?.priority ?? "unknown",
      outcome: `Reply approved and sent to ${msg.fromEmail} (simulated)`,
    });
    flash("Reply approved. In a real deployment it is sent through Gmail or Outlook.");
  }

  function archive(msg: InboxMessage) {
    setInbox((list) => list.map((m) => (m.id === msg.id ? { ...m, status: "archived" } : m)));
    addLog({ messageId: msg.id, from: msg.fromName, subject: msg.subject, category: "unknown", priority: "unknown", outcome: "Archived by you" });
  }

  const busy = running !== null;

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900 lg:h-dvh">
      <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <Logo />
        {mode && (
          <Badge className={mode === "demo" ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-teal-50 text-teal-700 ring-teal-200"}>
            {MODE_LABEL[mode]}
          </Badge>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button className={btnSecondary} onClick={() => setModal("new")}>
            + Add email
          </button>
          <button className={btnSecondary} onClick={() => setModal("profile")}>
            Business profile
          </button>
          <button
            className={btnSecondary}
            onClick={() => {
              if (window.confirm("Reset the inbox, CRM, tasks and log to the demo data?")) {
                resetDemo();
                setSelectedId(null);
              }
            }}
          >
            Reset demo
          </button>
          <button className={btnPrimary} disabled={busy || newCount === 0} onClick={() => void runAll()}>
            {batch ? "Processing…" : `▶ Run agent on all new (${newCount})`}
          </button>
        </div>
      </header>

      <main className="grid flex-1 grid-cols-1 gap-3 p-3 lg:min-h-0 lg:grid-cols-[300px_minmax(0,1fr)_340px] lg:overflow-hidden">
        {/* Inbox */}
        <section className="flex max-h-[420px] flex-col rounded-2xl border border-slate-200 bg-white lg:max-h-none lg:min-h-0">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold">Inbox</h2>
            <span className="text-xs text-slate-500">{inbox.length} emails</span>
          </div>
          <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
            {loaded &&
              sorted.map((m) => {
                const cls = runs[m.id]?.result?.classification;
                const active = selected?.id === m.id;
                return (
                  <li key={m.id}>
                    <button
                      onClick={() => setSelectedId(m.id)}
                      className={`block w-full px-4 py-3 text-left transition ${active ? "bg-teal-50/70" : "hover:bg-slate-50"}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${m.status === "new" ? "font-semibold" : "text-slate-600"}`}>{m.fromName}</span>
                        <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(m.receivedAt)}</span>
                      </div>
                      <p className={`truncate text-sm ${m.status === "archived" ? "text-slate-400" : "text-slate-700"}`}>{m.subject}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <Badge className={STATUS_STYLE[m.status]}>{running === m.id ? "agent running…" : STATUS_LABEL[m.status]}</Badge>
                        {cls && <CategoryBadge category={cls.category} />}
                        {cls?.priority === "high" && <PriorityBadge priority="high" />}
                      </div>
                    </button>
                  </li>
                );
              })}
          </ul>
        </section>

        {/* Message + agent */}
        <section className="min-w-0 space-y-3 lg:min-h-0 lg:overflow-y-auto">
          {selected ? (
            <>
              <article className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h1 className="text-lg font-semibold">{selected.subject}</h1>
                    <p className="text-sm text-slate-500">
                      {selected.fromName} &lt;{selected.fromEmail}&gt; · {timeAgo(selected.receivedAt)}
                    </p>
                  </div>
                  <button className={btnPrimary} disabled={busy} onClick={() => void runAgent(selected)}>
                    {running === selected.id ? "Running…" : run ? "↻ Run agent again" : "▶ Run agent"}
                  </button>
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{selected.body}</p>
              </article>

              {run && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="mb-3 font-semibold">Agent steps</h2>
                  <AgentTrace events={run.events} running={running === selected.id} />
                </div>
              )}

              {run?.result && (
                <ReviewCard
                  key={`${selected.id}-${run.at}`}
                  message={selected}
                  result={run.result}
                  onApprove={(d) => approve(selected, d)}
                  onArchive={() => archive(selected)}
                />
              )}

              {!run && (
                <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  Click <b>Run agent</b> to watch it classify this email, check the CRM and calendar, and draft a reply for you to approve.
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">Inbox is empty.</div>
          )}
        </section>

        <SidePanel />
      </main>

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg">{toast}</div>
      )}
      {modal === "new" && (
        <NewMessageModal
          onClose={() => setModal(null)}
          onAdd={(m) => {
            setInbox((list) => [m, ...list]);
            setSelectedId(m.id);
          }}
        />
      )}
      {modal === "profile" && <ProfileModal profile={profile} onSave={setProfile} onClose={() => setModal(null)} />}
      <footer className="hidden border-t border-slate-200 bg-white px-4 py-1.5 text-center text-[11px] text-slate-400 lg:block">
        Your data stays in this browser. <Link href="/" className="underline">About InboxPilot</Link>
      </footer>
    </div>
  );
}

function ReviewCard({
  message,
  result,
  onApprove,
  onArchive,
}: {
  message: InboxMessage;
  result: AgentResult;
  onApprove: (d: Draft) => void;
  onArchive: () => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(result.draft);
  const replied = message.status === "replied";
  const archived = message.status === "archived";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="font-semibold">Result</h2>
      {result.classification && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <CategoryBadge category={result.classification.category} />
          <PriorityBadge priority={result.classification.priority} />
          <p className="w-full pt-1 text-sm text-slate-600">{result.classification.summary}</p>
        </div>
      )}
      {result.escalation && (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          🚩 Escalated to you: {result.escalation}
        </p>
      )}
      {result.actions.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-slate-600">
          {result.actions.map((a, i) => (
            <li key={i}>✓ {a}</li>
          ))}
        </ul>
      )}

      {draft && (
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
          <p className="text-sm font-medium text-slate-700">
            {replied ? "Sent reply" : "Draft reply: edit anything, then approve"}
          </p>
          <input
            className={input}
            value={draft.subject}
            disabled={replied}
            onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
          />
          <textarea
            className={`${input} min-h-[220px] font-[inherit] leading-relaxed`}
            value={draft.body}
            disabled={replied}
            onChange={(e) => setDraft({ ...draft, body: e.target.value })}
          />
          {!replied && !archived && (
            <div className="flex flex-wrap justify-end gap-2">
              <button className={btnSecondary} onClick={onArchive}>
                Archive without replying
              </button>
              <button className={btnPrimary} disabled={!draft.body.trim()} onClick={() => onApprove(draft)}>
                ✓ Approve &amp; send
              </button>
            </div>
          )}
          {replied && <p className="text-right text-xs text-slate-500">Sent to {message.fromEmail} (simulated in this demo)</p>}
        </div>
      )}
      {!draft && result.classification?.category === "spam" && (
        <p className="mt-3 text-sm text-slate-500">No reply drafted. Spam is archived automatically.</p>
      )}
    </div>
  );
}
