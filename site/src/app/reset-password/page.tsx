"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Credit from "@/components/Credit";

export default function ResetPassword() {
  const supabase = createClient();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) setErr(error.message);
    else router.push("/explore");
  }

  return (
    <main className="keep-dark flex min-h-screen items-center justify-center bg-[#0B1F3A] p-4">
      <form onSubmit={save} className="w-full max-w-md space-y-3 rounded-2xl bg-[#F3EBDD] p-8">
        <h1 className="font-serif text-2xl text-[#0B1F3A]">Set a new password</h1>
        <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password (8+ characters)" className="w-full rounded-lg border border-[#C9A24B]/40 bg-white px-4 py-2.5" />
        <button className="w-full rounded-lg bg-[#0B1F3A] py-2.5 text-[#F3EBDD]">Update password</button>
        {err && <p className="text-sm text-red-700">{err}</p>}
        <Credit className="!pb-0 text-[#0B1F3A]" />
      </form>
    </main>
  );
}
