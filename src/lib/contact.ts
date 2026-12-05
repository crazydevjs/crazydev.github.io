// Shared by the contact form (client) and /api/contact (server).

export type ContactInput = { name: string; email: string; message: string };
export type ContactErrors = Partial<Record<keyof ContactInput, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const limits = { name: 120, email: 200, message: 5000 };

export function readContact(raw: unknown): ContactInput {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  return {
    name: str(r.name, limits.name),
    email: str(r.email, limits.email),
    message: str(r.message, limits.message),
  };
}

export function validateContact({ name, email, message }: ContactInput): ContactErrors {
  const errors: ContactErrors = {};
  if (name.length < 2) errors.name = "Enter your name.";
  if (!EMAIL.test(email)) errors.email = "Enter an email address I can reply to, like name@example.com.";
  if (message.length < 10) errors.message = "Write a little more, at least 10 characters.";
  return errors;
}

export function mailtoHref(to: string, { name, email, message }: ContactInput) {
  const subject = `Portfolio enquiry from ${name || "a visitor"}`;
  const body = `${message}\n\n${name}${email ? ` <${email}>` : ""}`;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
