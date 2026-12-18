"use client";
import { useRouter } from "next/navigation";

export default function LangToggle({ lang }: { lang: "en" | "hi" }) {
  const router = useRouter();
  function toggle() {
    const next = lang === "hi" ? "en" : "hi";
    document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }
  return (
    <button onClick={toggle} className="rounded-lg border border-[#F3EBDD]/40 px-2.5 py-1.5 text-sm">
      {lang === "hi" ? "English" : "हिंदी"}
    </button>
  );
}
