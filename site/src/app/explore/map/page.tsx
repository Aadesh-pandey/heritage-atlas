import Link from "next/link";
import { Compass } from "lucide-react";
import WorldMap from "@/components/WorldMap";

export const metadata = {
  title: "World Map | Heritage Atlas",
  description: "Explore the world on a 3D globe and tap a country or state to read its history and heritage.",
};

export default function MapPage() {
  return (
    <main className="flex h-[100dvh] flex-col bg-[#0B1F3A] text-[#F3EBDD]">
      <header className="flex items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-serif text-lg tracking-wide">
          <Compass size={20} className="text-[#C9A24B]" /> HERITAGE ATLAS
        </Link>
        <Link href="/explore" className="rounded-lg border border-[#C9A24B] px-3 py-1.5 text-sm text-[#C9A24B]">
          Explore by name
        </Link>
      </header>
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0">
          <WorldMap />
        </div>
      </div>
    </main>
  );
}
