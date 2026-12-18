"use client";
import { Download } from "lucide-react";

// Opens the phone's print screen; choose "Save as PDF" there.
export default function PrintButton({ label }: { label: string }) {
  return (
    <button onClick={() => window.print()} className="flex items-center gap-1.5 rounded-lg border border-[#C9A24B] px-3 py-1.5 text-sm">
      <Download size={16} />
      {label}
    </button>
  );
}
