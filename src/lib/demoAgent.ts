import "server-only";
import { ToolRunner } from "./tools";
import type { AgentEvent, BusinessProfile, Category, InboxMessage, Priority, Stage, Workspace } from "./types";

// Demo mode: a rule-based planner that drives the SAME tools as the LLM agent,
// so the full workflow can be shown live with no API key and zero cost.

const RULES: { category: Category; words: RegExp }[] = [
  { category: "spam", words: /\b(guarantee[d]?|backlinks?|click here|90% off|limited offer|crypto|winner|lottery|seo package)\b/i },
  { category: "billing", words: /\b(invoice|refund|charged|charge|payment|billing|receipt|overcharged)\b/i },
  { category: "partnership", words: /\b(partner(ship)?|collaborat\w*|referral|white[- ]label|joint venture)\b/i },
  { category: "support", words: /\b(error|bug|broken|not working|down|crash\w*|issue|can'?t log ?in|outage|fix)\b/i },
  { category: "sales_lead", words: /\b(quote|budget|proposal|website|web app|mvp|chatbot|build|hire|project|redesign|pricing|cost)\b/i },
];

function classify(m: InboxMessage): { category: Category; priority: Priority } {
  const text = `${m.subject}\n${m.body}`;
  const category = RULES.find((r) => r.words.test(text))?.category ?? "other";
  const urgent = /\b(urgent|asap|immediately|today|losing|down)\b/i.test(text);
  const budget = extractBudget(text);
  const big = budget ? budgetValue(budget) >= 8000 : false;
  let priority: Priority = "medium";
  if (category === "spam") priority = "low";
  else if (urgent || (category === "sales_lead" && big)) priority = "high";
  else if (category === "billing") priority = "high";
  return { category, priority };
}

function extractBudget(text: string): string | undefined {
  const m = text.match(/\$\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\s?(k)?\b/i);
  if (!m) return undefined;
  return `$${m[1]}${m[2] ? "k" : ""}`;
}

function budgetValue(b: string): number {
  const n = Number(b.replace(/[$,k]/gi, ""));
  return /k$/i.test(b) ? n * 1000 : n;
}

function extractCompany(m: InboxMessage): string | undefined {
  const lines = m.body.trim().split("\n").map((l) => l.trim()).filter(Boolean);
  const last = lines.slice(-2).join(" ");
  const comma = last.match(/,\s*([A-Z][\w&.\- ]{1,40})$/);
  if (comma) return comma[1].trim();
  const own = m.body.match(/\b(?:I run|founder of|at)\s+([A-Z][\w&.\-]+(?:\s[A-Z][\w&.\-]+)?)/);
  if (own) return own[1].trim();
  const last1 = lines[lines.length - 1];
  if (last1 && last1 !== m.fromName && last1.length < 40 && !/thanks|regards|best/i.test(last1)) {
    return last1.replace(/^(Founder|Operations|Head of \w+)[, ]*/i, "").trim() || undefined;
  }
  return undefined;
}

function summarize(m: InboxMessage, category: Category, budget?: string): string {
  const who = m.fromName.split(" ")[0];
  switch (category) {
    case "sales_lead":
      return `${who} is asking about a new project: "${m.subject}"${budget ? `, budget ${budget}` : ""}.`;
    case "support":
      return `${who} reports a problem: "${m.subject.replace(/^urgent:\s*/i, "")}".`;
    case "partnership":
      return `${who} proposes a partnership: "${m.subject}".`;
    case "billing":
      return `${who} has a billing question: "${m.subject}".`;
    case "spam":
      return "Unsolicited promotional email, likely spam.";
    default:
      return `${who} sent a general message: ${m.subject}.`;
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function runDemoAgent(
  message: InboxMessage,
  workspace: Workspace,
  profile: BusinessProfile,
  emit: (e: AgentEvent) => void,
) {
  const runner = new ToolRunner(workspace, message);
  let n = 0;
  const call = async (name: string, input: Record<string, unknown>) => {
    const id = `demo_${++n}`;
    emit({ type: "tool_call", id, name, input });
    await wait(350);
    const output = runner.run(name, input);
    emit({ type: "tool_result", id, name, output });
    await wait(150);
    return output;
  };

  const text = `${message.subject}\n${message.body}`;
  const { category, priority } = classify(message);
  const budget = extractBudget(text);
  const company = extractCompany(message);
  const first = message.fromName.split(" ")[0];
  const sign = `Best regards,\n${profile.owner}\n${profile.name}`;

  emit({ type: "thought", text: `Reading the email from ${message.fromName} and deciding how to handle it.` });
  await wait(300);
  await call("classify_message", { category, priority, summary: summarize(message, category, budget) });

  if (category === "spam") {
    emit({ type: "thought", text: "This is promotional spam. No reply, no CRM changes." });
    emit({ type: "final", result: runner.result() });
    return;
  }

  const lookup = (await call("lookup_contact", { email: message.fromEmail })) as { found: boolean; contact: { stage: Stage } | null };
  const known = lookup.found;

  if (category === "sales_lead") {
    emit({ type: "thought", text: "A new project enquiry. I'll add them to the CRM, find call slots and draft a reply." });
    const hasTimeline = /\b(before|by|launch|deadline|q[1-4]|january|february|march|april|may|june|july|august|september|october|november|december|weeks?|months?)\b/i.test(text);
    await call("upsert_contact", {
      email: message.fromEmail,
      name: message.fromName,
      company,
      stage: budget && hasTimeline ? "qualified" : "new_lead",
      budget,
      note: `Enquiry: ${message.subject}${budget ? ` · budget ${budget}` : ""}`,
    });
    const slots = (await call("find_meeting_slots", { count: 3 })) as { slots: { label: string }[] };
    const list = slots.slots.map((s) => `- ${s.label}`).join("\n");
    await call("draft_reply", {
      subject: `Re: ${message.subject}`,
      body: `Hi ${first},\n\nThanks for reaching out about your project${company ? ` at ${company}` : ""}. It sounds like a great fit for what we do.\n\nBefore we send a quote, we'd like to understand your goals in a quick 30-minute discovery call. Here are a few times that work for us:\n${list}\n\nJust reply with the slot that suits you, or suggest another time.\n\n${sign}`,
    });
    await call("create_task", { title: `Follow up with ${message.fromName} on proposal`, due_in_days: 2, contact_email: message.fromEmail });
  } else if (category === "support") {
    emit({ type: "thought", text: known ? "An existing customer reporting a problem. I'll prioritise it." : "A support request from an unknown sender." });
    if (priority === "high") await call("escalate_to_human", { reason: `Urgent support issue: ${message.subject}` });
    await call("draft_reply", {
      subject: `Re: ${message.subject}`,
      body: `Hi ${first},\n\nThanks for letting us know, and sorry for the trouble. We're looking into it now and will update you as soon as we know more.\n\nIf you can, please send a screenshot of the error and the time it happened. It helps us fix it faster.\n\n${sign}`,
    });
    await call("create_task", { title: `Investigate: ${message.subject.replace(/^urgent:\s*/i, "")}`, due_in_days: priority === "high" ? 0 : 1, contact_email: message.fromEmail });
    if (known) await call("upsert_contact", { email: message.fromEmail, name: message.fromName, stage: lookup.contact?.stage ?? "customer", note: `Support: ${message.subject}` });
  } else if (category === "partnership") {
    emit({ type: "thought", text: "A partnership proposal. I'll log them as a partner and propose a call." });
    await call("upsert_contact", { email: message.fromEmail, name: message.fromName, company, stage: "partner", note: `Partnership proposal: ${message.subject}` });
    const slots = (await call("find_meeting_slots", { count: 2 })) as { slots: { label: string }[] };
    await call("draft_reply", {
      subject: `Re: ${message.subject}`,
      body: `Hi ${first},\n\nThanks for thinking of us. A referral partnership could work well for both sides.\n\nWould you be free for a short call at one of these times?\n${slots.slots.map((s) => `- ${s.label}`).join("\n")}\n\n${sign}`,
    });
    await call("create_task", { title: `Prepare partnership call with ${message.fromName}`, due_in_days: 3, contact_email: message.fromEmail });
  } else if (category === "billing") {
    emit({ type: "thought", text: "A billing matter. Policy says the owner handles refunds personally, so I'll escalate and send a holding reply." });
    await call("escalate_to_human", { reason: `Billing: ${message.subject}` });
    await call("draft_reply", {
      subject: `Re: ${message.subject}`,
      body: `Hi ${first},\n\nThanks for flagging this. ${profile.owner} will personally check your account and get back to you within one business day.\n\n${sign}`,
    });
    await call("create_task", { title: `Check billing for ${message.fromName}`, due_in_days: 1, contact_email: message.fromEmail });
  } else {
    await call("draft_reply", {
      subject: `Re: ${message.subject}`,
      body: `Hi ${first},\n\nThanks for your message. We'll get back to you shortly.\n\n${sign}`,
    });
  }

  emit({ type: "thought", text: `Done: ${runner.actions.length} action${runner.actions.length === 1 ? "" : "s"} taken. The reply is waiting for your approval.` });
  emit({ type: "final", result: runner.result() });
}
