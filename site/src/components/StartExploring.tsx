"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Globe2, ListTree, X } from "lucide-react";

// The "Start exploring" button: asks whether to explore on the world map or by name.
export default function StartExploring({ label }: { label: string }) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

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

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="mt-8 rounded-lg bg-[#C9A24B] px-6 py-3 font-medium text-[#0B1F3A] transition hover:bg-[#d8b565]"
      >
        {label}
      </button>

      {mounted && open &&
        createPortal(
          <div
            className="fixed inset-0 z-[2147482500] flex items-center justify-center bg-[#0B1F3A]/75 p-4"
            style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="explore-title"
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-2xl border-2 border-[#C9A24B] bg-[#F3EBDD] p-5 text-[#0B1F3A] shadow-2xl"
            >
              <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="absolute right-3 top-3 rounded-full p-1 text-[#0B1F3A]/70 hover:bg-black/5"
              >
                <X size={20} />
              </button>
              <h2 id="explore-title" className="pr-6 font-serif text-xl">How would you like to explore?</h2>
              <p className="mt-1 text-sm">Choose a way to begin your journey through history.</p>

              <div className="mt-4 space-y-3">
                <Link
                  href="/explore/map"
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 rounded-xl bg-[#0B1F3A] p-4 text-[#F3EBDD]"
                >
                  <Globe2 className="mt-0.5 shrink-0 text-[#C9A24B]" size={28} />
                  <span>
                    <span className="block font-semibold">Explore on the World Map</span>
                    <span className="block text-sm opacity-80">Spin a 3D globe, zoom in and tap a country or a state.</span>
                  </span>
                </Link>
                <Link
                  href="/explore"
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 rounded-xl border-2 border-[#0B1F3A]/40 bg-white p-4"
                >
                  <ListTree className="mt-0.5 shrink-0 text-[#8a6d1f]" size={28} />
                  <span>
                    <span className="block font-semibold">Explore by Name</span>
                    <span className="block text-sm opacity-80">Browse countries, states and districts from a list.</span>
                  </span>
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
