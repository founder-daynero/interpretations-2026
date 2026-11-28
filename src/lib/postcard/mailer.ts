import "server-only";
import { createHash } from "node:crypto";

export interface Mail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** True when the email service keys are set (RESEND_API_KEY and POSTCARD_FROM). */
export const MAIL_CONFIGURED = () => Boolean(process.env.RESEND_API_KEY && process.env.POSTCARD_FROM);

/**
 * Sends up to 100 emails in one request through Resend's batch API. The idempotency key makes a
 * retried request (after a timeout, say) a no-op instead of a second email.
 */
export async function sendBatch(mails: Mail[]): Promise<{ ok: true } | { ok: false; error: string }> {
  if (mails.length === 0) return { ok: true };
  const key = createHash("sha256")
    .update(mails.map((m) => m.to + m.html.length).join("|"))
    .digest("hex")
    .slice(0, 48);
  const res = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": key,
    },
    body: JSON.stringify(
      mails.map((m) => ({
        from: process.env.POSTCARD_FROM,
        to: [m.to],
        subject: m.subject,
        html: m.html,
        text: m.text,
      })),
    ),
  });
  if (res.ok) return { ok: true };
  const body = await res.text().catch(() => "");
  return { ok: false, error: `${res.status} ${body.slice(0, 300)}` };
}
