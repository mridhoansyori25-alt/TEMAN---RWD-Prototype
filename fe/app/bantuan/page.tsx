"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  LogOut,
  MessagesSquare,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { HELP_ACTIONS } from "@/data/teman-content";
import { TopBar } from "@/components/TopBar";
import { useSession } from "@/components/SessionProvider";

const ICON_MAP = {
  "tempat-aman": ShieldCheck,
  "minta-ditemani": MessagesSquare,
  "dukungan-manusia": UsersRound,
};

export default function BantuanPage() {
  const { cameFromChat, sessionStarted } = useSession();
  const [copied, setCopied] = useState(false);

  const starterPhrase =
    HELP_ACTIONS.find((item) => item.example)?.example ??
    "Aku lagi butuh bantuan. Bisa temani aku sebentar?";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(starterPhrase);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="canvas-safety min-h-dvh">
      <TopBar backHref={cameFromChat ? "/chat" : "/"} variant="help" />

      <main
        id="konten-utama"
        className="mx-auto max-w-xl px-4 pt-7 pb-16 sm:px-6 sm:pt-11"
      >
        <div className="text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Cari bantuan
          </h1>
          <p className="mt-2.5 text-sm font-medium text-ink-muted sm:text-base">
            Kamu bisa minta ditemani tanpa harus menceritakan semuanya sekaligus.
          </p>
        </div>

        <section
          aria-label="Langkah bantuan lokal tanpa AI"
          className="card-surface mt-7 divide-y divide-line rounded-[28px] p-5 sm:p-7"
        >
          {HELP_ACTIONS.map((item) => {
            const Icon =
              ICON_MAP[item.id as keyof typeof ICON_MAP] ?? ShieldCheck;
            return (
              <div
                key={item.id}
                className="py-5 first:pt-1 last:pb-1"
              >
                <div className="flex items-start gap-4">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary-deep">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-bold text-ink">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                      {item.detail}
                    </p>
                  </div>
                </div>

                {item.example && (
                  <div className="mt-4 rounded-2xl bg-primary-tint p-4">
                    <p className="text-base font-bold text-primary-deep">
                      “{item.example}”
                    </p>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-primary-deep shadow-xs transition hover:bg-[#f7f4ee]"
                    >
                      {copied ? (
                        <>
                          <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                          <span>Kalimat tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" aria-hidden="true" />
                          <span>Salin kalimat pembuka</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        <p className="mt-4 rounded-2xl border border-line bg-white/80 px-4 py-3 text-center text-xs leading-relaxed font-medium text-ink-muted">
          Halaman ini bekerja lokal meski layanan AI mati. Membuka kontak luar
          tidak mengirimkan isi percakapanmu di TEMAN.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <Link
            href={cameFromChat ? "/chat" : "/"}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-white transition hover:bg-primary-hover"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>
              {cameFromChat ? "Kembali ke percakapan" : "Kembali ke beranda"}
            </span>
          </Link>

          {sessionStarted && (
            <Link
              href="/akhiri"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[#b43e47] ring-1 ring-[#e8bdc2] transition hover:bg-[#fdf2f3]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Akhiri dan hapus sesi</span>
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}