import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Grid — grade responsiva. Substitui "grid grid-cols-* gap-*".
 */
export function Grid({
  cols=1,
  colsSm,
  colsLg,
  gap="md",
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { cols?: 1|2|3|4; colsSm?: 2|3; colsLg?: 3|4; gap?: "sm"|"md"|"lg" }) {
  const gapMap = {sm:"gap-3",md:"gap-4",lg:"gap-6"} as const;
  const colsMap = {1:"grid-cols-1",2:"grid-cols-2",3:"grid-cols-3",4:"grid-cols-4"} as const;
  return (
    <div
      className={cn("grid", colsMap[cols], colsSm && ({"2":"sm:grid-cols-2","3":"sm:grid-cols-3"} as const)[String(colsSm) as "2"|"3"], colsLg && ({"3":"lg:grid-cols-3","4":"lg:grid-cols-4"} as const)[String(colsLg) as "3"|"4"], gapMap[gap], className)}
      {...props}
    />
  );
}
