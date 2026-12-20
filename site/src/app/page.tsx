import Link from "next/link";
import { Compass } from "lucide-react";
import SearchBox from "@/components/SearchBox";
import Credit from "@/components/Credit";
import LangToggle from "@/components/LangToggle";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { makeT } from "@/lib/i18n";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type R = any;

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const lang = await getLang();
  const tr = makeT(lang);
  const supabase = await createClient();
  const [dist, ctry] = await Promise.all([
    supabase.from("districts").select("name,slug,states(name,slug,countries(iso2))").eq("published", true).order("name").limit(6),
    supabase.from("countries").select("iso2,name,flag_emoji").order("name"),
  ]);
  const districts = ((dist.data ?? []) as R[]).filter((x) => x.states?.countries);
  const countries = (ctry.data ?? []) as R[];

  return (
    <main className="keep-dark min-h-screen bg-[#0B1F3A] text-[#F3EBDD]">
      {deleted && <p className="bg-[#C9A24B] px-4 py-2 text-center text-sm text-[#0B1F3A]">Your account and data have been deleted.</p>}
      <div className="flex justify-end px-4 pt-3"><LangToggle lang={lang} /></div>
      <section className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-6 text-center">
        <Compass className="mb-4 text-[#C9A24B]" size={48} />
        <h1 className="font-serif text-4xl tracking-wide sm:text-6xl">HERITAGE ATLAS</h1>
        <p className="mt-3 text-lg italic text-[#C9A24B]">{tr("Discover Your Roots. Explore Your History.")}</p>
        <p className="mt-6 max-w-xl text-[#F3EBDD]/80">
          {tr("Explore the history, culture and heritage of your country, state and district. Every fact is sourced, and anything we cannot verify is clearly marked as unavailable.")}
        </p>
        <div className="mt-6 w-full max-w-md">
          <SearchBox placeholder={tr("Search districts, monuments, people, events")} />
        </div>
        <Link href="/explore" className="mt-8 rounded-lg bg-[#C9A24B] px-6 py-3 font-medium text-[#0B1F3A] transition hover:bg-[#d8b565]">
          {tr("Start exploring")}
        </Link>
      </section>

      {districts.length > 0 && (
        <section className="mx-auto max-w-3xl px-6 pb-8">
          <h2 className="mb-3 font-serif text-xl text-[#C9A24B]">{tr("Featured districts")}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {districts.map((d, i) => (
              <li key={i}>
                <Link
                  href={`/explore/${d.states.countries.iso2.toLowerCase()}/${d.states.slug}/${d.slug}`}
                  className="block rounded-lg border border-[#C9A24B]/40 p-3 hover:bg-white/5"
                >
                  <span className="block font-medium">{d.name}</span>
                  <span className="text-xs opacity-70">{d.states.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {countries.length > 0 && (
        <section className="mx-auto max-w-3xl px-6 pb-8">
          <h2 className="mb-3 font-serif text-xl text-[#C9A24B]">{tr("Explore by country")}</h2>
          <ul className="flex flex-wrap gap-2">
            {countries.map((c) => (
              <li key={c.iso2}>
                <Link href={`/explore/${String(c.iso2).toLowerCase()}`} className="inline-block rounded-full border border-[#C9A24B]/40 px-4 py-1.5 text-sm hover:bg-white/5">
                  {c.flag_emoji} {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="px-6 pb-8 text-center text-sm text-[#F3EBDD]/60">
        Heritage Atlas. Built step by step.
        <Credit className="!py-1" />
      </footer>
    </main>
  );
}
