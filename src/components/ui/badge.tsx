import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

type BadgeVariant = "gold" | "rose" | "obsidian" | "muted";

const variants: Record<BadgeVariant, string> = {
  gold: "bg-gold-light text-obsidian",
  rose: "bg-rose-soft text-rose",
  obsidian: "bg-obsidian text-pearl",
  muted: "bg-slate text-obsidian/70",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  className,
  variant = "gold",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
