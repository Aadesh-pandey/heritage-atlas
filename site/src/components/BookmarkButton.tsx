"use client";
import { useState } from "react";
import { Bookmark } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function BookmarkButton({ eventId, initial }: { eventId: number; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { window.location.href = "/login?next=" + encodeURIComponent(window.location.pathname); return; }
    const { error } = on
      ? await supabase.from("bookmarks").delete().eq("user_id", user.id).eq("event_id", eventId)
      : await supabase.from("bookmarks").insert({ user_id: user.id, event_id: eventId });
    if (!error) setOn(!on);
    setBusy(false);
  }

  return (
    <button onClick={toggle} disabled={busy} aria-pressed={on} aria-label={on ? "Remove bookmark" : "Bookmark this event"} className="shrink-0 p-1 disabled:opacity-60">
      <Bookmark size={18} className={on ? "fill-[#C9A24B] text-[#C9A24B]" : "text-[#0B1F3A]/60"} />
    </button>
  );
}
