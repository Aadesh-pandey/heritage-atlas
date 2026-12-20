import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteUrl } from "@/lib/seo";
import Shell from "@/components/Shell";
import SearchList from "@/components/SearchList";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { makeT } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ country: string; state: string }> }): Promise<Metadata> {
  const { country, state } = await params;
  const supabase = await createClient();
  const { data: c } = await supabase.from("countries").select("id,name").eq("iso2", country.toUpperCase()).maybeSingle();
  if (!c) return { title: "Heritage Atlas" };
  const { data: s } = await supabase.from("states").select("id,name").eq("country_id", c.id).eq("slug", state).maybeSingle();
  if (!s) return { title: "Heritage Atlas" };
  const { count } = await supabase.from("districts").select("id", { count: "exact", head: true }).eq("state_id", s.id).not("overview", "is", null);
  const title = `${s.name}, ${c.name} | Districts, History and Heritage | Heritage Atlas`;
  const description = `Explore the districts of ${s.name}, ${c.name}: history, culture, monuments and tourism.`;
  return {
    title,
    description,
    alternates: { canonical: `${siteUrl()}/explore/${country}/${state}` },
    robots: { index: (count ?? 0) > 0, follow: true },
    openGraph: { title, description, siteName: "Heritage Atlas", type: "website" },
  };
}

export default async function StatePage({ params }: { params: Promise<{ country: string; state: string }> }) {
  const { country, state } = await params;
  const tr = makeT(await getLang());
  const supabase = await createClient();
  const { data: c } = await supabase.from("countries").select("id,name").eq("iso2", country.toUpperCase()).maybeSingle();
  if (!c) notFound();
  const { data: s } = await supabase.from("states").select("id,name").eq("country_id", c.id).eq("slug", state).maybeSingle();
  if (!s) notFound();
  const { data: districts } = await supabase.from("districts").select("name,slug").eq("state_id", s.id).order("name");
  const items = (districts ?? []).map((d) => ({ href: `/explore/${country}/${state}/${d.slug}`, label: d.name }));
  return (
    <Shell
      crumbs={[
        { label: tr("Home"), href: "/" },
        { label: c.name, href: `/explore/${country}` },
        { label: s.name },
      ]}
    >
      <h1 className="mb-1 font-serif text-2xl">{tr("Select your district")}</h1>
      <p className="mb-4 text-sm opacity-70">{s.name}: {items.length} {tr("districts")}</p>
      {items.length ? <SearchList items={items} placeholder={tr("Search districts")} /> : <p>{tr("Information currently unavailable.")}</p>}
    </Shell>
  );
}
