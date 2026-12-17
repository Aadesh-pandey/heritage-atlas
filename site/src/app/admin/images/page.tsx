import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { togglePublished, deleteRow } from "../actions";
import ImageUploader from "@/components/admin/ImageUploader";
import ConfirmButton from "@/components/admin/ConfirmButton";

type Img = { id: number; entity_type: string; entity_id: number; url: string; caption: string | null; credit: string | null; license: string | null; published: boolean };

export default async function Images({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { saved, error } = await searchParams;
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("images").select("*").order("id", { ascending: false }).limit(100);
  const imgs = (data ?? []) as Img[];

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl">Images</h1>
      {saved && <p className="rounded-lg bg-green-100 p-2 text-sm">Done.</p>}
      {error && <p className="rounded-lg bg-red-100 p-2 text-sm">{error}</p>}
      <ImageUploader />
      <p className="text-xs opacity-70">
        Only upload images you have the right to use, and always fill in the credit and licence.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {imgs.map((i) => (
          <li key={i.id} className="rounded-lg bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={i.url} alt={i.caption ?? ""} className="h-40 w-full rounded object-cover" />
            <p className="mt-2 text-sm font-medium">{i.caption ?? "(no caption)"}</p>
            <p className="text-xs opacity-70">
              {i.entity_type} #{i.entity_id} · {i.published ? "Published" : "Draft"}
              {i.credit ? ` · ${i.credit}` : ""}{i.license ? ` · ${i.license}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Link href={`/admin/images/${i.id}`} className="rounded-md border border-[#0B1F3A] px-3 py-1 text-sm">Edit</Link>
              <form action={togglePublished.bind(null, "images", i.id, !i.published)}>
                <button className="rounded-md border border-[#C9A24B] px-3 py-1 text-sm">{i.published ? "Unpublish" : "Publish"}</button>
              </form>
              <form action={deleteRow.bind(null, "images", i.id)}>
                <ConfirmButton message="Delete this image record?" className="rounded-md border border-red-600 px-3 py-1 text-sm text-red-700">Delete</ConfirmButton>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
