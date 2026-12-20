import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/seo";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

// Supabase returns at most 1000 rows per request, so read in pages.
async function readAll(build: (from: number, to: number) => PromiseLike<{ data: Row[] | null }>): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await build(from, from + 999);
    if (!data || !data.length) break;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const supabase = await createClient();
  const countries = await readAll((a, b) => supabase.from("countries").select("id,iso2").order("id").range(a, b));
  const states = await readAll((a, b) => supabase.from("states").select("id,slug,country_id").order("id").range(a, b));
  // Only districts that have something to read are listed, so Google is not sent to empty pages.
  const districts = await readAll((a, b) =>
    supabase.from("districts").select("id,slug,state_id").eq("published", true).not("overview", "is", null).order("id").range(a, b)
  );

  const stateById = new Map(states.map((s) => [s.id, s]));
  const isoById = new Map(countries.map((c) => [c.id, String(c.iso2).trim().toLowerCase()]));
  const urls: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/explore`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/about`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/contact`, changeFrequency: "yearly", priority: 0.2 },
  ];
  const stateHasContent = new Set<number>();
  const countryHasContent = new Set<number>();
  for (const d of districts) {
    const s = stateById.get(d.state_id);
    if (!s) continue;
    const iso = isoById.get(s.country_id);
    if (!iso) continue;
    stateHasContent.add(s.id);
    countryHasContent.add(s.country_id);
    urls.push({ url: `${base}/explore/${iso}/${s.slug}/${d.slug}`, changeFrequency: "monthly", priority: 0.7 });
  }
  for (const id of stateHasContent) {
    const s = stateById.get(id)!;
    urls.push({ url: `${base}/explore/${isoById.get(s.country_id)}/${s.slug}`, changeFrequency: "monthly", priority: 0.6 });
  }
  for (const id of countryHasContent) urls.push({ url: `${base}/explore/${isoById.get(id)}`, changeFrequency: "monthly", priority: 0.6 });
  return urls;
}
