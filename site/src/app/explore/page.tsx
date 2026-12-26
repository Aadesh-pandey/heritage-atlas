import Link from "next/link";
import Shell from "@/components/Shell";
import SearchList from "@/components/SearchList";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { makeT } from "@/lib/i18n";

export default async function Explore() {
  const tr = makeT(await getLang());
  const supabase = await createClient();
  const { data } = await supabase.from("countries").select("iso2,name,flag_emoji").order("name");
  const items = (data ?? []).map((c) => ({
    href: `/explore/${c.iso2.toLowerCase()}`,
    label: `${c.flag_emoji ?? ""} ${c.name}`.trim(),
  }));
  return (
    <Shell crumbs={[{ label: tr("Home"), href: "/" }, { label: tr("Select country") }]}>
      <h1 className="mb-2 font-serif text-2xl">{tr("Select your country")}</h1>
      <Link href="/explore/map" className="no-print mb-4 inline-block rounded-lg border border-[#C9A24B] px-3 py-1.5 text-sm">Or explore on the world map</Link>
      {items.length ? <SearchList items={items} placeholder={tr("Search countries")} /> : <p>{tr("Information currently unavailable.")}</p>}
    </Shell>
  );
}
