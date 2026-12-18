"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* storage can be blocked; the theme just will not be remembered */
    }
  }

  return (
    <button onClick={toggle} aria-label="Toggle dark mode" className="rounded-lg border border-[#F3EBDD]/40 p-1.5">
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
