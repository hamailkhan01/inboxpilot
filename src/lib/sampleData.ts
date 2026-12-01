import type { BusinessProfile, InboxMessage, Workspace } from "./types";

// Fictional business used for the live demo. Replace from the Settings panel.
export const DEFAULT_PROFILE: BusinessProfile = {
  name: "Northbeam Studio",
  owner: "Sara",
  services:
    "Website design and development, web apps and MVPs, AI chatbots for customer support, monthly maintenance plans.",
  pricing:
    "Websites from $3,000. Web apps / MVPs from $8,000. AI chatbots from $2,500. Maintenance plans from $300/month. Exact quotes only after a discovery call.",
  policies:
    "Never promise a fixed price or deadline in email; offer a 30-minute discovery call instead. Refunds and billing disputes are handled by Sara personally. Reply within one business day.",
};

const HOUR = 3600_000;
const now = () => Date.now();

export function sampleInbox(): InboxMessage[] {
  const t = now();
  return [
    {
      id: "m1",
      fromName: "Daniel Price",
      fromEmail: "daniel@brightcart.example",
      subject: "Quote for a new e-commerce website",
      body: "Hi there,\n\nWe're a small online store selling handmade candles and our Shopify theme feels outdated. We'd like a custom website with a better checkout and a blog. Our budget is around $6,000 and we'd love to launch before March.\n\nCould you send a quote or let me know next steps?\n\nThanks,\nDaniel Price\nFounder, BrightCart",
      receivedAt: t - 2 * HOUR,
      status: "new",
    },
    {
      id: "m2",
      fromName: "Mia Chen",
      fromEmail: "mia@lumenhealth.example",
      subject: "URGENT: booking form not working",
      body: "Hello,\n\nThe appointment booking form on our site has been throwing an error since this morning. Patients can't book and we're losing appointments. Can someone look at this ASAP?\n\nMia Chen\nOperations, Lumen Health",
      receivedAt: t - 1 * HOUR,
      status: "new",
    },
    {
      id: "m3",
      fromName: "Get Rank Fast",
      fromEmail: "offers@getrankfast.example",
      subject: "Guaranteed #1 Google ranking - 90% OFF today only!!!",
      body: "Dear website owner,\n\nWe guarantee #1 ranking on Google in 7 days with 5000 high quality backlinks. Click here to claim 90% off. Limited offer!!!",
      receivedAt: t - 5 * HOUR,
      status: "new",
    },
    {
      id: "m4",
      fromName: "Omar Haddad",
      fromEmail: "omar@pixelforge.example",
      subject: "Partnership idea: referral collaboration",
      body: "Hi Sara,\n\nI run PixelForge, a branding agency. We often get clients who need websites after we finish their brand identity. Would you be open to a referral partnership where we send web projects your way?\n\nHappy to jump on a call.\n\nBest,\nOmar Haddad, PixelForge",
      receivedAt: t - 26 * HOUR,
      status: "new",
    },
    {
      id: "m5",
      fromName: "Laura Becker",
      fromEmail: "laura@greenleafcafe.example",
      subject: "Question about our last invoice",
      body: "Hi,\n\nI think we were charged twice for the maintenance plan this month (two payments of $300). Could you check and refund the duplicate payment?\n\nThank you,\nLaura Becker\nGreenleaf Cafe",
      receivedAt: t - 30 * HOUR,
      status: "new",
    },
    {
      id: "m6",
      fromName: "Raj Patel",
      fromEmail: "raj@finlytics.example",
      subject: "AI chatbot for our SaaS support",
      body: "Hello,\n\nWe're a fintech SaaS with ~4,000 users. Our support team answers the same questions every day. We want an AI chatbot trained on our help center that can hand off to humans. Budget is flexible, roughly $10k for the first version.\n\nWhat would the process look like?\n\nRaj Patel\nHead of Product, Finlytics",
      receivedAt: t - 3 * HOUR,
      status: "new",
    },
  ];
}

export function sampleWorkspace(): Workspace {
  const t = now();
  const day = 24 * HOUR;
  const start = new Date();
  start.setUTCMinutes(0, 0, 0);
  const slots = [1, 1, 2, 2, 3, 4, 4].map((d, i) => {
    const s = new Date(start.getTime() + d * day);
    s.setUTCHours(i % 2 === 0 ? 10 : 15); // calendar runs in UTC
    return { id: `s${i + 1}`, start: s.getTime(), booked: i === 1 };
  });
  return {
    contacts: [
      {
        id: "c1",
        name: "Mia Chen",
        email: "mia@lumenhealth.example",
        company: "Lumen Health",
        stage: "customer",
        notes: ["Maintenance plan customer since 2025", "Site includes appointment booking form"],
        updatedAt: t - 40 * day,
      },
      {
        id: "c2",
        name: "Laura Becker",
        email: "laura@greenleafcafe.example",
        company: "Greenleaf Cafe",
        stage: "customer",
        notes: ["Maintenance plan $300/month"],
        updatedAt: t - 20 * day,
      },
      {
        id: "c3",
        name: "Tom Alvarez",
        email: "tom@harborlaw.example",
        company: "Harbor Law",
        stage: "qualified",
        budget: "$5,000",
        notes: ["Wants a website redesign in Q1"],
        updatedAt: t - 5 * day,
      },
    ],
    tasks: [],
    slots,
  };
}
