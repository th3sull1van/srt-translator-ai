import { cn } from "@/lib/utils";
export function Badge({ className, variant="default", ...props }: React.HTMLAttributes<HTMLSpanElement> & { variant?: "default"|"secondary"|"outline" }){
  const variants: Record<string,string> = {
    default: "bg-primary text-primary-foreground border-transparent",
    secondary: "bg-secondary text-secondary-foreground border-transparent",
    outline: "bg-transparent border",
  };
  return <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors", variants[variant], className)} {...props} />;
}
export function InfoBadge({ icon: Icon, label, value, className }: { icon?: React.ComponentType<{className?:string}>; label: string; value: React.ReactNode; className?: string }){
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs shadow-sm", className)}>
    {Icon && <Icon className="h-3 w-3 text-muted-foreground" aria-hidden />}
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium">{value}</span>
  </span>;
}
