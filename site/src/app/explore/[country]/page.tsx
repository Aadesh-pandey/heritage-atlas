import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteUrl } from "@/lib/seo";
import Shell from "@/components/Shell";
import SearchList from "@/components/SearchList";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { makeT } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ country: string }> }): Promise<Metadata> {
  const { country } = await params;
  const supabase = await createClient();
  const { data: c } = await supabase.from("countries").select("id,name").eq("iso2", country.toUpperCase()).maybeSingle();
  if (!c) return { title: "Heritage Atlas" };
  const { data: st } = await supabase.from("states").select("id").eq("country_id", c.id);
  const ids = (st ?? []).map((x) => x.id);
  let count = 0;
  if (ids.length) {
    const r = await supabase.from("districts").select("id", { count: "exact", head: true }).in("state_id", ids).not("overview", "is", null);
    count = r.count ?? 0;
  }
  const title = `${c.name} | States, History and Heritage | Heritage Atlas`;
  const description = `Explore the history, culture and heritage of ${c.name}, state by state and district by district.`;
  return {
    title,
    description,
    alternates: { canonical: `${siteUrl()}/explore/${country}` },
    robots: { index: count > 0, follow: true },
    openGraph: { title, description, siteName: "Heritage Atlas", type: "website" },
  };
}

export default async function CountryPage({ params }: { params: Promise<{ country: string }> }) {
  const { country } = await params;
  const tr = makeT(await getLang());
  const supabase = await createClient();
  const { data: c } = await supabase.from("countries").select("id,name").eq("iso2", country.toUpperCase()).maybeSingle();
  if (!c) notFound();
  const { data: states } = await supabase.from("states").select("name,slug").eq("country_id", c.id).order("name");
  const items = (states ?? []).map((s) => ({ href: `/explore/${country}/${s.slug}`, label: s.name }));
  return (
    <Shell crumbs={[{ label: tr("Home"), href: "/" }, { label: c.name }]}>
      <h1 className="mb-4 font-serif text-2xl">{tr("Select your state or province")}</h1>
      {items.length ? (
        <>
          <SearchList items={items} placeholder={tr("Search states")} />
          <p className="mt-4 text-xs opacity-70">
            Names come from the Government of India portal (igod.gov.in) and may lag recent changes.
          </p>
        </>
      ) : (
        <p>Information currently unavailable for {c.name} yet.</p>
      )}
    </Shell>
  );
}
