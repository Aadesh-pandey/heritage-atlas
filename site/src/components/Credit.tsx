import Link from "next/link";

export default function Credit({ className = "" }: { className?: string }) {
  return (
    <div className={`py-4 text-center text-xs opacity-70 ${className}`}>
      <p>This website is developed by Er. Aadesh Pandey</p>
      <nav className="mt-1 flex justify-center gap-3 underline">
        <Link href="/about">About</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/contact">Contact</Link>
      </nav>
    </div>
  );
}
