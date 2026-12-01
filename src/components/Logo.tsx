import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-600 text-white">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth={2.2}>
          <path d="M4 7l8 6 8-6" strokeLinejoin="round" />
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M17 2l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="currentColor" stroke="none" />
        </svg>
      </span>
      InboxPilot
    </Link>
  );
}
