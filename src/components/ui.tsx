import type { Category, Priority } from "@/lib/types";

export const CATEGORY_STYLE: Record<Category, { label: string; cls: string }> = {
  sales_lead: { label: "Sales lead", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  support: { label: "Support", cls: "bg-sky-50 text-sky-700 ring-sky-200" },
  partnership: { label: "Partnership", cls: "bg-violet-50 text-violet-700 ring-violet-200" },
  billing: { label: "Billing", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  spam: { label: "Spam", cls: "bg-slate-100 text-slate-500 ring-slate-200" },
  other: { label: "Other", cls: "bg-slate-50 text-slate-600 ring-slate-200" },
};

export const PRIORITY_STYLE: Record<Priority, string> = {
  high: "bg-rose-50 text-rose-700 ring-rose-200",
  medium: "bg-orange-50 text-orange-700 ring-orange-200",
  low: "bg-slate-50 text-slate-500 ring-slate-200",
};

export function Badge({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${className}`}>
      {children}
    </span>
  );
}

export function CategoryBadge({ category }: { category: Category }) {
  const s = CATEGORY_STYLE[category];
  return <Badge className={s.cls}>{s.label}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge className={PRIORITY_STYLE[priority]}>{priority} priority</Badge>;
}

export const btn = "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40";
export const btnPrimary = `${btn} bg-teal-600 text-white hover:bg-teal-500`;
export const btnSecondary = `${btn} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
export const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100";

export function timeAgo(ms: number): string {
  const diff = Math.max(0, Date.now() - ms);
  const m = Math.round(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="text-xl leading-none text-slate-400 hover:text-slate-700">
            ×
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
