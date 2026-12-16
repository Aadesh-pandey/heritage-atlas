import Link from "next/link";
import Shell from "@/components/Shell";
import { createClient } from "@/lib/supabase/server";

type Hit = { href: string; title: string; sub: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type R = any;

const dpath = (d: R) => `/explore/${d.states.countries.iso2.toLowerCase()}/${d.states.slug}/${d.slug}`;

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: raw } = await searchParams;
  const q = (raw ?? "").trim().slice(0, 60);
  const groups: { name: string; hits: Hit[] }[] = [];

  if (q.length >= 2) {
    const supabase = await createClient();
    const like = `%${q}%`;
    const DIST = "districts(name,slug,states(slug,countries(iso2)))";
    const [co, st, di, mo, tp, pe, ev] = await Promise.all([
      supabase.from("countries").select("name,iso2,flag_emoji").ilike("name", like).limit(8),
      supabase.from("states").select("name,slug,countries(iso2,name)").ilike("name", like).limit(8),
      supabase.from("districts").select("name,slug,states(name,slug,countries(iso2))").ilike("name", like).limit(10),
      supabase.from("monuments").select(`name,kind,${DIST}`).ilike("name", like).limit(8),
      supabase.from("tourism_places").select(`name,${DIST}`).ilike("name", like).limit(8),
      supabase.from("personalities").select(`name,category,${DIST}`).ilike("name", like).limit(8),
      supabase.from("historical_events").select(`title,period_label,${DIST}`).ilike("title", like).limit(8),
    ]);
    const add = (name: string, hits: Hit[]) => { if (hits.length) groups.push({ name, hits }); };
    add("Countries", ((co.data ?? []) as R[]).map((x) => ({ href: `/explore/${x.iso2.toLowerCase()}`, title: `${x.flag_emoji ?? ""} ${x.name}`.trim(), sub: "Country" })));
    add("States", ((st.data ?? []) as R[]).map((x) => ({ href: `/explore/${x.countries.iso2.toLowerCase()}/${x.slug}`, title: x.name, sub: x.countries.name })));
    add("Districts", ((di.data ?? []) as R[]).map((x) => ({ href: dpath(x), title: x.name, sub: x.states.name })));
    add("Historical places", ((mo.data ?? []) as R[]).map((x) => ({ href: dpath(x.districts), title: x.name, sub: `${x.kind ?? "Place"} in ${x.districts.name}` })));
    add("Tourist places", ((tp.data ?? []) as R[]).map((x) => ({ href: dpath(x.districts), title: x.name, sub: `In ${x.districts.name}` })));
    add("People", ((pe.data ?? []) as R[]).map((x) => ({ href: dpath(x.districts), title: x.name, sub: `${x.category ?? "Person"}, ${x.districts.name}` })));
    add("Events", ((ev.data ?? []) as R[]).map((x) => ({ href: dpath(x.districts), title: x.title, sub: `${x.period_label ?? ""} in ${x.districts.name}`.trim() })));
  }

  return (
    <Shell crumbs={[{ label: "Home", href: "/" }, { label: "Search" }]} query={q}>
      {q.length < 2 ? (
        <p>Type at least 2 letters to search.</p>
      ) : groups.length ? (
        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g.name}>
              <h2 className="mb-2 font-serif text-lg">{g.name}</h2>
              <ul className="space-y-2">
                {g.hits.map((h, i) => (
                  <li key={i}>
                    <Link href={h.href} className="block rounded-lg bg-white p-3 transition hover:bg-[#0B1F3A] hover:text-[#F3EBDD]">
                      {h.title}
                      <span className="block text-xs opacity-70">{h.sub}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <p>No results for &ldquo;{q}&rdquo;. Information currently unavailable.</p>
      )}
    </Shell>
  );
}
