"use client";

import { Phone, MessageCircle, Copy, Check } from "lucide-react";
import { useState } from "react";

interface Props {
  phone: string;
  /** Optional context for the WhatsApp prefilled message, e.g. customer name. */
  customerName?: string;
  /** Optional context phrase, e.g. "Hi, about your laptop inquiry…" */
  whatsappContext?: string;
}

/**
 * Normalize a phone number into the digits-only form WhatsApp expects.
 * Stored form is typically '+919876543210' (E.164) or similar — strip
 * everything that isn't a digit.
 */
function digitsOnly(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function PhoneLinks({ phone, customerName, whatsappContext }: Props) {
  const [copied, setCopied] = useState(false);

  const digits = digitsOnly(phone);
  const greeting = whatsappContext ?? `Hi${customerName ? ` ${customerName}` : ""},`;

  const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(greeting)}`;
  const telUrl = `tel:${phone}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(phone);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Copy is a nice-to-have; silently ignore failures.
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={telUrl}
        className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
      >
        <Phone className="h-3.5 w-3.5" />
        Call
      </a>

      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded-md bg-green-50 px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-100"
      >
        <MessageCircle className="h-3.5 w-3.5" />
        WhatsApp
      </a>

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200"
        aria-label={`Copy ${phone}`}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" />
            Copied
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            {phone}
          </>
        )}
      </button>
    </div>
  );
}
