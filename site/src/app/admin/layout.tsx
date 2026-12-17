import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { ENTITIES, ORDER } from "@/lib/admin-config";

export const metadata = { title: "Admin | Heritage Atlas" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const link = "whitespace-nowrap rounded-md px-2.5 py-1 text-sm hover:bg-white/10";
  return (
    <main className="min-h-screen bg-[#F3EBDD] text-[#0B1F3A]">
      <header className="bg-[#0B1F3A] px-4 py-3 text-[#F3EBDD]">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/admin" className="font-serif text-lg tracking-wide">HERITAGE ATLAS <span className="text-[#C9A24B]">Admin</span></Link>
          <Link href="/explore" className="text-sm text-[#C9A24B] underline">View site</Link>
        </div>
        <nav className="mx-auto mt-2 flex max-w-4xl gap-1 overflow-x-auto pb-1">
          {ORDER.map((k) => <Link key={k} href={`/admin/${k}`} className={link}>{ENTITIES[k].title}</Link>)}
          <Link href="/admin/images" className={link}>Images</Link>
          <Link href="/admin/corrections" className={link}>Corrections</Link>
          <Link href="/admin/users" className={link}>Users</Link>
        </nav>
      </header>
      <div className="mx-auto max-w-4xl p-4">{children}</div>
    </main>
  );
}
