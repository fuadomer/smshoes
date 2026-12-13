import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "rose";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-gold text-obsidian hover:bg-gold-hover focus-visible:ring-gold/40",
  secondary:
    "border border-border bg-card text-obsidian hover:border-gold/40 focus-visible:ring-obsidian/10",
  ghost:
    "bg-transparent text-obsidian hover:bg-obsidian/5 focus-visible:ring-obsidian/10",
  rose: "bg-rose text-white hover:bg-rose/90 focus-visible:ring-rose/30",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({
  className,
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
