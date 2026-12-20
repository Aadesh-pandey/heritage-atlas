"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setErr(null);
    const supabase = createClient();
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      setBusy(false);
      setErr(error.message);
      return;
    }
    await supabase.auth.signOut();
    window.location.href = "/?deleted=1";
  }

  return (
    <section className="no-print mt-8 rounded-lg border border-red-600/40 bg-white p-4">
      <h2 className="font-serif text-lg">Delete my account</h2>
      <p className="mt-1 text-sm">
        This permanently deletes your account, favourites, bookmarks, recently explored list and any corrections you sent.
        It cannot be undone.
      </p>
      {!open ? (
        <button onClick={() => setOpen(true)} className="mt-3 rounded-lg border border-red-600 px-4 py-2 text-sm text-red-700">
          Delete my account
        </button>
      ) : (
        <div className="mt-3 space-y-2">
          <label htmlFor="confirm-delete" className="block text-sm">Type DELETE to confirm</label>
          <input
            id="confirm-delete"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-lg border border-[#C9A24B]/40 bg-white px-3 py-2 text-sm"
            autoComplete="off"
          />
          <div className="flex gap-2">
            <button
              onClick={remove}
              disabled={busy || text !== "DELETE"}
              className="rounded-lg bg-red-700 px-4 py-2 text-sm text-white disabled:opacity-40"
            >
              {busy ? "Deleting..." : "Permanently delete"}
            </button>
            <button onClick={() => { setOpen(false); setText(""); setErr(null); }} className="rounded-lg border border-[#0B1F3A] px-4 py-2 text-sm">
              Cancel
            </button>
          </div>
          {err && <p className="text-sm text-red-700">{err}</p>}
        </div>
      )}
    </section>
  );
}
