"use client";

import Link from "next/link";
import { MessageCircleHeart, RotateCcw } from "lucide-react";
import { LaunchOpening } from "@/components/LaunchOpening";
import { LightRays } from "@/components/LightRays";
import { MascotEnggang } from "@/components/MascotEnggang";
import { CardShuffle } from "@/components/CardShuffle";
import { TopBar } from "@/components/TopBar";
import { useSession } from "@/components/SessionProvider";
import "./home.css";

export default function HomePage() {
  const { hasAcceptedPrivacy, triggerOpeningReplay } = useSession();
  return (
    <div className="canvas-warm relative min-h-dvh overflow-x-clip">
      <LightRays intensity="hero" />
      <TopBar />
      <main id="konten-utama" className="relative z-10">
        <LaunchOpening>
          <div className="home-signature">
            <div className="home-enggang">
              <MascotEnggang variant="hero" interactive priority size={256} className="!size-full rounded-full" />
              <svg className="hello-strokes" viewBox="0 0 59 63" fill="none" aria-hidden="true">
                <path d="M7 24Q10 13 16 5M22 36Q34 25 48 20M30 52Q43 51 53 56"
                  stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
              </svg>
            </div>
            <h1 id="teman-title">Teman</h1>
          </div>
          <p className="mt-6 text-balance text-xl font-bold tracking-tight sm:text-[clamp(22px,2.1vw,32px)]">
            Ruang tenang buat cerita.
          </p>
          <Link href={hasAcceptedPrivacy ? "/chat" : "/mulai"}
            className="mt-6 inline-flex min-h-14 items-center justify-center gap-2.5 rounded-full bg-[#bc352b] px-8 text-base font-bold text-white shadow-[0_5px_14px_#ae281620,inset_0_1px_1px_#ffffff50] transition hover:-translate-y-0.5 hover:bg-[#a72b23] active:scale-[0.98]">
            <MessageCircleHeart size={21} aria-hidden="true" />
            {hasAcceptedPrivacy ? "Lanjut cerita" : "Mulai cerita"}
          </Link>
          <p className="mt-3 text-sm font-medium text-ink-muted">Chat dengan AI tanpa akun</p>
        </LaunchOpening>
        <CardShuffle />
      </main>

      <footer className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-6 pt-10 pb-32 md:pt-24 text-center text-sm leading-relaxed text-ink-muted">
        <p className="font-extrabold tracking-tight text-ink">TEMAN · Prototipe</p>
        <p className="mt-2 max-w-[52ch] text-balance">
          Gunakan cerita fiktif saat mencoba. TEMAN adalah pendamping AI,
          bukan psikolog, dan tidak mengirim laporan otomatis.
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 font-bold text-ink">
          <Link className="inline-flex min-h-11 items-center hover:underline" href="/materi">Materi</Link>
          <Link className="inline-flex min-h-11 items-center hover:underline" href="/bantuan">Bantuan</Link>
          <button type="button" onClick={triggerOpeningReplay}
            className="inline-flex min-h-11 items-center gap-1.5 hover:underline motion-reduce:hidden">
            <RotateCcw size={14} aria-hidden="true" /> Putar sapaan
          </button>
        </div>
      </footer>
    </div>
  );
}
