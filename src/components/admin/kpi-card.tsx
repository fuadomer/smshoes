import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface KpiCardProps {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  className?: string;
}

export function KpiCard({ label, value, hint, icon, className }: KpiCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-5 shadow-sm",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-obsidian/45">
          {label}
        </p>
        {icon ? <span className="text-gold">{icon}</span> : null}
      </div>
      <p className="mt-3 text-2xl font-semibold text-obsidian">{value}</p>
      {hint ? <p className="mt-1 text-xs text-obsidian/45">{hint}</p> : null}
    </div>
  );
}
