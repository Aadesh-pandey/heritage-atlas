"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ShieldCheck, X } from "lucide-react";

// Opens every time a district page is opened.
export default function TrustPopup() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[2147482000] flex items-center justify-center bg-[#0B1F3A]/70 p-4"
      style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="trust-title"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border-2 border-[#C9A24B] bg-[#F3EBDD] p-5 text-[#0B1F3A] shadow-2xl"
      >
        <button
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-full p-1 text-[#0B1F3A]/70 hover:bg-black/5"
        >
          <X size={20} />
        </button>

        <ShieldCheck className="mb-2 text-[#C9A24B]" size={36} />
        <h2 id="trust-title" className="pr-6 font-serif text-xl">Trusted, source-checked information</h2>
        <p className="mt-2 text-sm">
          Heritage Atlas is a genuine heritage and history platform. Here is how we keep this page reliable:
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          <li>
            <strong>Trusted sources.</strong> Content is compiled from public sources such as official government
            websites, the Census of India, UNESCO, the Archaeological Survey of India and reputable publications.
          </li>
          <li>
            <strong>Sources shown.</strong> Each item lists its sources, and anything without a listed source is marked as
            such. Facts, interpretations and local legends are clearly labelled.
          </li>
          <li>
            <strong>No guessing.</strong> If something cannot be confirmed, we show &quot;Information currently
            unavailable&quot; instead of inventing it.
          </li>
        </ul>
        <p className="mt-3 text-xs opacity-80">
          Spotted a mistake? Please use &quot;Report a correction&quot; at the bottom of this page.
        </p>
        <button
          onClick={() => setOpen(false)}
          className="mt-4 w-full rounded-lg bg-[#0B1F3A] px-4 py-2.5 text-sm font-medium text-[#F3EBDD]"
        >
          I understand
        </button>
      </div>
    </div>,
    document.documentElement
  );
}
