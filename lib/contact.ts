// Contact form messages, emailed to the shop through Resend (https://resend.com). Server-only.
//   RESEND_API_KEY      — API key
//   CONTACT_TO_EMAIL    — where messages go (default: site.email)
//   CONTACT_FROM_EMAIL  — sender on a domain verified in Resend, e.g. "Organoli website <website@organoli.com>"
// Nothing else keeps a copy, so the form only says "sent" when Resend accepted the email.
import { site } from "@/content/site";
import { recipients, sendEmail } from "./email";

export interface ContactMessage {
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Returns true when the email was accepted by Resend, false when email isn't configured or failed. */
export async function emailMessage(m: ContactMessage): Promise<boolean> {
  const to = recipients(process.env.CONTACT_TO_EMAIL ?? site.email);
  const rows: [string, string][] = [
    ["Name", m.name],
    ["Email", m.email || "—"],
    ["Phone / WhatsApp", m.phone || "—"],
    ["Topic", m.topic],
  ];
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${m.message}\n\n— From the contact form on the Organoli website`;
  const html = `<table style="font:14px/1.5 sans-serif;border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="padding:2px 16px 2px 0;color:#4E6870">${k}</td><td>${esc(v)}</td></tr>`)
    .join("")}</table><p style="font:15px/1.6 sans-serif;white-space:pre-wrap;margin:20px 0">${esc(m.message)}</p><p style="font:12px sans-serif;color:#4E6870">From the contact form on the Organoli website.${m.email ? " Reply to this email to answer the customer." : ""}</p>`;
  return sendEmail({ to, subject: `Website message: ${m.topic} — ${m.name}`, text, html, replyTo: m.email || undefined });
}
