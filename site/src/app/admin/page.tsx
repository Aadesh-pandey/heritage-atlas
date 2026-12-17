import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { ENTITIES, ORDER } from "@/lib/admin-config";

export default async function AdminHome() {
  const { supabase } = await requireAdmin();
  const rows = await Promise.all(
    [...ORDER, "images"].map(async (k) => {
      const e = ENTITIES[k];
      const total = await supabase.from(e.table).select("id", { count: "exact", head: true });
      const drafts = e.published
        ? await supabase.from(e.table).select("id", { count: "exact", head: true }).eq("published", false)
        : null;
      return { e, total: total.count ?? 0, drafts: drafts?.count ?? null };
    })
  );
  const pending = await supabase.from("corrections").select("id", { count: "exact", head: true }).eq("status", "pending");

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl">Dashboard</h1>
      <Link href="/admin/corrections" className="block rounded-lg border border-[#C9A24B] bg-white p-4">
        <span className="text-3xl font-serif">{pending.count ?? 0}</span>
        <span className="ml-2 text-sm">pending corrections to review</span>
      </Link>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {rows.map(({ e, total, drafts }) => (
          <Link key={e.key} href={e.key === "images" ? "/admin/images" : `/admin/${e.key}`} className="rounded-lg bg-white p-4">
            <p className="text-sm opacity-70">{e.title}</p>
            <p className="font-serif text-2xl">{total}</p>
            {drafts !== null && <p className="text-xs opacity-70">{drafts} unpublished</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}
