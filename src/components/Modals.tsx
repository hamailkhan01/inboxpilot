"use client";

import { useState } from "react";
import type { BusinessProfile, InboxMessage } from "@/lib/types";
import { uid } from "@/lib/store";
import { DEFAULT_PROFILE } from "@/lib/sampleData";
import { Modal, btnPrimary, btnSecondary, input } from "./ui";

export function NewMessageModal({ onClose, onAdd }: { onClose: () => void; onAdd: (m: InboxMessage) => void }) {
  const [form, setForm] = useState({ fromName: "", fromEmail: "", subject: "", body: "" });
  const valid = form.fromName.trim() && /^\S+@\S+\.\S+$/.test(form.fromEmail) && form.subject.trim() && form.body.trim().length > 10;

  return (
    <Modal title="Add a test email" onClose={onClose}>
      <p className="mb-4 text-sm text-slate-500">
        Paste any business email (a lead, a complaint, a partnership request) and watch the agent handle it.
      </p>
      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={input} placeholder="Sender name" value={form.fromName} onChange={(e) => setForm({ ...form, fromName: e.target.value })} />
          <input className={input} placeholder="sender@company.com" value={form.fromEmail} onChange={(e) => setForm({ ...form, fromEmail: e.target.value })} />
        </div>
        <input className={input} placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
        <textarea
          className={`${input} min-h-[160px]`}
          placeholder="Email body…"
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
        />
        <div className="flex justify-end gap-2">
          <button className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button
            className={btnPrimary}
            disabled={!valid}
            onClick={() => {
              onAdd({ id: uid(), ...form, receivedAt: Date.now(), status: "new" });
              onClose();
            }}
          >
            Add to inbox
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function ProfileModal({
  profile,
  onSave,
  onClose,
}: {
  profile: BusinessProfile;
  onSave: (p: BusinessProfile) => void;
  onClose: () => void;
}) {
  const [p, setP] = useState(profile);
  const field = (key: keyof BusinessProfile, label: string, rows?: number) => (
    <label className="grid gap-1">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {rows ? (
        <textarea className={input} rows={rows} value={p[key]} onChange={(e) => setP({ ...p, [key]: e.target.value })} />
      ) : (
        <input className={input} value={p[key]} onChange={(e) => setP({ ...p, [key]: e.target.value })} />
      )}
    </label>
  );
  return (
    <Modal title="Business profile" onClose={onClose}>
      <p className="mb-4 text-sm text-slate-500">The agent follows these details and policies when it writes replies.</p>
      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {field("name", "Business name")}
          {field("owner", "Owner (signs replies)")}
        </div>
        {field("services", "Services", 2)}
        {field("pricing", "Pricing guide", 3)}
        {field("policies", "Policies the agent must follow", 3)}
        <div className="flex justify-between gap-2">
          <button className={btnSecondary} onClick={() => setP(DEFAULT_PROFILE)}>
            Reset
          </button>
          <div className="flex gap-2">
            <button className={btnSecondary} onClick={onClose}>
              Cancel
            </button>
            <button
              className={btnPrimary}
              onClick={() => {
                onSave(p);
                onClose();
              }}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
