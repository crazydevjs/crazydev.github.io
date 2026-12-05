import { profile } from "@/content/profile";
import { readContact, validateContact } from "@/lib/contact";

/**
 * Sends contact-form messages through Resend's REST API.
 * Needs RESEND_API_KEY. Without it the route answers 503 and the form falls
 * back to opening the visitor's email app, so the site works either way.
 */
export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "invalid_body", message: "Send the form as JSON." }, { status: 400 });
  }

  // Honeypot: real visitors never see or fill this field.
  if (raw && typeof raw === "object" && (raw as Record<string, unknown>).company) {
    return Response.json({ ok: true });
  }

  const input = readContact(raw);
  const errors = validateContact(input);
  if (Object.keys(errors).length > 0) {
    return Response.json({ error: "invalid_fields", errors }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "not_configured" }, { status: 503 });
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>",
      to: [process.env.CONTACT_TO_EMAIL || profile.email],
      reply_to: input.email,
      subject: `Portfolio enquiry from ${input.name}`,
      text: `${input.message}\n\n${input.name} <${input.email}>`,
    }),
  });

  if (!res.ok) {
    console.error("Resend rejected the message", res.status, await res.text().catch(() => ""));
    return Response.json({ error: "send_failed" }, { status: 502 });
  }

  return Response.json({ ok: true });
}
