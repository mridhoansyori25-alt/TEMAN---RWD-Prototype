"use client";

import { X } from "lucide-react";

interface ThinkingPillProps {
  onCancel: () => void;
  label?: string;
}

const MATRIX_DELAYS = [
  0.0, 0.14, 0.28, 0.42, 0.56,
  0.12, 0.26, 0.4, 0.54, 0.68,
  0.24, 0.38, 0.52, 0.66, 0.8,
];

export function ThinkingPill({
  onCancel,
  label = "TEMAN sedang menyusun balasan...",
}: ThinkingPillProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="thinking-pill-3d flex w-full max-w-md items-center justify-between gap-3 rounded-[22px] px-4 py-2.5"
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <div
          aria-hidden="true"
          className="grid shrink-0 grid-cols-5 gap-[3px] rounded-xl bg-primary-tint p-2 shadow-inner"
        >
          {MATRIX_DELAYS.map((delay, idx) => (
            <span
              key={idx}
              className="dot-pulse h-[4px] w-[4px] rounded-full bg-primary"
              style={{ animationDelay: `${delay}s` }}
            />
          ))}
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-primary-deep">{label}</p>
          <p className="text-xs font-medium text-ink-muted">
            Kamu bisa batalkan kapan saja
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onCancel}
        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-primary-tint px-3.5 text-sm font-bold text-primary-deep transition hover:bg-[#e7ded4] active:scale-95"
      >
        <X className="h-4 w-4" aria-hidden="true" />
        <span>Batal</span>
      </button>
    </div>
  );
}