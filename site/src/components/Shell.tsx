import Link from "next/link";
import SearchBox from "@/components/SearchBox";
import Credit from "@/components/Credit";
import { createClient } from "@/lib/supabase/server";

export type Crumb = { label: string; href?: string };

export default async function Shell({ crumbs, query, children }: { crumbs: Crumb[]; query?: string; children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let isAdmin = false;
  if (user) {
    const { data: p } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    isAdmin = p?.role === "admin";
  }
  return (
    <main className="min-h-screen bg-[#F3EBDD] text-[#0B1F3A]">
      <header className="flex items-center justify-between gap-3 bg-[#0B1F3A] px-4 py-3 text-[#F3EBDD]">
        <Link href="/" className="font-serif text-lg tracking-wide">HERITAGE ATLAS</Link>
        <div className="flex items-center gap-2">
          <Link href="/dashboard" className="rounded-lg border border-[#F3EBDD]/40 px-3 py-1.5 text-sm">My space</Link>
          {isAdmin && <Link href="/admin" className="rounded-lg bg-[#C9A24B] px-3 py-1.5 text-sm font-medium text-[#0B1F3A]">Admin</Link>}
          <form action="/auth/signout" method="post">
            <button className="rounded-lg border border-[#C9A24B] px-3 py-1.5 text-sm text-[#C9A24B]">Log out</button>
          </form>
        </div>
      </header>
      <div className="mx-auto max-w-3xl p-4">
        <div className="mb-4"><SearchBox defaultValue={query} /></div>
        <nav className="mb-4 flex flex-wrap items-center gap-1 text-sm">
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <span className="text-[#C9A24B]">&gt;</span>}
              {c.href ? <Link href={c.href} className="underline">{c.label}</Link> : <span className="font-semibold">{c.label}</span>}
            </span>
          ))}
        </nav>
        {children}
      </div>
      <Credit />
    </main>
  );
}
