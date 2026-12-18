"use client";
import { useState } from "react";
import { Share2 } from "lucide-react";

export default function ShareButton({ title, label, copiedLabel }: { title: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the person cancelled sharing, or the clipboard is blocked */
    }
  }

  return (
    <button onClick={share} className="flex items-center gap-1.5 rounded-lg border border-[#C9A24B] px-3 py-1.5 text-sm">
      <Share2 size={16} />
      {copied ? copiedLabel : label}
    </button>
  );
}
