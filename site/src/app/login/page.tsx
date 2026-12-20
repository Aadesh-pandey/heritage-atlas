"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Credit from "@/components/Credit";

type Mode = "login" | "register" | "forgot";
const TITLES: Record<Mode, string> = {
  login: "Welcome back",
  register: "Create your account",
  forgot: "Reset your password",
};

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [next, setNext] = useState("/explore");

  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("next");
    if (n && n.startsWith("/") && !n.startsWith("//")) setNext(n);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const site = window.location.origin;
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg({ ok: false, text: error.message });
      else {
        router.push(next);
        router.refresh();
      }
    } else if (mode === "register") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${site}/auth/callback?next=${encodeURIComponent(next)}` },
      });
      setMsg(error ? { ok: false, text: error.message } : { ok: true, text: "Check your inbox and click the verification link." });
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${site}/auth/callback?next=/reset-password`,
      });
      setMsg(error ? { ok: false, text: error.message } : { ok: true, text: "Reset link sent. Check your inbox." });
    }
    setBusy(false);
  }

  const google = () =>
    supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });

  const field = "w-full rounded-lg border border-[#C9A24B]/40 bg-white px-4 py-2.5 outline-none focus:border-[#C9A24B]";
  const switchTo = (m: Mode) => () => { setMode(m); setMsg(null); };

  return (
    <main className="keep-dark relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B1F3A] p-4">
      <div className="absolute inset-0 animate-pulse bg-[radial-gradient(circle_at_30%_20%,#C9A24B33,transparent_55%)] [animation-duration:6s]" />
      <div className="relative w-full max-w-md rounded-2xl bg-[#F3EBDD] p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <Compass className="mx-auto mb-2 text-[#C9A24B]" size={36} />
          <h1 className="font-serif text-3xl text-[#0B1F3A]">HERITAGE ATLAS</h1>
          <p className="text-sm italic text-[#0B1F3A]/70">Discover Your Roots. Explore Your History.</p>
        </div>
        <h2 className="mb-4 font-serif text-xl text-[#0B1F3A]">{TITLES[mode]}</h2>
        {next.startsWith("/dashboard") && (
          <p className="mb-3 rounded-lg bg-white p-3 text-sm text-[#0B1F3A]">
            Log in to use My space: save favourite places, bookmark events and see what you explored recently. You can explore the rest of the website without logging in.
          </p>
        )}
        <form onSubmit={submit} className="space-y-3">
          <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
          {mode !== "forgot" && (
            <input type="password" required minLength={8} placeholder="Password (8+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
          )}
          <button disabled={busy} className="w-full rounded-lg bg-[#0B1F3A] py-2.5 font-medium text-[#F3EBDD] transition hover:bg-[#13315c] disabled:opacity-60">
            {busy ? "Please wait" : mode === "login" ? "Log in" : mode === "register" ? "Sign up" : "Send reset link"}
          </button>
        </form>
        {msg && <p className={`mt-3 text-sm ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</p>}
        {mode !== "forgot" && (
          <button onClick={google} className="mt-3 w-full rounded-lg border border-[#0B1F3A]/30 py-2.5 text-[#0B1F3A] transition hover:bg-white">
            Continue with Google
          </button>
        )}
        {mode !== "forgot" && (
          <p className="mt-3 text-center text-xs text-[#0B1F3A]/70">
            By continuing you agree to our <Link href="/privacy" className="underline">Privacy Policy</Link>.
          </p>
        )}
        <p className="mt-3 text-center text-sm text-[#0B1F3A]">
          <Link href="/explore" className="underline">Continue without logging in</Link>
        </p>
        <div className="mt-5 flex justify-between text-sm text-[#0B1F3A]/80">
          <button onClick={switchTo(mode === "login" ? "register" : "login")} className="underline">
            {mode === "login" ? "New here? Sign up" : "Back to log in"}
          </button>
          {mode === "login" && <button onClick={switchTo("forgot")} className="underline">Forgot password?</button>}
        </div>
        <Credit className="mt-2 !pb-0 text-[#0B1F3A]" />
      </div>
    </main>
  );
}
