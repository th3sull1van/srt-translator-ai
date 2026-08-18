import { cn } from "@/lib/utils";
export function Divider({ className, orientation="horizontal", ...props }: React.HTMLAttributes<HTMLHRElement> & { orientation?: "horizontal"|"vertical" }) {
  return <hr className={cn(orientation==="horizontal" ? "border-t w-full" : "border-l h-full", className)} {...props} />;
}
