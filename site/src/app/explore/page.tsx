import Shell from "@/components/Shell";
import SearchList from "@/components/SearchList";
import { createClient } from "@/lib/supabase/server";

export default async function Explore() {
  const supabase = await createClient();
  const { data } = await supabase.from("countries").select("iso2,name,flag_emoji").order("name");
  const items = (data ?? []).map((c) => ({
    href: `/explore/${c.iso2.toLowerCase()}`,
    label: `${c.flag_emoji ?? ""} ${c.name}`.trim(),
  }));
  return (
    <Shell crumbs={[{ label: "Home", href: "/" }, { label: "Select country" }]}>
      <h1 className="mb-4 font-serif text-2xl">Select your country</h1>
      {items.length ? <SearchList items={items} placeholder="Search countries" /> : <p>Information currently unavailable.</p>}
    </Shell>
  );
}
