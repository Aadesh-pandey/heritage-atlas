"use client";
import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

export type Item = { href: string; label: string };

export default function SearchList({ items, placeholder }: { items: Item[]; placeholder: string }) {
  const [q, setQ] = useState("");
  const shown = items.filter((i) => i.label.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div>
      <div className="relative mb-4">
        <Search className="absolute left-3 top-3 text-[#C9A24B]" size={18} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-[#C9A24B]/40 bg-white py-2.5 pl-10 pr-3 outline-none focus:border-[#C9A24B]"
        />
      </div>
      {shown.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {shown.map((i) => (
            <li key={i.href}>
              <Link href={i.href} className="block rounded-lg bg-white p-3 transition hover:bg-[#0B1F3A] hover:text-[#F3EBDD]">
                {i.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>No match found.</p>
      )}
    </div>
  );
}
