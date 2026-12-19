"use client";

import { cn } from "@/lib/utils";
import type { LogoBgStyle } from "@/types";

export function BrandLogo({
  logoBgStyle = "obsidian",
  logoCustomBg = "#0A0A0C",
  size = "md",
  className,
}: {
  logoBgStyle?: LogoBgStyle;
  logoCustomBg?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClasses =
    size === "lg"
      ? "h-16 w-auto"
      : size === "sm"
      ? "h-9 w-auto"
      : "h-10 w-auto md:h-11";

  if (logoBgStyle === "transparent") {
    return (
      <img
        src="/smshoes.png"
        alt="SM SHOES"
        className={cn(
          sizeClasses,
          "object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-transform duration-300 hover:scale-105",
          className
        )}
      />
    );
  }

  const containerStyle =
    logoBgStyle === "custom"
      ? { backgroundColor: logoCustomBg || "#0A0A0C" }
      : undefined;

  const containerClass =
    logoBgStyle === "glass"
      ? "border border-white/40 bg-white/10 shadow-lg backdrop-blur-md"
      : logoBgStyle === "white"
      ? "border-2 border-[#D4AF37] bg-white shadow-md shadow-[#D4AF37]/25"
      : logoBgStyle === "custom"
      ? "border border-[#D4AF37]/50 shadow-md"
      : "border border-[#D4AF37]/60 bg-[#0A0A0C] shadow-md";

  return (
    <div
      style={containerStyle}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl px-2.5 py-1.5 transition-transform duration-300 hover:scale-[1.02]",
        containerClass,
        className
      )}
    >
      <img
        src="/smshoes.png"
        alt="SM SHOES"
        className={cn(sizeClasses, "object-contain")}
      />
    </div>
  );
}
