"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const TYPES = ["district", "event", "monument", "culture", "tourism", "person"];

export default function ImageUploader() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file");
    if (!(file instanceof File) || file.size === 0) { setMsg("Choose an image first."); return; }
    if (!file.type.startsWith("image/")) { setMsg("Only image files are allowed."); return; }
    if (file.size > 5 * 1024 * 1024) { setMsg("Image must be under 5 MB."); return; }
    const entityType = String(fd.get("entity_type"));
    const entityId = Number(fd.get("entity_id"));
    if (!entityId) { setMsg("Enter the ID of the item this image belongs to."); return; }

    setBusy(true); setMsg(null);
    const supabase = createClient();
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${entityType}/${entityId}/${Date.now()}-${safe}`;
    const up = await supabase.storage.from("heritage-images").upload(path, file, { contentType: file.type });
    if (up.error) { setBusy(false); setMsg(`Upload failed: ${up.error.message}`); return; }
    const { data: pub } = supabase.storage.from("heritage-images").getPublicUrl(path);
    const ins = await supabase.from("images").insert({
      entity_type: entityType,
      entity_id: entityId,
      url: pub.publicUrl,
      caption: String(fd.get("caption") ?? "") || null,
      credit: String(fd.get("credit") ?? "") || null,
      license: String(fd.get("license") ?? "") || null,
      published: false,
    });
    setBusy(false);
    if (ins.error) { setMsg(`Saved file but not the record: ${ins.error.message}`); return; }
    form.reset();
    setMsg("Uploaded. It is unpublished until you publish it below.");
    router.refresh();
  }

  const input = "w-full rounded-lg border border-[#C9A24B]/40 bg-white px-3 py-2 text-sm";
  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-lg bg-white p-4">
      <h2 className="font-serif text-lg">Upload an image</h2>
      <input type="file" name="file" accept="image/*" className="text-sm" />
      <div className="grid grid-cols-2 gap-3">
        <select name="entity_type" className={input}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <input name="entity_id" type="number" placeholder="Item ID" className={input} />
      </div>
      <input name="caption" placeholder="Caption" className={input} />
      <input name="credit" placeholder="Credit / photographer" className={input} />
      <input name="license" placeholder="Licence (e.g. CC BY-SA 4.0)" className={input} />
      <button disabled={busy} className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm text-[#F3EBDD] disabled:opacity-50">
        {busy ? "Uploading..." : "Upload"}
      </button>
      {msg && <p className="text-sm">{msg}</p>}
    </form>
  );
}
