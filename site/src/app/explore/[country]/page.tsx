import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import SearchList from "@/components/SearchList";
import { createClient } from "@/lib/supabase/server";

export default async function CountryPage({ params }: { params: Promise<{ country: string }> }) {
  const { country } = await params;
  const supabase = await createClient();
  const { data: c } = await supabase.from("countries").select("id,name").eq("iso2", country.toUpperCase()).maybeSingle();
  if (!c) notFound();
  const { data: states } = await supabase.from("states").select("name,slug").eq("country_id", c.id).order("name");
  const items = (states ?? []).map((s) => ({ href: `/explore/${country}/${s.slug}`, label: s.name }));
  return (
    <Shell crumbs={[{ label: "Home", href: "/" }, { label: c.name }]}>
      <h1 className="mb-4 font-serif text-2xl">Select your state or province</h1>
      {items.length ? (
        <>
          <SearchList items={items} placeholder="Search states" />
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
