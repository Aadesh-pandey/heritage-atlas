import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { ENTITIES } from "@/lib/admin-config";
import { togglePublished, deleteRow } from "../actions";
import ConfirmButton from "@/components/admin/ConfirmButton";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

export default async function AdminList({
  params, searchParams,
}: {
  params: Promise<{ entity: string }>;
  searchParams: Promise<{ q?: string; saved?: string; error?: string }>;
}) {
  const { entity } = await params;
  const { q, saved, error } = await searchParams;
  const ent = ENTITIES[entity];
  if (!ent || entity === "images") notFound();
  const { supabase } = await requireAdmin();

  let query = supabase.from(ent.table).select("*").order("id", { ascending: false }).limit(100);
  const term = (q ?? "").trim().slice(0, 60).replace(/[%,]/g, "");
  if (term) query = query.ilike(ent.search, `%${term}%`);
  const { data } = await query;
  const rows = (data ?? []) as Row[];

  // Turn foreign-key ids (district_id, state_id...) into readable names.
  const names: Record<string, Map<number, string>> = {};
  for (const f of ent.fields) {
    if (f.type === "fk" && f.fk && ent.cols.includes(f.name)) {
      const { data: opts } = await supabase.from(f.fk.table).select(`id,${f.fk.label}`).limit(2000);
      names[f.name] = new Map(((opts ?? []) as unknown as Row[]).map((o) => [o.id as number, String(o[f.fk!.label])]));
    }
  }
  const show = (col: string, v: unknown) => {
    if (v === null || v === undefined || v === "") return "";
    if (names[col]) return names[col].get(v as number) ?? String(v);
    if (typeof v === "boolean") return v ? "Published" : "Draft";
    return String(v);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-serif text-2xl">{ent.title}</h1>
        <Link href={`/admin/${ent.key}/new`} className="rounded-lg bg-[#C9A24B] px-4 py-2 text-sm font-medium text-[#0B1F3A]">+ Add new</Link>
      </div>
      {saved && <p className="rounded-lg bg-green-100 p-2 text-sm">Saved.</p>}
      {error && <p className="rounded-lg bg-red-100 p-2 text-sm">{error}</p>}

      <form className="flex gap-2">
        <input name="q" defaultValue={term} placeholder={`Search by ${ent.search}`} className="w-full rounded-lg border border-[#C9A24B]/40 bg-white px-3 py-2 text-sm" />
        <button className="rounded-lg bg-[#0B1F3A] px-4 text-sm text-[#F3EBDD]">Search</button>
      </form>

      {!rows.length && <p className="text-sm italic opacity-70">Nothing here yet.</p>}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="rounded-lg bg-white p-3">
            <p className="font-medium">{show(ent.cols[0], r[ent.cols[0]]) || `#${r.id}`}</p>
            <p className="text-xs opacity-70">
              ID {r.id}
              {ent.cols.slice(1).map((c) => {
                const t = show(c, r[c]);
                return t ? ` · ${t}` : "";
              }).join("")}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Link href={`/admin/${ent.key}/${r.id}`} className="rounded-md border border-[#0B1F3A] px-3 py-1 text-sm">Edit</Link>
              {ent.published && (
                <form action={togglePublished.bind(null, ent.key, r.id, !r.published)}>
                  <button className="rounded-md border border-[#C9A24B] px-3 py-1 text-sm">{r.published ? "Unpublish" : "Publish"}</button>
                </form>
              )}
              <form action={deleteRow.bind(null, ent.key, r.id)}>
                <ConfirmButton message="Delete this item permanently?" className="rounded-md border border-red-600 px-3 py-1 text-sm text-red-700">Delete</ConfirmButton>
              </form>
            </div>
          </li>
        ))}
      </ul>
      {rows.length === 100 && <p className="text-xs opacity-70">Showing the newest 100. Use search to find older items.</p>}
    </div>
  );
}
