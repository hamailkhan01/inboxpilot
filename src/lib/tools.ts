import type {
  AgentResult,
  Category,
  Classification,
  Contact,
  Draft,
  InboxMessage,
  Priority,
  Stage,
  Workspace,
} from "./types";

// Tool definitions in JSON Schema, shared by the Claude and OpenAI agent loops.
export type ToolDef = {
  name: string;
  description: string;
  input_schema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
};

const CATEGORIES: Category[] = ["sales_lead", "support", "partnership", "billing", "spam", "other"];
const PRIORITIES: Priority[] = ["high", "medium", "low"];
const STAGES: Stage[] = ["new_lead", "qualified", "customer", "partner", "other"];

export const TOOLS: ToolDef[] = [
  {
    name: "classify_message",
    description:
      "Record the category, priority and a one-sentence summary of the email. Call this first, exactly once.",
    input_schema: {
      type: "object",
      properties: {
        category: { type: "string", enum: CATEGORIES },
        priority: { type: "string", enum: PRIORITIES },
        summary: { type: "string", description: "One sentence, max 25 words." },
      },
      required: ["category", "priority", "summary"],
    },
  },
  {
    name: "lookup_contact",
    description: "Look up a contact in the CRM by email address. Returns the contact or null.",
    input_schema: {
      type: "object",
      properties: { email: { type: "string" } },
      required: ["email"],
    },
  },
  {
    name: "upsert_contact",
    description:
      "Create or update a CRM contact. Use for new leads and partners, and to add a note to existing contacts.",
    input_schema: {
      type: "object",
      properties: {
        email: { type: "string" },
        name: { type: "string" },
        company: { type: "string" },
        stage: { type: "string", enum: STAGES },
        budget: { type: "string", description: "Only if the sender stated one, e.g. '$6,000'." },
        note: { type: "string", description: "Short note to append to the contact's history." },
      },
      required: ["email", "name", "stage"],
    },
  },
  {
    name: "find_meeting_slots",
    description: "Return the next free 30-minute discovery call slots from the calendar.",
    input_schema: {
      type: "object",
      properties: { count: { type: "number", description: "How many slots to return (1-5)." } },
    },
  },
  {
    name: "create_task",
    description: "Create a follow-up task for the team.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        due_in_days: { type: "number", description: "0 = today, 1 = tomorrow." },
        contact_email: { type: "string" },
      },
      required: ["title", "due_in_days"],
    },
  },
  {
    name: "draft_reply",
    description:
      "Save a reply draft for human approval. Nothing is sent automatically. Do not draft replies to spam.",
    input_schema: {
      type: "object",
      properties: {
        subject: { type: "string" },
        body: { type: "string", description: "Plain-text email body, signed by the owner." },
      },
      required: ["subject", "body"],
    },
  },
  {
    name: "escalate_to_human",
    description:
      "Flag the email for the owner's personal attention (billing disputes, refunds, angry customers, anything risky).",
    input_schema: {
      type: "object",
      properties: { reason: { type: "string" } },
      required: ["reason"],
    },
  },
];

const str = (v: unknown, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const pick = <T extends string>(v: unknown, allowed: T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;

function uid(prefix: string) {
  return `${prefix}${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Executes tool calls against a private copy of the workspace.
 * The final workspace is returned to the browser, which stores it.
 */
export class ToolRunner {
  workspace: Workspace;
  classification: Classification | null = null;
  draft: Draft | null = null;
  escalation: string | null = null;
  actions: string[] = [];

  constructor(
    workspace: Workspace,
    private message: InboxMessage,
  ) {
    this.workspace = structuredClone(workspace);
  }

  run(name: string, input: Record<string, unknown>): unknown {
    switch (name) {
      case "classify_message": {
        this.classification = {
          category: pick(input.category, CATEGORIES, "other"),
          priority: pick(input.priority, PRIORITIES, "medium"),
          summary: str(input.summary, 300),
        };
        return { ok: true, recorded: this.classification };
      }
      case "lookup_contact": {
        const email = str(input.email).toLowerCase();
        const c = this.workspace.contacts.find((x) => x.email.toLowerCase() === email);
        return c ? { found: true, contact: c } : { found: false, contact: null };
      }
      case "upsert_contact": {
        const email = str(input.email).toLowerCase() || this.message.fromEmail.toLowerCase();
        const existing = this.workspace.contacts.find((x) => x.email.toLowerCase() === email);
        const note = str(input.note, 300);
        const budget = str(input.budget, 40);
        if (existing) {
          existing.stage = pick(input.stage, STAGES, existing.stage);
          if (str(input.company)) existing.company = str(input.company, 80);
          if (budget) existing.budget = budget;
          if (note) existing.notes.push(note);
          existing.updatedAt = Date.now();
          this.actions.push(`Updated CRM contact ${existing.name}`);
          return { ok: true, action: "updated", contact: existing };
        }
        const created: Contact = {
          id: uid("c"),
          name: str(input.name, 80) || this.message.fromName,
          email,
          company: str(input.company, 80) || undefined,
          stage: pick(input.stage, STAGES, "new_lead"),
          budget: budget || undefined,
          notes: note ? [note] : [],
          updatedAt: Date.now(),
        };
        this.workspace.contacts.push(created);
        this.actions.push(`Added ${created.name} to CRM (${created.stage.replace("_", " ")})`);
        return { ok: true, action: "created", contact: created };
      }
      case "find_meeting_slots": {
        const count = Math.min(Math.max(Number(input.count) || 3, 1), 5);
        const free = this.workspace.slots
          .filter((s) => !s.booked && s.start > Date.now())
          .sort((a, b) => a.start - b.start)
          .slice(0, count)
          .map((s) => ({ id: s.id, start: new Date(s.start).toISOString(), label: formatSlot(s.start) }));
        return { slots: free };
      }
      case "create_task": {
        const days = Math.min(Math.max(Number(input.due_in_days) || 0, 0), 30);
        const due = new Date();
        due.setDate(due.getDate() + days);
        due.setHours(17, 0, 0, 0);
        const task = {
          id: uid("t"),
          title: str(input.title, 140) || "Follow up",
          dueAt: due.getTime(),
          contactEmail: str(input.contact_email) || this.message.fromEmail,
          messageId: this.message.id,
          done: false,
        };
        this.workspace.tasks.push(task);
        this.actions.push(`Created task: ${task.title}`);
        return { ok: true, task };
      }
      case "draft_reply": {
        this.draft = {
          subject: str(input.subject, 200) || `Re: ${this.message.subject}`,
          body: str(input.body, 4000),
        };
        this.actions.push("Drafted a reply for your approval");
        return { ok: true, status: "saved_for_human_approval" };
      }
      case "escalate_to_human": {
        this.escalation = str(input.reason, 300) || "Needs owner review";
        this.actions.push(`Escalated to owner: ${this.escalation}`);
        return { ok: true };
      }
      default:
        return { error: `Unknown tool: ${name}` };
    }
  }

  result(): AgentResult {
    return {
      classification: this.classification,
      draft: this.draft,
      escalation: this.escalation,
      actions: this.actions,
      workspace: this.workspace,
    };
  }
}

export function formatSlot(ms: number): string {
  return new Date(ms).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }) + " UTC";
}
