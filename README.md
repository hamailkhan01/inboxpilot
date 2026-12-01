# InboxPilot: AI Email Agent with CRM & Workflow Automation

An AI agent that reads incoming business emails and **acts on them**: it classifies each one, checks and updates the CRM, finds free meeting slots, creates follow-up tasks, escalates sensitive cases to the owner, and drafts a reply. **Nothing is sent until a human approves it.**

**Live demo:** [inboxpilot-one.vercel.app](https://inboxpilot-one.vercel.app)

![Agent steps](docs/screenshots/agent-steps.png)

---

## What the agent does

| Email type | Agent's path |
|---|---|
| **Sales lead** | classify → look up CRM → add/qualify lead (with budget) → check calendar → draft reply offering call slots → follow-up task |
| **Support issue** | classify → look up customer → escalate if urgent → draft acknowledgement → "investigate" task due today |
| **Partnership** | classify → add as partner → check calendar → draft reply proposing a call → prep task |
| **Billing / refund** | classify → escalate to owner (policy) → holding reply → billing-check task. Never confirms refunds itself. |
| **Spam** | classify → archive. No reply, no CRM changes. |

The model decides which tools to call and in what order. Every step's input and output is shown in the UI.

| Draft review & approval | Escalation & tasks |
|---|---|
| ![Draft](docs/screenshots/draft-approval.png) | ![Escalation](docs/screenshots/escalation-tasks.png) |

## Features

| Feature | Details |
|---|---|
| Tool-calling agent loop | Multi-step loop using **Claude tool use** or **OpenAI function calling**, with 7 tools sharing one JSON-Schema definition |
| Human in the loop | Replies are drafts. Edit, then approve. Refunds and disputes are escalated by policy. |
| Batch automation | "Run agent on all new" processes the whole inbox sequentially, with shared CRM state |
| Business rules | Services, pricing guide and policies are editable and injected into the agent's instructions |
| Live step streaming | The server streams agent events as NDJSON, so the UI shows each tool call as it happens |
| CRM, tasks, calendar, activity log | All updated by the agent, with CRM and log CSV export |
| Free demo mode | With no API key, a rule-based planner drives the **same tools**, so the demo costs nothing to host |
| Safety basics | Input validation and size limits, per-visitor rate limiting, step cap, and email content treated as data (prompt-injection guard in the system prompt) |

## Tools

| Tool | Purpose |
|---|---|
| `classify_message` | Category, priority, one-line summary |
| `lookup_contact` | Find the sender in the CRM |
| `upsert_contact` | Create/update a lead, customer or partner |
| `find_meeting_slots` | Free discovery-call slots |
| `create_task` | Follow-up task with due date |
| `draft_reply` | Save a reply for human approval |
| `escalate_to_human` | Flag for the owner's attention |

## Tech stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Claude API / OpenAI API (tool calling) · NDJSON streaming · Vercel

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY or OPENAI_API_KEY
npm run dev
```

Open http://localhost:3000 (landing page) and http://localhost:3000/app (the agent workspace).

## Deploy to Vercel

1. Push this repo to GitHub.
2. In Vercel: **Add New → Project** and import the repo. Keep the defaults.
3. Optional: add `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` under Environment Variables. Without one, the live demo runs in free demo mode.
4. Click **Deploy**.

## Project structure

```
src/
  app/
    page.tsx              Landing page
    app/page.tsx          Agent workspace: inbox, agent steps, review, side panel
    api/agent/route.ts    Runs the agent and streams events (NDJSON)
    api/status/route.ts   Reports demo / Claude / OpenAI mode
  components/
    AgentTrace.tsx        Step-by-step tool call timeline
    SidePanel.tsx         CRM, tasks, calendar, activity log
    Modals.tsx            Add test email, business profile
  lib/
    tools.ts              Tool schemas + executor (ToolRunner)
    agent.ts              Claude / OpenAI tool-calling loops + system prompt
    demoAgent.ts          Rule-based planner for demo mode
    store.ts              localStorage-backed state
    sampleData.ts         Fictional business, inbox and CRM
```

## Production roadmap

- Gmail / Outlook integration (OAuth) to read real mail and send approved replies
- HubSpot / Pipedrive / Google Sheets connectors instead of the built-in CRM
- Google Calendar booking once a slot is accepted
- Server-side storage with auth, plus scheduled runs (e.g. every 10 minutes)

---

Built by **[Hamail Aslam Khan](https://github.com/hamailkhan01)**. Northbeam Studio and all sample emails are fictional.
