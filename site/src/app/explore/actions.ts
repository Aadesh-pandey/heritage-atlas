"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function submitCorrection(entityType: string, entityId: number, returnTo: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const safe = returnTo.startsWith("/explore/") ? returnTo : "/explore";
  const message = String(formData.get("message") ?? "").trim().slice(0, 2000);
  if (message.length < 10) redirect(`${safe}?correction=short#correction`);
  const { error } = await supabase.from("corrections").insert({ user_id: user.id, entity_type: entityType, entity_id: entityId, message });
  redirect(`${safe}?correction=${error ? "error" : "sent"}#correction`);
}
