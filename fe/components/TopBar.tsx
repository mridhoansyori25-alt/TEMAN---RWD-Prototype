"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, HandHeart, ShieldAlert } from "lucide-react";
import SiteNav from "./SiteNav";
import { cn } from "@/lib/utils";

interface TopBarProps {
  backHref?: string;
  backLabel?: string;
  variant?: "default" | "chat" | "help" | "crisis";
  onOpenHelp?: () => void;
  rightSlot?: React.ReactNode;
  className?: string;
}

export function TemanMark() {
  return (
    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#252628] max-[345px]:hidden text-white shadow-xs">
      <svg width="22" height="22" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M5 15.5C5 9.2 10 4.5 16.5 4.5C23 4.5 28 9.2 28 15.5C28 21.8 23 26.5 16.5 26.5C14 26.5 11.9 25.9 10.1 24.9L4.5 27.5L6.2 21.1C5.4 19.5 5 17.6 5 15.5Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M11.2 17.2C13.2 20.3 19.4 20.6 21.8 16.6"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="12.2" cy="12.8" r="1.4" fill="currentColor" />
        <circle cx="20.6" cy="12.8" r="1.4" fill="currentColor" />
      </svg>
    </span>
  );
}

export function GlassHeader({
  children,
  className,
  simple = false,
}: {
  children: React.ReactNode;
  className?: string;
  simple?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      className={cn("fr-header", className)}
      data-simple={simple || undefined}
      data-scrolled={scrolled}
    >
      {children}
    </header>
  );
}

export function TopBar({
  backHref,
  backLabel = "Kembali",
  variant = "default",
  onOpenHelp,
  rightSlot,
  className,
}: TopBarProps) {
  const router = useRouter();

  return (
    <GlassHeader className={className} simple={variant === "help" || backHref === "BACK"}>
      <div className="relative z-10 flex min-w-0 items-center gap-2.5">
        {backHref ? (
          <button
            type="button"
            onClick={() => {
              if (backHref === "BACK") {
                router.back();
              } else {
                router.push(backHref);
              }
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/40 px-3.5 text-sm font-bold text-ink ring-1 ring-white/60 transition hover:bg-white/75"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{backLabel}</span>
          </button>
        ) : variant === "crisis" ? (
          <div className="flex items-center gap-2.5 pl-1">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#fdf2f3]/90 text-[#b43e47] ring-1 ring-[#e8bdc2]">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-extrabold text-ink">TEMAN</p>
              <p className="text-xs font-bold text-[#b43e47]">AI dijeda · Mode aman</p>
            </div>
          </div>
        ) : (
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full pr-2 pl-1 transition hover:opacity-90"
          >
            <TemanMark />
            <span className="flex flex-col leading-tight">
              <span className="text-base font-extrabold tracking-tight text-ink">
                TEMAN
              </span>
              <span className="text-[11px] font-bold text-ink-muted">
                Prototipe
              </span>
            </span>
          </Link>
        )}
      </div>

      {variant !== "help" && backHref !== "BACK" && <SiteNav />}
      <div className="flex shrink-0 items-center gap-2">
        {rightSlot}

        {variant === "help" ? (
          <span className="inline-flex min-h-[38px] items-center rounded-full bg-primary-tint/90 px-3.5 text-xs font-bold text-primary-deep ring-1 ring-white/70">
            Tanpa AI · Aktif lokal
          </span>
        ) : (
          <Link
            href="/bantuan"
            onClick={onOpenHelp}
            className="glass"
          >
            <HandHeart className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Bantuan</span>
          </Link>
        )}
      </div>
    </GlassHeader>
  );
}
