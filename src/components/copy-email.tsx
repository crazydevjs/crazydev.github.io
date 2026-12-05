"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Mail } from "lucide-react";

export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={`mailto:${email}`}
        className="text-[clamp(1.1rem,2vw,1.375rem)] font-semibold tracking-tight break-all text-fg underline decoration-azure/45 decoration-2 underline-offset-[6px] transition-colors hover:decoration-azure"
      >
        <Mail size={20} className="mr-2 inline-block -translate-y-0.5 text-azure" aria-hidden="true" />
        {email}
      </a>
      <button
        type="button"
        onClick={copy}
        className="btn btn-glass btn-sm h-9 gap-1.5 px-3"
        aria-label={copied ? "Email address copied" : "Copy email address"}
      >
        {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
        {copied ? "Copied" : "Copy"}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Email address copied to clipboard" : ""}
      </span>
    </div>
  );
}
