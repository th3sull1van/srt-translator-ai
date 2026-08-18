"use client";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/context";
import {
  Clock, Loader2, Pause, Ban, CheckCircle2, AlertTriangle, Eye, Pencil, FileCheck, Sparkles, XCircle,
} from "lucide-react";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  PREPARING: "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800",
  TRANSLATING: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800",
  PAUSED: "bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700",
  CANCELLING: "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300",
  CANCELLED: "bg-zinc-200 text-zinc-700 border-zinc-300 dark:bg-zinc-700 dark:text-zinc-300",
  COMPLETED: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800",
  FAILED: "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/40 dark:text-red-300 dark:border-red-800",
  NEEDS_REVIEW: "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-900/40 dark:text-violet-300 dark:border-violet-800",
  TRANSLATED: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300",
  REVIEWED: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300",
  EDITED: "bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-900/30 dark:text-cyan-300",
};

const STATUS_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  PENDING: Clock,
  PREPARING: Loader2,
  TRANSLATING: Sparkles,
  PAUSED: Pause,
  CANCELLING: Loader2,
  CANCELLED: Ban,
  COMPLETED: CheckCircle2,
  FAILED: XCircle,
  NEEDS_REVIEW: Eye,
  TRANSLATED: CheckCircle2,
  REVIEWED: FileCheck,
  EDITED: Pencil,
};

export function StatusBadge({ status, className, withIcon = true }: { status: string; className?: string; withIcon?: boolean }) {
  const { t } = useI18n();
  const label = t("status." + status) !== "status." + status ? t("status." + status) : status;
  const style = STATUS_STYLES[status] ?? "bg-secondary text-secondary-foreground";
  const Icon = STATUS_ICONS[status] ?? AlertTriangle;
  const isTranslating = status === "TRANSLATING";
  return (
    <Badge className={cn("gap-1.5 border font-medium tracking-wide shadow-sm", style, className)}>
      {withIcon && <Icon className={cn("h-3 w-3 shrink-0", isTranslating && "animate-spin")} aria-hidden />}
      {label}
    </Badge>
  );
}

export function translateStatus(status: string, t: (k:string)=>string): string {
  const key = "status." + status;
  const v = t(key);
  return v !== key ? v : status;
}

export function getStatusStyle(status: string) {
  return STATUS_STYLES[status] ?? "";
}
