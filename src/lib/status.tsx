"use client"

import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck,
  Loader2,
  Pause,
  Pencil,
  Sparkles,
  XCircle,
  type LucideIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useI18n } from "@/i18n/context"

export type SubtitleStatus =
  | "PENDING"
  | "TRANSLATING"
  | "TRANSLATED"
  | "REVIEWED"
  | "EDITED"
  | "FAILED"

export type SessionStatus =
  | "PENDING"
  | "PREPARING"
  | "TRANSLATING"
  | "PAUSED"
  | "CANCELLING"
  | "CANCELLED"
  | "COMPLETED"
  | "FAILED"
  | "NEEDS_REVIEW"

type Tone = {
  variant:
    | "default"
    | "secondary"
    | "outline"
    | "soft"
    | "muted"
    | "success"
    | "warning"
    | "info"
    | "violet"
    | "destructive"
  className?: string
  icon: LucideIcon
  spin?: boolean
}

const TONES: Record<string, Tone> = {
  // sessions
  PENDING: { variant: "muted", icon: Clock },
  PREPARING: { variant: "info", icon: Loader2, spin: true },
  TRANSLATING: { variant: "soft", icon: Sparkles, spin: true },
  PAUSED: { variant: "muted", icon: Pause },
  CANCELLING: { variant: "warning", icon: Loader2, spin: true },
  CANCELLED: { variant: "muted", icon: Ban },
  COMPLETED: { variant: "success", icon: CheckCircle2 },
  FAILED: { variant: "destructive", icon: XCircle },
  NEEDS_REVIEW: { variant: "violet", icon: Eye },
  // subtitles
  TRANSLATED: { variant: "success", icon: CheckCircle2 },
  REVIEWED: { variant: "info", icon: FileCheck },
  EDITED: { variant: "soft", icon: Pencil },
}

export interface StatusBadgeProps {
  status: string
  withIcon?: boolean
  size?: "default" | "sm" | "lg"
  className?: string
  fallback?: string
}

export function StatusBadge({
  status,
  withIcon = true,
  size,
  className,
  fallback,
}: StatusBadgeProps) {
  const { t } = useI18n()
  const key = `status.${status}`
  const translated = t(key)
  const label = translated && translated !== key ? translated : fallback ?? status
  const tone = TONES[status] ?? { variant: "outline" as const, icon: AlertTriangle }
  const Icon = tone.icon
  return (
    <Badge
      variant={tone.variant}
      size={size}
      className={cn("font-medium tracking-wide shadow-none", className)}
    >
      {withIcon && <Icon className={cn(tone.spin && "animate-spin")} aria-hidden />}
      {label}
    </Badge>
  )
}
