import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { ENTITIES } from "@/lib/admin-config";
import { saveRow, deleteRow } from "../../actions";
import ConfirmButton from "@/components/admin/ConfirmButton";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

export default async function AdminEdit({
  params, searchParams,
}: {
  params: Promise<{ entity: string; id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { entity, id } = await params;
  const { error } = await searchParams;
  const ent = ENTITIES[entity];
  if (!ent) notFound();
  if (id === "new" && ent.noNew) redirect(`/admin/${entity === "images" ? "images" : entity}`);
  if (id !== "new" && !/^\d+$/.test(id)) notFound();
  const { supabase } = await requireAdmin();

  let row: Row | null = null;
  if (id !== "new") {
    const { data } = await supabase.from(ent.table).select("*").eq("id", Number(id)).maybeSingle();
    if (!data) notFound();
    row = data as Row;
  }

  const options: Record<string, { id: number; label: string }[]> = {};
  for (const f of ent.fields) {
    if (f.type === "fk" && f.fk) {
      const { data } = await supabase.from(f.fk.table).select(`id,${f.fk.label}`).order(f.fk.label).limit(2000);
      options[f.name] = ((data ?? []) as unknown as Row[]).map((o) => ({ id: o.id as number, label: String(o[f.fk!.label]) }));
    }
  }

  const base = "w-full rounded-lg border border-[#C9A24B]/40 bg-white px-3 py-2 text-sm outline-none focus:border-[#C9A24B]";
  const back = entity === "images" ? "/admin/images" : `/admin/${entity}`;

  return (
    <div className="space-y-4">
      <Link href={back} className="text-sm underline">&larr; Back to {ent.title}</Link>
      <h1 className="font-serif text-2xl">{row ? `Edit (ID ${row.id})` : `Add to ${ent.title}`}</h1>
      {error && <p className="rounded-lg bg-red-100 p-2 text-sm">{error}</p>}

      <form action={saveRow.bind(null, ent.key, id)} className="space-y-4 rounded-lg bg-white p-4">
        {ent.fields.map((f) => {
          const v = row ? row[f.name] : undefined;
          return (
            <div key={f.name}>
              {f.type === "bool" ? (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name={f.name} defaultChecked={Boolean(v)} /> {f.label}
                </label>
              ) : (
                <>
                  <label htmlFor={f.name} className="mb-1 block text-sm font-medium">
                    {f.label}{f.required && <span className="text-red-700"> *</span>}
                  </label>
                  {f.type === "textarea" ? (
                    <textarea id={f.name} name={f.name} rows={7} defaultValue={v ?? ""} className={base} />
                  ) : f.type === "select" ? (
                    <select id={f.name} name={f.name} defaultValue={v ?? (f.required ? f.options?.[0] : "")} className={base}>
                      {!f.required && <option value="">(none)</option>}
                      {f.options?.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : f.type === "fk" ? (
                    <select id={f.name} name={f.name} defaultValue={v ?? ""} className={base}>
                      <option value="">{f.required ? "Choose..." : "(none)"}</option>
                      {options[f.name]?.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                    </select>
                  ) : (
                    <input
                      id={f.name} name={f.name}
                      type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                      step={f.type === "number" ? "any" : undefined}
                      defaultValue={v ?? (entity === "districts" && f.name === "census_year" ? 2011 : "")}
                      className={base}
                    />
                  )}
                  {f.hint && <p className="mt-1 text-xs opacity-70">{f.hint}</p>}
                </>
              )}
            </div>
          );
        })}
        <button className="rounded-lg bg-[#0B1F3A] px-5 py-2 text-sm text-[#F3EBDD]">Save</button>
      </form>

      {row && (
        <form action={deleteRow.bind(null, ent.key, row.id)}>
          <ConfirmButton message="Delete this item permanently?" className="rounded-lg border border-red-600 px-4 py-2 text-sm text-red-700">Delete this item</ConfirmButton>
        </form>
      )}
    </div>
  );
}
