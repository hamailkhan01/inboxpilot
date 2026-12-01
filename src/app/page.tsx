import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SITE } from "@/lib/site";

const STEPS = [
  { n: "01", title: "An email arrives", body: "A lead, a bug report, a partnership pitch, a billing question or plain spam." },
  { n: "02", title: "The agent decides and acts", body: "It classifies the email, checks the CRM, looks at your calendar, updates records and creates tasks, using real tool calls." },
  { n: "03", title: "You approve", body: "Every reply waits as a draft. Edit it if you like, click approve, and the agent's work is done." },
];

const TOOLS = [
  ["🏷️", "classify_message", "Category, priority and a one-line summary"],
  ["🔎", "lookup_contact", "Checks whether the sender is already in the CRM"],
  ["👤", "upsert_contact", "Creates or updates leads, customers and partners"],
  ["📅", "find_meeting_slots", "Finds free discovery-call times"],
  ["✅", "create_task", "Adds follow-up tasks with due dates"],
  ["✉️", "draft_reply", "Writes a ready-to-send reply for approval"],
  ["🚩", "escalate_to_human", "Flags refunds, disputes and urgent issues"],
];

const FEATURES = [
  { title: "Real tool-calling agent", body: "A multi-step agent loop on Claude or OpenAI function calling. You can inspect every step's input and output." },
  { title: "Human in the loop", body: "Nothing is sent automatically. Sensitive cases like refunds are escalated to the owner by policy." },
  { title: "Batch automation", body: "Process the whole inbox in one click: spam archived, leads in the CRM, tasks created, drafts ready." },
  { title: "Business rules", body: "Set your services, pricing guide and policies, and the agent follows them in every reply." },
  { title: "Activity log & CSV export", body: "Every run and approval is logged, and the CRM and log export to CSV for Sheets or Excel." },
  { title: "Free demo mode", body: "With no API key, a rule-based planner drives the same tools, so the demo runs at zero cost." },
];

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="flex items-center gap-1 text-sm">
            <a href="#how" className="hidden rounded-md px-3 py-2 text-slate-600 hover:text-slate-900 sm:block">
              How it works
            </a>
            <a href={SITE.repoUrl} className="rounded-md px-3 py-2 text-slate-600 hover:text-slate-900">
              GitHub
            </a>
            <Link href="/app" className="ml-1 rounded-lg bg-slate-900 px-3.5 py-2 font-medium text-white hover:bg-slate-700">
              Open live demo
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(13,148,136,0.14),transparent)]" />
          <div className="mx-auto max-w-6xl px-5 pb-16 pt-20 text-center sm:pt-28">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-500" /> AI agent · workflow automation
            </span>
            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
              An AI agent that <span className="text-teal-600">clears your inbox</span> for you
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
              InboxPilot reads every incoming email, updates your CRM, checks your calendar, creates follow-up tasks and drafts the
              reply. You just review and approve.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/app"
                className="rounded-xl bg-teal-600 px-6 py-3 font-medium text-white shadow-lg shadow-teal-600/25 hover:bg-teal-500"
              >
                Try the live demo
              </Link>
              <a href="#how" className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-medium text-slate-800 hover:bg-slate-50">
                See how it works
              </a>
            </div>
            <p className="mt-4 text-sm text-slate-500">No sign-up. The demo inbox has 6 sample emails ready to process.</p>
          </div>
        </section>

        <section id="how" className="border-t border-slate-200 bg-slate-50 py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-center text-3xl font-bold tracking-tight">How it works</h2>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map((s) => (
                <div key={s.n} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <span className="text-sm font-semibold text-teal-600">{s.n}</span>
                  <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-slate-600">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">The agent&apos;s toolbox</h2>
              <p className="mt-3 text-slate-600">
                The model decides which tools to call, and in what order, for each email. A sales lead and a refund request take
                completely different paths.
              </p>
            </div>
            <ul className="grid gap-2">
              {TOOLS.map(([icon, name, desc]) => (
                <li key={name} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
                  <span className="text-lg">{icon}</span>
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">{name}</code>
                  <span className="text-sm text-slate-600">{desc}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-slate-50 py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-center text-3xl font-bold tracking-tight">Built to be trusted</h2>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-slate-600">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="mx-auto max-w-4xl rounded-3xl bg-slate-900 px-6 py-14 text-center text-white">
            <h2 className="text-3xl font-bold tracking-tight">Want an AI agent for your workflow?</h2>
            <p className="mx-auto mt-3 max-w-xl text-slate-300">
              Email triage, lead qualification, support routing, CRM updates and reporting, built around your tools and rules.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/app" className="rounded-xl bg-teal-500 px-6 py-3 font-medium text-white hover:bg-teal-400">
                Try the demo
              </Link>
              <a href={SITE.authorUrl} className="rounded-xl bg-white px-6 py-3 font-medium text-slate-900 hover:bg-slate-100">
                Contact {SITE.authorName}
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        Built by{" "}
        <a href={SITE.authorUrl} className="font-medium text-slate-700 hover:underline">
          {SITE.authorName}
        </a>{" "}
        · Northbeam Studio and all sample emails are fictional.
      </footer>
    </>
  );
}
