import Link from "next/link";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { createClient } from "@/lib/supabase/server";
import DeleteAccount from "@/components/DeleteAccount";
import { getLang } from "@/lib/lang";
import { makeT } from "@/lib/i18n";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type R = any;
const path = (d: R) => `/explore/${d.states.countries.iso2.toLowerCase()}/${d.states.slug}/${d.slug}`;
const DIST = "name,slug,states(name,slug,countries(iso2,name))";

export default async function Dashboard() {
  const tr = makeT(await getLang());
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [prof, fav, bm, rec] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase.from("favourites").select(`created_at,districts(${DIST})`).eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("bookmarks").select(`created_at,historical_events(title,period_label,districts(${DIST}))`).eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("recent_views").select(`viewed_at,districts(${DIST})`).eq("user_id", user.id).order("viewed_at", { ascending: false }).limit(10),
  ]);
  const favs = ((fav.data ?? []) as R[]).filter((x) => x.districts);
  const marks = ((bm.data ?? []) as R[]).filter((x) => x.historical_events?.districts);
  const recents = ((rec.data ?? []) as R[]).filter((x) => x.districts);

  const box = "rounded-lg bg-white p-4";
  const none = <p className="text-sm italic opacity-60">{tr("Nothing here yet.")}</p>;

  return (
    <Shell crumbs={[{ label: tr("Home"), href: "/" }, { label: tr("My dashboard") }]}>
      <h1 className="font-serif text-2xl">{tr("Hello,")} {prof.data?.display_name ?? user.email}</h1>
      <p className="mb-4 text-sm opacity-70">{user.email}</p>

      <div className="space-y-3">
        <section className={box}>
          <h2 className="mb-2 font-serif text-lg">{tr("Favourite locations")}</h2>
          {favs.length ? (
            <ul className="space-y-1">
              {favs.map((x, i) => (
                <li key={i}><Link href={path(x.districts)} className="underline">{x.districts.name}</Link>
                  <span className="text-xs opacity-70">, {x.districts.states.name}</span></li>
              ))}
            </ul>
          ) : none}
        </section>

        <section className={box}>
          <h2 className="mb-2 font-serif text-lg">{tr("Bookmarked events")}</h2>
          {marks.length ? (
            <ul className="space-y-2">
              {marks.map((x, i) => (
                <li key={i}>
                  <p className="text-xs font-semibold text-[#8a6d1f]">{x.historical_events.period_label ?? ""}</p>
                  <Link href={path(x.historical_events.districts)} className="underline">{x.historical_events.title}</Link>
                  <span className="text-xs opacity-70"> in {x.historical_events.districts.name}</span>
                </li>
              ))}
            </ul>
          ) : none}
        </section>

        <section className={box}>
          <h2 className="mb-2 font-serif text-lg">{tr("Recently explored")}</h2>
          {recents.length ? (
            <ul className="space-y-1">
              {recents.map((x, i) => (
                <li key={i}><Link href={path(x.districts)} className="underline">{x.districts.name}</Link>
                  <span className="text-xs opacity-70">, {x.districts.states.name}</span></li>
              ))}
            </ul>
          ) : none}
        </section>
      </div>
      <Link href="/explore" className="mt-4 inline-block text-sm underline">{tr("Change location")}</Link>
      <DeleteAccount />
    </Shell>
  );
}
