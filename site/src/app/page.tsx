import Link from "next/link";
import { Compass } from "lucide-react";
import SearchBox from "@/components/SearchBox";
import Credit from "@/components/Credit";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0B1F3A] text-[#F3EBDD]">
      <section className="mx-auto flex min-h-[80vh] max-w-3xl flex-col items-center justify-center px-6 text-center">
        <Compass className="mb-4 text-[#C9A24B]" size={48} />
        <h1 className="font-serif text-4xl tracking-wide sm:text-6xl">HERITAGE ATLAS</h1>
        <p className="mt-3 text-lg italic text-[#C9A24B]">Discover Your Roots. Explore Your History.</p>
        <p className="mt-6 max-w-xl text-[#F3EBDD]/80">
          Explore the history, culture and heritage of your country, state and district. Every fact is sourced,
          and anything we cannot verify is clearly marked as unavailable.
        </p>
        <div className="mt-6 w-full max-w-md"><SearchBox /></div>
        <Link href="/explore" className="mt-8 rounded-lg bg-[#C9A24B] px-6 py-3 font-medium text-[#0B1F3A] transition hover:bg-[#d8b565]">
          Start exploring
        </Link>
      </section>
      <footer className="px-6 pb-8 text-center text-sm text-[#F3EBDD]/60">
        Heritage Atlas. Built step by step.
        <Credit className="!py-1" />
      </footer>
    </main>
  );
}
