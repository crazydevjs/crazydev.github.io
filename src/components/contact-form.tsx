"use client";

import { useState, type FormEvent } from "react";
import { CircleCheck, LoaderCircle, Send } from "lucide-react";
import { limits, mailtoHref, readContact, validateContact, type ContactErrors } from "@/lib/contact";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent"; email: string }
  | { kind: "mailto" };

const field =
  "mt-2 block w-full rounded-xl bg-ink/70 px-4 py-3 text-[0.9375rem] text-fg shadow-[inset_0_0_0_1px_rgb(176_196_255/0.13),inset_0_2px_8px_rgb(0_0_0/0.3)] placeholder:text-dim transition-shadow focus:outline-none focus:shadow-[inset_0_0_0_1px_rgb(110_168_255/0.75),0_0_0_4px_rgb(110_168_255/0.16)] aria-[invalid=true]:shadow-[inset_0_0_0_1px_rgb(255_148_168/0.85)]";

export function ContactForm({ email: to }: { email: string }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [errors, setErrors] = useState<ContactErrors>({});

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const input = readContact(data);
    const found = validateContact(input);
    setErrors(found);
    const firstInvalid = (["name", "email", "message"] as const).find((k) => found[k]);
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setStatus({ kind: "sending" });
    const fallback = () => {
      window.location.href = mailtoHref(to, input);
      setStatus({ kind: "mailto" });
    };

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, company: data.company ?? "" }),
      });
      if (res.ok) {
        form.reset();
        setStatus({ kind: "sent", email: input.email });
        return;
      }
      if (res.status === 400) {
        const body = (await res.json().catch(() => ({}))) as { errors?: ContactErrors };
        setErrors(body.errors ?? {});
        setStatus({ kind: "idle" });
        return;
      }
      fallback();
    } catch {
      fallback();
    }
  };

  const sending = status.kind === "sending";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5" aria-describedby="form-status">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="cf-name" className="text-sm font-medium text-fg">
            Your name
          </label>
          <input
            id="cf-name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={limits.name}
            required
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "cf-name-error" : undefined}
            className={field}
          />
          {errors.name && (
            <p id="cf-name-error" className="mt-2 text-sm text-rose">
              {errors.name}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="cf-email" className="text-sm font-medium text-fg">
            Email address
          </label>
          <input
            id="cf-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={limits.email}
            required
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "cf-email-error" : undefined}
            className={field}
          />
          {errors.email && (
            <p id="cf-email-error" className="mt-2 text-sm text-rose">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="cf-message" className="text-sm font-medium text-fg">
          Message
        </label>
        <textarea
          id="cf-message"
          name="message"
          rows={6}
          maxLength={limits.message}
          required
          placeholder="The role or project, timeline, and how to reach you"
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? "cf-message-error" : undefined}
          className={`${field} resize-y`}
        />
        {errors.message && (
          <p id="cf-message-error" className="mt-2 text-sm text-rose">
            {errors.message}
          </p>
        )}
      </div>

      {/* Honeypot for bots; hidden from people and assistive tech. */}
      <div className="hidden" aria-hidden="true">
        <label>
          Company
          <input name="company" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-1">
        <button type="submit" disabled={sending} className="btn btn-primary disabled:cursor-progress disabled:opacity-80">
          {sending ? (
            <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
          ) : (
            <Send size={17} strokeWidth={2.2} aria-hidden="true" />
          )}
          {sending ? "Sending…" : "Send message"}
        </button>

        <p id="form-status" role="status" aria-live="polite" className="text-sm text-soft">
          {status.kind === "sent" && (
            <span className="inline-flex items-center gap-2 text-fg">
              <CircleCheck size={17} className="text-mint" aria-hidden="true" />
              Message sent. Replies will go to {status.email}.
            </span>
          )}
          {status.kind === "mailto" && (
            <>
              Your email app should open with the message filled in. If it doesn’t, write to{" "}
              <a href={`mailto:${to}`} className="text-azure underline underline-offset-4">
                {to}
              </a>
              .
            </>
          )}
        </p>
      </div>
    </form>
  );
}
