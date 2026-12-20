"use client";
import { useState } from "react";
import { Heart } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function FavouriteButton({ districtId, initial, saveLabel = "Save", savedLabel = "Saved" }: { districtId: number; initial: boolean; saveLabel?: string; savedLabel?: string }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { window.location.href = "/login?next=" + encodeURIComponent(window.location.pathname); return; }
    const { error } = on
      ? await supabase.from("favourites").delete().eq("user_id", user.id).eq("district_id", districtId)
      : await supabase.from("favourites").insert({ user_id: user.id, district_id: districtId });
    if (!error) setOn(!on);
    setBusy(false);
  }

  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-pressed={on}
      className="flex items-center gap-1.5 rounded-lg border border-[#C9A24B] px-3 py-1.5 text-sm disabled:opacity-60"
    >
      <Heart size={16} className={on ? "fill-[#C9A24B] text-[#C9A24B]" : ""} />
      {on ? savedLabel : saveLabel}
    </button>
  );
}
