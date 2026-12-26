"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, EyeOff, Timer, Trash2 } from "lucide-react";
import { LightRays } from "@/components/LightRays";
import { TopBar } from "@/components/TopBar";
import { useSession } from "@/components/SessionProvider";

const PRIVACY_POINTS = [
  {
    icon: EyeOff,
    title: "Jaga identitasmu",
    body: "Tidak perlu menulis nama, sekolah, alamat, atau nomor kontak. TEMAN memeriksa dan menyamarkan identitas sebelum penyedia AI menerimanya.",
  },
  {
    icon: Timer,
    title: "Sesi sementara 30 menit",
    body: "Percakapan hanya disimpan sementara di memori selama sesi aktif dan berakhir setelah 30 menit tanpa aktivitas (ada pengingat 2 menit sebelumnya).",
  },
  {
    icon: Trash2,
    title: "Batas penghapusan",
    body: "Menghapus sesi membersihkan seluruh layar di TEMAN, tetapi tidak menjamin data yang sudah sempat diproses layanan AI luar ikut terhapus.",
  },
];

export default function MulaiPage() {
  const router = useRouter();
  const { acceptPrivacy } = useSession();

  const handleContinue = () => {
    acceptPrivacy();
    router.push("/chat");
  };

  return (
    <div className="canvas-calm-read relative min-h-dvh overflow-x-clip">
      <LightRays intensity="quiet" count={5} />
      <TopBar backHref="/" />

      <main id="konten-utama" className="relative z-10 mx-auto max-w-xl px-4 pt-8 pb-32 sm:px-6 sm:pt-12"
      >
        <div className="text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Sebelum kamu cerita
          </h1>
          <p className="mt-2.5 text-sm font-medium text-ink-muted sm:text-base">
            Gunakan cerita fiktif selama uji coba prototipe ini.
          </p>
        </div>

        <section
          aria-label="Ringkasan privasi dan masa sesi"
          className="card-surface mt-7 divide-y divide-line rounded-[28px] p-5 sm:p-7"
        >
          {PRIVACY_POINTS.map((point) => {
            const Icon = point.icon;
            return (
              <div
                key={point.title}
                className="flex items-start gap-4 py-4 first:pt-1 last:pb-1"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary-deep">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-ink">
                    {point.title}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    {point.body}
                  </p>
                </div>
              </div>
            );
          })}
        </section>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleContinue}
            className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-white shadow-[0_10px_24px_rgba(57,39,32,0.22)] transition hover:bg-primary-hover active:scale-[0.99]"
          >
            <span>Lanjut ke percakapan</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>

          <Link
            href="/materi"
            className="glass-pill inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-bold text-ink transition hover:bg-white"
          >
            <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Baca materi tanpa AI</span>
          </Link>
        </div>
      </main>
    </div>
  );
}