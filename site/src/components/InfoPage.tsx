import Link from "next/link";
import { Compass } from "lucide-react";
import Credit from "@/components/Credit";

export default function InfoPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#F3EBDD] text-[#0B1F3A]">
      <header className="bg-[#0B1F3A] px-4 py-3 text-[#F3EBDD]">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-serif text-lg tracking-wide">
            <Compass size={20} className="text-[#C9A24B]" /> HERITAGE ATLAS
          </Link>
          <Link href="/explore" className="text-sm text-[#C9A24B] underline">Explore</Link>
        </div>
      </header>
      <article className="mx-auto max-w-3xl px-4 py-6">
        <h1 className="font-serif text-3xl">{title}</h1>
        {updated && <p className="mt-1 text-xs opacity-70">Last updated: {updated}</p>}
        <div className="mt-4 space-y-3 text-sm leading-relaxed">{children}</div>
      </article>
      <Credit />
    </main>
  );
}
