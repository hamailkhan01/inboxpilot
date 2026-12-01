import type { Metadata } from "next";
import "./globals.css";
import { SITE } from "@/lib/site";

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : SITE.url;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "InboxPilot | AI agent that triages your inbox and drafts replies",
  description:
    "An AI agent that classifies incoming emails, updates your CRM, checks your calendar, creates follow-up tasks and drafts replies for your approval.",
  openGraph: {
    title: "InboxPilot: AI Email Agent with CRM & Workflow Automation",
    description: "Watch an AI agent triage emails, update a CRM, book calls and draft replies. You approve before anything is sent.",
    url: siteUrl,
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
