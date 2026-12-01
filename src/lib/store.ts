"use client";

import { useCallback, useEffect, useState } from "react";
import type { BusinessProfile, InboxMessage, LogEntry, RunRecord, Workspace } from "./types";
import { DEFAULT_PROFILE, sampleInbox, sampleWorkspace } from "./sampleData";

// All demo data lives in the browser (localStorage): no database needed,
// and every visitor gets their own sandbox.

export const KEYS = {
  inbox: "inboxpilot.inbox.v1",
  workspace: "inboxpilot.workspace.v1",
  runs: "inboxpilot.runs.v1",
  log: "inboxpilot.log.v1",
  profile: "inboxpilot.profile.v1",
} as const;

const EVENT = "inboxpilot:store";

function read<T>(key: string, fallback: () => T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback();
  } catch {
    return fallback();
  }
}

function write<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked: keep working in memory
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
}

function useStored<T>(key: string, fallback: () => T) {
  const [value, setValue] = useState<T>(fallback);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setValue(read(key, fallback));
    setLoaded(true);
    const sync = (e: Event) => {
      const changed = e instanceof StorageEvent ? e.key : (e as CustomEvent<string>).detail;
      if (changed === key) setValue(read(key, fallback));
    };
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved = typeof next === "function" ? (next as (p: T) => T)(read(key, fallback)) : next;
      setValue(resolved);
      write(key, resolved);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  return [value, update, loaded] as const;
}

export const useInbox = () => useStored<InboxMessage[]>(KEYS.inbox, sampleInbox);
export const useWorkspace = () => useStored<Workspace>(KEYS.workspace, sampleWorkspace);
export const useRuns = () => useStored<Record<string, RunRecord>>(KEYS.runs, () => ({}));
export const useLog = () => useStored<LogEntry[]>(KEYS.log, () => []);
export const useProfile = () => useStored<BusinessProfile>(KEYS.profile, () => DEFAULT_PROFILE);

export function resetDemo() {
  for (const key of Object.values(KEYS)) window.localStorage.removeItem(key);
  for (const key of Object.values(KEYS)) window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const blob = new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
