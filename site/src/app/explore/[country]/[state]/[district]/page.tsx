import Link from "next/link";
import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import MapLoader from "@/components/MapLoader";
import type { Point } from "@/components/MapView";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { submitCorrection } from "@/app/explore/actions";
import { siteUrl, trim } from "@/lib/seo";
import FavouriteButton from "@/components/FavouriteButton";
import BookmarkButton from "@/components/BookmarkButton";
import TrackView from "@/components/TrackView";
import TrustPopup from "@/components/TrustPopup";
import ShareButton from "@/components/ShareButton";
import PrintButton from "@/components/PrintButton";
import { getLang } from "@/lib/lang";
import { makeT } from "@/lib/i18n";

const UNAVAILABLE = "Information currently unavailable";
const BADGE: Record<string, string> = {
  verified_fact: "Verified fact",
  interpretation: "Interpretation",
  legend: "Local tradition or legend",
};
const ERAS: [string, string][] = [
  ["ancient", "Ancient History"],
  ["medieval", "Medieval History"],
  ["modern", "Modern History"],
];

type Src = { entity_id: number; title: string; publisher: string | null; url: string | null };
type Img = { id: number; url: string; caption: string | null; credit: string | null; license: string | null };
const ERA_LABEL: Record<string, string> = { ancient: "Ancient", medieval: "Medieval", modern: "Modern" };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = { id: number; class?: string } & Record<string, any>;

function Badge({ c, tr }: { c?: string; tr: (s: string) => string }) {
  if (!c) return null;
  return (
    <span className="ml-2 whitespace-nowrap rounded-full border border-[#C9A24B] px-2 py-0.5 align-middle text-[10px] uppercase tracking-wide text-[#8a6d1f]">
      {tr(BADGE[c] ?? c)}
    </span>
  );
}

function Sources({ list, tr }: { list: Src[]; tr: (s: string) => string }) {
  if (!list.length) return <p className="mt-1 text-xs italic opacity-60">{tr("No source listed")}</p>;
  return (
    <ul className="mt-2 space-y-0.5 text-xs opacity-80">
      {list.map((s, i) => (
        <li key={i}>
          {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{s.title}</a> : s.title}
          {s.publisher ? `, ${s.publisher}` : ""}
        </li>
      ))}
    </ul>
  );
}

function Section({ title, empty, emptyText, children }: { title: string; empty: boolean; emptyText?: string; children?: React.ReactNode }) {
  return (
    <section className="rounded-lg bg-white p-4">
      <h2 className="mb-2 font-serif text-lg">{title}</h2>
      {empty ? <p className="text-sm italic opacity-60">{emptyText ?? UNAVAILABLE}</p> : <div className="space-y-4">{children}</div>}
    </section>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ country: string; state: string; district: string }> }): Promise<Metadata> {
  const { country, state, district } = await params;
  const supabase = await createClient();
  const { data: c } = await supabase.from("countries").select("id,name").eq("iso2", country.toUpperCase()).maybeSingle();
  if (!c) return { title: "Heritage Atlas" };
  const { data: s } = await supabase.from("states").select("id,name").eq("country_id", c.id).eq("slug", state).maybeSingle();
  if (!s) return { title: "Heritage Atlas" };
  const { data: d } = await supabase.from("districts").select("name,overview").eq("state_id", s.id).eq("slug", district).maybeSingle();
  if (!d) return { title: "Heritage Atlas" };
  const title = `${d.name}, ${s.name} | History, Culture and Heritage | Heritage Atlas`;
  const description = trim(d.overview ?? `Explore the history, culture, monuments and heritage of ${d.name}, ${s.name}, ${c.name}.`);
  const url = `${siteUrl()}/explore/${country}/${state}/${district}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: Boolean(d.overview), follow: true }, // pages with no information yet are kept out of search results
    openGraph: { title, description, url, siteName: "Heritage Atlas", type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function DistrictPage({
  params,
  searchParams,
}: {
  params: Promise<{ country: string; state: string; district: string }>;
  searchParams: Promise<{ correction?: string }>;
}) {
  const { country, state, district } = await params;
  const { correction } = await searchParams;
  const tr = makeT(await getLang());
  const supabase = await createClient();
  const { data: c } = await supabase.from("countries").select("id,name").eq("iso2", country.toUpperCase()).maybeSingle();
  if (!c) notFound();
  const { data: s } = await supabase.from("states").select("id,name").eq("country_id", c.id).eq("slug", state).maybeSingle();
  if (!s) notFound();
  const { data: d } = await supabase
    .from("districts")
    .select("id,name,overview,area_km2,population,census_year,headquarters,lat,lng")
    .eq("state_id", s.id).eq("slug", district).maybeSingle();
  if (!d) notFound();

  const { data: nearbyRows } = await supabase
    .from("districts").select("name,slug").eq("state_id", s.id).neq("id", d.id).order("name").limit(12);
  const nearby = (nearbyRows ?? []) as { name: string; slug: string }[];

  const [ev, mo, cu, to, pe] = await Promise.all([
    supabase.from("historical_events").select("*").eq("district_id", d.id).order("year_start", { ascending: true, nullsFirst: false }),
    supabase.from("monuments").select("*").eq("district_id", d.id).order("name"),
    supabase.from("cultural_info").select("*").eq("district_id", d.id).order("topic"),
    supabase.from("tourism_places").select("*").eq("district_id", d.id).order("name"),
    supabase.from("personalities").select("*").eq("district_id", d.id).order("name"),
  ]);
  const events = (ev.data ?? []) as Row[];
  const monuments = (mo.data ?? []) as Row[];
  const culture = (cu.data ?? []) as Row[];
  const tourism = (to.data ?? []) as Row[];
  const people = (pe.data ?? []) as Row[];
  const OTHER = ["industry", "education", "fact"];
  const cult = culture.filter((x) => !OTHER.includes(x.topic));
  const econ = culture.filter((x) => x.topic === "industry" || x.topic === "education");
  const facts2 = culture.filter((x) => x.topic === "fact");

  async function sourcesFor(type: string, ids: number[]): Promise<Src[]> {
    if (!ids.length) return [];
    const { data } = await supabase
      .from("source_references").select("entity_id,title,publisher,url")
      .eq("entity_type", type).in("entity_id", ids);
    return (data ?? []) as Src[];
  }
  const [sd, se, sm, sc, st, sp] = await Promise.all([
    sourcesFor("district", [d.id]),
    sourcesFor("event", events.map((r) => r.id)),
    sourcesFor("monument", monuments.map((r) => r.id)),
    sourcesFor("culture", culture.map((r) => r.id)),
    sourcesFor("tourism", tourism.map((r) => r.id)),
    sourcesFor("person", people.map((r) => r.id)),
  ]);
  const of = (list: Src[], id: number) => list.filter((x) => x.entity_id === id);

  async function imagesFor(type: string, ids: number[]): Promise<Img[]> {
    if (!ids.length) return [];
    const { data } = await supabase.from("images").select("id,url,caption,credit,license").eq("entity_type", type).in("entity_id", ids);
    return (data ?? []) as Img[];
  }
  const [imD, imM, imT] = await Promise.all([
    imagesFor("district", [d.id]),
    imagesFor("monument", monuments.map((r) => r.id)),
    imagesFor("tourism", tourism.map((r) => r.id)),
  ]);
  const gallery = [...imD, ...imM, ...imT];

  const { data: { user } } = await supabase.auth.getUser();
  let isFav = false;
  const bookmarked = new Set<number>();
  if (user) {
    const fav = await supabase.from("favourites").select("district_id").eq("user_id", user.id).eq("district_id", d.id).maybeSingle();
    isFav = !!fav.data;
    if (events.length) {
      const bm = await supabase.from("bookmarks").select("event_id").eq("user_id", user.id).in("event_id", events.map((e) => e.id));
      ((bm.data ?? []) as { event_id: number }[]).forEach((x) => bookmarked.add(x.event_id));
    }
  }

  const points: Point[] = [];
  if (d.lat != null && d.lng != null) points.push({ lat: Number(d.lat), lng: Number(d.lng), label: `${d.name} (district marker)`, kind: "district" });
  for (const m of monuments) {
    if (m.lat != null && m.lng != null) points.push({ lat: Number(m.lat), lng: Number(m.lng), label: m.name, kind: "place" });
  }

  const facts: [string, string][] = [
    ["Administrative headquarters", d.headquarters ?? UNAVAILABLE],
    ["Area", d.area_km2 ? `${Number(d.area_km2).toLocaleString("en-IN")} km²` : UNAVAILABLE],
    ["Population", d.population ? `${Number(d.population).toLocaleString("en-IN")}${d.census_year ? ` (Census ${d.census_year})` : ""}` : UNAVAILABLE],
  ];

  return (
    <Shell
      crumbs={[
        { label: tr("Home"), href: "/" },
        { label: c.name, href: `/explore/${country}` },
        { label: s.name, href: `/explore/${country}/${state}` },
        { label: d.name },
      ]}
    >
      <TrustPopup />
      {user && <TrackView districtId={d.id} />}
      <h1 className="font-serif text-3xl">{d.name}</h1>
      <p className="mb-3 text-sm opacity-70">{s.name}, {c.name}</p>
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <FavouriteButton districtId={d.id} initial={isFav} saveLabel={tr("Save")} savedLabel={tr("Saved")} />
        <ShareButton title={`${d.name} | Heritage Atlas`} label={tr("Share")} copiedLabel={tr("Link copied")} />
        <PrintButton label={tr("Download PDF")} />
      </div>

      <div className="space-y-3">
        <Section title={tr("Introduction")} emptyText={tr(UNAVAILABLE)} empty={false}>
          <p className="text-sm">{d.overview ?? tr(UNAVAILABLE)}</p>
          <dl>
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-[#C9A24B]/20 py-2 last:border-0">
                <dt className="text-sm opacity-70">{tr(k)}</dt>
                <dd className="text-right text-sm">{v === UNAVAILABLE ? tr(UNAVAILABLE) : v}</dd>
              </div>
            ))}
          </dl>
          <Sources tr={tr} list={sd} />
        </Section>

        <Section title={tr("Location Map")} emptyText={tr(UNAVAILABLE)} empty={!points.length}>
          <MapLoader points={points} />
          <p className="text-xs opacity-70">
            Dark marker: the district&rsquo;s main city, not its boundary. Gold markers: places with known coordinates.
            Coordinates are from Wikipedia (secondary); map data &copy; OpenStreetMap contributors.
          </p>
        </Section>

        <Section title={tr("Timeline")} emptyText={tr(UNAVAILABLE)} empty={!events.length}>
          <ol className="ml-2 space-y-4 border-l-2 border-[#C9A24B]/50 pl-4">
            {events.map((e) => (
              <li key={e.id} className="relative">
                <span className="absolute -left-[1.4rem] top-1.5 h-2.5 w-2.5 rounded-full bg-[#C9A24B]" />
                <p className="text-xs font-semibold text-[#8a6d1f]">
                  {e.period_label ?? e.year_start ?? "Date unavailable"} · {ERA_LABEL[e.era] ?? e.era}
                </p>
                <p className="font-medium">{e.title}<Badge tr={tr} c={e.class} /></p>
              </li>
            ))}
          </ol>
        </Section>

        {ERAS.map(([era, title]) => {
          const list = events.filter((e) => e.era === era);
          return (
            <Section key={era} title={tr(title)} emptyText={tr(UNAVAILABLE)} empty={!list.length}>
              {list.map((e) => (
                <article key={e.id}>
                  <p className="text-xs font-semibold text-[#8a6d1f]">{e.period_label ?? e.year_start ?? ""}</p>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-medium">{e.title}<Badge tr={tr} c={e.class} /></h3>
                    <BookmarkButton eventId={e.id} initial={bookmarked.has(e.id)} />
                  </div>
                  <p className="text-sm">{e.description}</p>
                  <Sources tr={tr} list={of(se, e.id)} />
                </article>
              ))}
            </Section>
          );
        })}

        <Section title={tr("Culture and Traditions")} emptyText={tr(UNAVAILABLE)} empty={!cult.length}>
          {cult.map((x) => (
            <article key={x.id}>
              <h3 className="font-medium">{x.title}<Badge tr={tr} c={x.class} /></h3>
              <p className="text-sm">{x.description}</p>
              <Sources tr={tr} list={of(sc, x.id)} />
            </article>
          ))}
        </Section>

        <Section title={tr("Famous Personalities")} emptyText={tr(UNAVAILABLE)} empty={!people.length}>
          {people.map((p) => (
            <article key={p.id}>
              <h3 className="font-medium">{p.name}<Badge tr={tr} c={p.class} /></h3>
              <p className="text-xs opacity-70">
                {p.category}{p.birth_year ? ` (${p.birth_year}${p.death_year ? `-${p.death_year}` : ""})` : ""}
              </p>
              <p className="text-sm">{p.summary}</p>
              <Sources tr={tr} list={of(sp, p.id)} />
            </article>
          ))}
        </Section>

        <Section title={tr("Historical Places")} emptyText={tr(UNAVAILABLE)} empty={!monuments.length}>
          {monuments.map((m) => (
            <article key={m.id}>
              <h3 className="font-medium">{m.name}<Badge tr={tr} c={m.class} /></h3>
              {m.built_period && <p className="text-xs opacity-70">{m.built_period}</p>}
              <p className="text-sm">{m.description}</p>
              <Sources tr={tr} list={of(sm, m.id)} />
            </article>
          ))}
        </Section>

        <Section title={tr("Tourism Guide")} emptyText={tr(UNAVAILABLE)} empty={!tourism.length}>
          {tourism.map((t) => (
            <article key={t.id}>
              <h3 className="font-medium">{t.name}</h3>
              <p className="text-sm">{t.description}</p>
              {t.travel_info && <p className="mt-1 text-sm"><span className="opacity-70">{tr("Getting there:")} </span>{t.travel_info}</p>}
              <Sources tr={tr} list={of(st, t.id)} />
            </article>
          ))}
        </Section>

        <Section title={tr("Photo Gallery")} emptyText={tr(UNAVAILABLE)} empty={!gallery.length}>
          <div className="grid grid-cols-2 gap-3">
            {gallery.map((g) => (
              <figure key={g.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.url} alt={g.caption ?? ""} loading="lazy" className="h-32 w-full rounded object-cover" />
                <figcaption className="mt-1 text-xs opacity-80">
                  {g.caption}{g.credit ? ` · Credit: ${g.credit}` : ""}{g.license ? ` (${g.license})` : ""}
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>

        <Section title={tr("Economy and Development")} emptyText={tr(UNAVAILABLE)} empty={!econ.length}>
          {econ.map((x) => (
            <article key={x.id}>
              <h3 className="font-medium">{x.title}<Badge tr={tr} c={x.class} /></h3>
              <p className="text-sm">{x.description}</p>
              <Sources tr={tr} list={of(sc, x.id)} />
            </article>
          ))}
        </Section>

        <Section title={tr("Interesting Facts")} emptyText={tr(UNAVAILABLE)} empty={!facts2.length}>
          {facts2.map((x) => (
            <article key={x.id}>
              <h3 className="font-medium">{x.title}<Badge tr={tr} c={x.class} /></h3>
              <p className="text-sm">{x.description}</p>
              <Sources tr={tr} list={of(sc, x.id)} />
            </article>
          ))}
        </Section>

        <Section title={tr("Nearby districts")} emptyText={tr(UNAVAILABLE)} empty={!nearby.length}>
          <ul className="flex flex-wrap gap-2">
            {nearby.map((n) => (
              <li key={n.slug}>
                <Link href={`/explore/${country}/${state}/${n.slug}`} className="inline-block rounded-full border border-[#C9A24B] px-3 py-1 text-sm">{n.name}</Link>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <p className="mt-6 text-xs opacity-70">
        Verified fact: stated by an official government or UNESCO source. Interpretation: a scholarly or official
        characterisation, or an attribution that depends on one source. Local traditions and legends are always labelled.
        Census figures are for 2011; boundaries may have changed since.
      </p>
      <section id="correction" className="no-print mt-6 rounded-lg bg-white p-4">
        <h2 className="mb-2 font-serif text-lg">{tr("Report a correction")}</h2>
        {correction === "sent" && <p className="mb-2 text-sm text-green-800">Thank you. Our team will review it.</p>}
        {correction === "short" && <p className="mb-2 text-sm text-red-700">Please write at least 10 characters.</p>}
        {correction === "error" && <p className="mb-2 text-sm text-red-700">Could not send. Please try again.</p>}
        {!user ? (
          <p className="text-sm">
            <Link href={`/login?next=${encodeURIComponent(`/explore/${country}/${state}/${district}`)}`} className="underline">Log in</Link> to send a correction, or email{" "}
            <a href="mailto:heritageatlas800@gmail.com" className="underline">heritageatlas800@gmail.com</a>.
          </p>
        ) : (
        <form action={submitCorrection.bind(null, "district", d.id, `/explore/${country}/${state}/${district}`)} className="space-y-2">
          <textarea name="message" rows={3} required minLength={10} maxLength={2000}
            placeholder="What is wrong or missing? A source link helps."
            className="w-full rounded-lg border border-[#C9A24B]/40 px-3 py-2 text-sm" />
          <button className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm text-[#F3EBDD]">{tr("Send")}</button>
        </form>
        )}
      </section>
      <Link href="/explore" className="no-print mt-4 inline-block text-sm underline">{tr("Change location")}</Link>
    </Shell>
  );
}
