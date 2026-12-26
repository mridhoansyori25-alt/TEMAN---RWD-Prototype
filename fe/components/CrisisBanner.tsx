"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, HandHeart, ShieldAlert, ShieldCheck } from "lucide-react";

interface CrisisBannerProps {
  onOpenHelp: () => void;
  onConfirmSafe: () => void;
}

const EMERGENCY_PHRASE = "Aku merasa terancam. Tolong temani aku sekarang.";

export function CrisisBanner({
  onOpenHelp,
  onConfirmSafe,
}: CrisisBannerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(EMERGENCY_PHRASE);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      role="alert"
      aria-live="assertive"
      className="rounded-[24px] border-2 border-[#e8bdc2] bg-white p-5 shadow-[0_12px_28px_rgba(180,62,71,0.1)] sm:p-6"
    >
      <div className="flex items-start gap-3.5">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fdf2f3] text-[#b43e47]">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold tracking-wide text-[#b43e47] uppercase">
            Bantuan segera · AI dijeda
          </p>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight text-ink sm:text-xl">
            Cari tempat yang lebih aman dulu
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
            Jika memungkinkan, pindah ke tempat ramai atau dekati orang dewasa
            yang kamu percaya (wali, guru, atau petugas terdekat). Kamu tidak
            perlu mengulang cerita di sini.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-[#fdf2f3] p-3.5 sm:p-4">
        <p className="text-xs font-bold text-[#962f37]">
          Kamu bisa langsung bilang atau kirim kalimat ini:
        </p>
        <p className="mt-1 text-base font-extrabold text-ink">
          “{EMERGENCY_PHRASE}”
        </p>
        <button
          type="button"
          onClick={handleCopy}
          className="mt-2.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-ink ring-1 ring-[#e8bdc2] transition hover:bg-[#fff9f9]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Kalimat tersalin</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Salin kalimat</span>
            </>
          )}
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <Link
          href="/bantuan"
          onClick={onOpenHelp}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[#b43e47] px-5 text-sm font-bold text-white transition hover:bg-[#962f37]"
        >
          <HandHeart className="h-4 w-4" aria-hidden="true" />
          <span>Lihat pilihan bantuan</span>
        </Link>

        <button
          type="button"
          onClick={onConfirmSafe}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#f7f4ee] px-4 text-xs font-bold text-primary-deep transition hover:bg-[#e7ded4]"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Aku sudah di tempat aman</span>
        </button>
      </div>

      <p className="mt-3 text-xs font-medium text-ink-muted">
        Simulasi prototipe · TEMAN tidak mengirim laporan otomatis ke pihak mana pun.
      </p>
    </section>
  );
}