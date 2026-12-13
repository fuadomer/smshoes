"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Lightweight accessible modal shell — wire animations later as needed.
 */
export function Modal({ open, onClose, title, children, className }: ModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close dialog backdrop"
        className="absolute inset-0 bg-obsidian/50"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative z-10 w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-lg",
          className
        )}
      >
        {title ? (
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className="font-display text-2xl text-obsidian">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="text-sm font-medium text-obsidian/50 hover:text-obsidian"
            >
              Close
            </button>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}
