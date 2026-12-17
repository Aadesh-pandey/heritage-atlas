"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { ENTITIES } from "@/lib/admin-config";

function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
const back = (path: string, error: string): never => redirect(`${path}?error=${encodeURIComponent(error)}`);

export async function saveRow(entityKey: string, id: string, formData: FormData) {
  const { supabase } = await requireAdmin();
  const ent = ENTITIES[entityKey];
  if (!ent) throw new Error("Unknown entity");
  const here = `/admin/${entityKey}/${id}`;
  const row: Record<string, unknown> = {};

  for (const f of ent.fields) {
    const raw = formData.get(f.name);
    if (f.type === "bool") { row[f.name] = raw === "on"; continue; }
    const v = typeof raw === "string" ? raw.trim() : "";
    if (v === "") {
      if (f.required) back(here, `${f.label} is required`);
      row[f.name] = null;
      continue;
    }
    if (f.type === "number" || f.type === "fk") {
      const n = Number(v);
      if (Number.isNaN(n)) back(here, `${f.label} must be a number`);
      row[f.name] = n;
    } else {
      row[f.name] = v;
    }
  }
  if (ent.slug) {
    const base = (row.slug as string | null) || (row.name as string | null) || "";
    row.slug = slugify(base);
    if (!row.slug) back(here, "Slug could not be created from the name");
  }
  if (entityKey === "countries" && typeof row.iso2 === "string") row.iso2 = row.iso2.toUpperCase();

  const { error } = id === "new"
    ? await supabase.from(ent.table).insert(row)
    : await supabase.from(ent.table).update(row).eq("id", Number(id));
  if (error) back(here, error.message);

  revalidatePath("/admin", "layout");
  redirect(`/admin/${entityKey}?saved=1`);
}

export async function deleteRow(entityKey: string, id: number) {
  const { supabase } = await requireAdmin();
  const ent = ENTITIES[entityKey];
  if (!ent) throw new Error("Unknown entity");
  const { error } = await supabase.from(ent.table).delete().eq("id", id);
  if (error) back(`/admin/${entityKey}`, error.message);
  revalidatePath("/admin", "layout");
  redirect(entityKey === "images" ? "/admin/images?saved=1" : `/admin/${entityKey}?saved=1`);
}

export async function togglePublished(entityKey: string, id: number, publish: boolean) {
  const { supabase } = await requireAdmin();
  const ent = ENTITIES[entityKey];
  if (!ent || !ent.published) throw new Error("Cannot publish this item");
  const { error } = await supabase.from(ent.table).update({ published: publish }).eq("id", id);
  const page = entityKey === "images" ? "/admin/images" : `/admin/${entityKey}`;
  if (error) back(page, error.message);
  revalidatePath("/admin", "layout");
  redirect(page);
}

export async function reviewCorrection(id: number, status: "accepted" | "rejected" | "pending") {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("corrections").update({ status }).eq("id", id);
  if (error) back("/admin/corrections", error.message);
  revalidatePath("/admin", "layout");
  redirect("/admin/corrections");
}

export async function setRole(formData: FormData) {
  const { supabase } = await requireAdmin();
  const target = String(formData.get("target") ?? "");
  const role = String(formData.get("role") ?? "");
  if (role !== "user" && role !== "admin") back("/admin/users", "Invalid role");
  const { error } = await supabase.rpc("set_user_role", { target, new_role: role });
  if (error) back("/admin/users", error.message);
  revalidatePath("/admin/users");
  redirect("/admin/users?saved=1");
}
