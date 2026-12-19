"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";

// Shows "Please wait" while the next page is loading, after the person taps a link.
export default function NavigationLoader() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // The new page has arrived, so hide the message.
  useEffect(() => {
    setLoading(false);
    if (timer.current) clearTimeout(timer.current);
  }, [pathname]);

  useEffect(() => {
    const show = () => {
      setLoading(true);
      if (timer.current) clearTimeout(timer.current);
      // Safety net: never leave the screen blocked if something goes wrong.
      timer.current = setTimeout(() => setLoading(false), 15000);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return; // same page, #section or ?query only
      show();
    };

    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement | null;
      if (!form || String(form.method).toLowerCase() !== "get") return;
      const action = form.getAttribute("action") ?? "";
      if (!action.startsWith("/")) return;
      if (new URL(action, window.location.href).pathname === window.location.pathname) return;
      show();
    };

    const onPageShow = () => setLoading(false);

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("pageshow", onPageShow);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  if (!mounted || !loading) return null;

  // Drawn on the <html> element so it stays centred even when dark mode is on.
  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed inset-0 z-[2147483000] flex items-center justify-center bg-[#0B1F3A]/80 p-4"
      style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
    >
      <div className="w-full max-w-xs rounded-xl bg-[#F3EBDD] p-6 text-center text-[#0B1F3A] shadow-2xl">
        <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-[#C9A24B] border-t-transparent" />
        <p className="text-base font-semibold">Please wait!</p>
        <p className="mt-1 text-sm">We are redirecting you to the next page.</p>
      </div>
    </div>,
    document.documentElement
  );
}
