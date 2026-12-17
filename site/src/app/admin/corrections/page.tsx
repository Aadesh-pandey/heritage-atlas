import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { TYPE_TO_ENTITY } from "@/lib/admin-config";
import { reviewCorrection } from "../actions";

type C = { id: number; user_id: string | null; entity_type: string; entity_id: number; message: string; status: string; created_at: string };
const TABS = ["pending", "accepted", "rejected", "all"];

export default async function Corrections({ searchParams }: { searchParams: Promise<{ status?: string; error?: string }> }) {
  const { status: s, error } = await searchParams;
  const status = TABS.includes(s ?? "") ? (s as string) : "pending";
  const { supabase } = await requireAdmin();

  let q = supabase.from("corrections").select("*").order("created_at", { ascending: false }).limit(100);
  if (status !== "all") q = q.eq("status", status);
  const { data } = await q;
  const rows = (data ?? []) as C[];

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl">User corrections</h1>
      <p className="text-sm opacity-80">
        Check each claim against a reliable source. Accepting only marks it as reviewed: edit the item yourself, then press Accept.
      </p>
      {error && <p className="rounded-lg bg-red-100 p-2 text-sm">{error}</p>}
      <div className="flex gap-2">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/corrections?status=${t}`}
            className={`rounded-full border px-3 py-1 text-sm capitalize ${t === status ? "border-[#0B1F3A] bg-[#0B1F3A] text-[#F3EBDD]" : "border-[#C9A24B]"}`}>
            {t}
          </Link>
        ))}
      </div>
      {!rows.length && <p className="text-sm italic opacity-70">No corrections in this list.</p>}
      <ul className="space-y-3">
        {rows.map((c) => {
          const key = TYPE_TO_ENTITY[c.entity_type];
          return (
            <li key={c.id} className="rounded-lg bg-white p-4">
              <p className="whitespace-pre-wrap text-sm">{c.message}</p>
              <p className="mt-2 text-xs opacity-70">
                {c.entity_type} #{c.entity_id} · {new Date(c.created_at).toLocaleDateString("en-IN")} · status: {c.status}
                {key && <> · <Link href={`/admin/${key}/${c.entity_id}`} className="underline">Open item</Link></>}
              </p>
              <div className="mt-2 flex gap-2">
                {c.status !== "accepted" && (
                  <form action={reviewCorrection.bind(null, c.id, "accepted")}>
                    <button className="rounded-md bg-green-700 px-3 py-1 text-sm text-white">Accept</button>
                  </form>
                )}
                {c.status !== "rejected" && (
                  <form action={reviewCorrection.bind(null, c.id, "rejected")}>
                    <button className="rounded-md bg-red-700 px-3 py-1 text-sm text-white">Reject</button>
                  </form>
                )}
                {c.status !== "pending" && (
                  <form action={reviewCorrection.bind(null, c.id, "pending")}>
                    <button className="rounded-md border border-[#0B1F3A] px-3 py-1 text-sm">Reopen</button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
