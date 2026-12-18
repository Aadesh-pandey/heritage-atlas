import { Search } from "lucide-react";

export default function SearchBox({ defaultValue = "", placeholder = "Search districts, monuments, people, events" }: { defaultValue?: string; placeholder?: string }) {
  return (
    <form action="/search" className="relative">
      <Search className="absolute left-3 top-3 text-[#C9A24B]" size={18} />
      <input
        name="q"
        defaultValue={defaultValue}
        minLength={2}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[#C9A24B]/40 bg-white py-2.5 pl-10 pr-3 text-[#0B1F3A] outline-none focus:border-[#C9A24B]"
      />
    </form>
  );
}
