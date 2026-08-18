"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
export function Button({ className, variant="default", size="default", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default"|"outline"|"ghost"|"destructive"; size?: "default"|"sm"|"lg"|"icon" }) {
  const base = "inline-flex items-center justify-center rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]";
  const variants: Record<string,string> = {
    default: "border bg-background hover:bg-accent hover:text-accent-foreground shadow-sm h-9 px-4",
    outline: "border bg-background hover:bg-accent hover:text-accent-foreground shadow-sm h-9 px-4",
    ghost: "hover:bg-accent hover:text-accent-foreground h-9 px-4",
    destructive: "bg-destructive text-destructive-foreground shadow hover:bg-destructive/90 h-9 px-4",
  };
  const sizes: Record<string,string> = { default: "", sm: "h-8 px-3 text-xs", lg: "h-10 px-6", icon: "h-9 w-9" };
  return <button className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}
