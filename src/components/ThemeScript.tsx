"use client";
import { useEffect } from "react";

export function ThemeScript() {
  useEffect(() => {
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const stored = localStorage.getItem("theme"); // "light" | "dark" | null (auto)
      if (stored === "light") {
        document.documentElement.classList.remove("dark");
        document.documentElement.classList.add("light");
      } else if (stored === "dark") {
        document.documentElement.classList.remove("light");
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("light");
        if (mql.matches) document.documentElement.classList.add("dark");
        else document.documentElement.classList.remove("dark");
      }
    };
    apply();
    mql.addEventListener("change", apply);
    const onStorage = () => apply();
    window.addEventListener("storage", onStorage);
    window.addEventListener("theme-change" as any, apply);
    return () => {
      mql.removeEventListener("change", apply);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("theme-change" as any, apply);
    };
  }, []);
  return null;
}
