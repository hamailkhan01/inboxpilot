export type Category = "sales_lead" | "support" | "partnership" | "billing" | "spam" | "other";
export type Priority = "high" | "medium" | "low";
export type Stage = "new_lead" | "qualified" | "customer" | "partner" | "other";
export type MessageStatus = "new" | "processed" | "replied" | "archived";
export type Mode = "anthropic" | "openai" | "demo";

export type InboxMessage = {
  id: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  body: string;
  receivedAt: number;
  status: MessageStatus;
};

export type Contact = {
  id: string;
  name: string;
  email: string;
  company?: string;
  stage: Stage;
  budget?: string;
  notes: string[];
  updatedAt: number;
};

export type Task = {
  id: string;
  title: string;
  dueAt: number;
  contactEmail?: string;
  messageId?: string;
  done: boolean;
};

export type Slot = {
  id: string;
  start: number;
  booked: boolean;
};

export type Workspace = {
  contacts: Contact[];
  tasks: Task[];
  slots: Slot[];
};

export type Classification = {
  category: Category;
  priority: Priority;
  summary: string;
};

export type Draft = {
  subject: string;
  body: string;
};

export type AgentResult = {
  classification: Classification | null;
  draft: Draft | null;
  escalation: string | null;
  actions: string[];
  workspace: Workspace;
};

export type AgentEvent =
  | { type: "start"; mode: Mode }
  | { type: "thought"; text: string }
  | { type: "tool_call"; id: string; name: string; input: Record<string, unknown> }
  | { type: "tool_result"; id: string; name: string; output: unknown }
  | { type: "final"; result: AgentResult }
  | { type: "error"; message: string };

export type BusinessProfile = {
  name: string;
  owner: string;
  services: string;
  pricing: string;
  policies: string;
};

export type LogEntry = {
  id: string;
  at: number;
  messageId: string;
  from: string;
  subject: string;
  category: Category | "unknown";
  priority: Priority | "unknown";
  outcome: string;
};

export type RunRecord = {
  messageId: string;
  events: AgentEvent[];
  result: AgentResult | null;
  at: number;
};
