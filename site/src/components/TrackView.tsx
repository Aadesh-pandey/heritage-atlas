"use client";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

// Silently records that this user opened a district (for "Recently explored").
export default function TrackView({ districtId }: { districtId: number }) {
  useEffect(() => {
    (async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        await supabase.from("recent_views").upsert(
          { user_id: user.id, district_id: districtId, viewed_at: new Date().toISOString() },
          { onConflict: "user_id,district_id" }
        );
      } catch {
        /* tracking is optional; never break the page */
      }
    })();
  }, [districtId]);
  return null;
}
