"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, Trash2 } from "lucide-react";
import { LightRays } from "@/components/LightRays";
import { TopBar } from "@/components/TopBar";
import { useSession } from "@/components/SessionProvider";

export default function AkhiriPage() {
  const router = useRouter();
  const { wipeSession } = useSession();
  const [erasing, setErasing] = useState(false);

  const handleErase = async () => {
    setErasing(true);
    await wipeSession();
  };

  return (
    <div className="canvas-calm-read relative min-h-dvh overflow-x-clip">
      <LightRays intensity="quiet" count={5} />
      <TopBar backHref="BACK" />

      <main id="konten-utama" className="relative z-10 mx-auto max-w-xl px-4 pt-8 pb-16 sm:px-6 sm:pt-12"
      >
        <div className="text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Akhiri sesi ini?
          </h1>
          <p className="mt-2.5 text-sm font-medium text-ink-muted sm:text-base">
            Kamu bisa kembali kalau masih belum selesai.
          </p>
        </div>

        <section
          aria-label="Penjelasan penghapusan sesi"
          className="card-surface mt-7 divide-y divide-line rounded-[28px] p-5 sm:p-7"
        >
          <div className="flex items-start gap-4 pb-5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fdf2f3] text-[#b43e47]">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                Yang akan dihapus
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                Semua pesan, draf yang belum dikirim, dan status sesi di TEMAN
                akan dibersihkan. Setelah dihapus, beranda kembali kosong.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 pt-5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary-deep">
              <LockKeyhole className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                Batas pada layanan lain
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                Penghapusan di TEMAN tidak menjamin data yang sempat diproses
                penyedia AI luar ikut terhapus dari sistem mereka.
              </p>
            </div>
          </div>
        </section>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            disabled={erasing}
            onClick={handleErase}
            className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#b43e47] px-6 text-base font-bold text-white shadow-[0_10px_22px_rgba(180,62,71,0.22)] transition hover:bg-[#962f37] disabled:opacity-60"
          >
            <Trash2 className="h-5 w-5" aria-hidden="true" />
            <span>{erasing ? "Menghapus sesi..." : "Hapus sesi"}</span>
          </button>

          <button
            type="button"
            disabled={erasing}
            onClick={() => router.back()}
            className="glass-pill inline-flex min-h-[50px] w-full items-center justify-center rounded-full px-6 text-sm font-bold text-ink transition hover:bg-white"
          >
            Kembali
          </button>
        </div>
      </main>
    </div>
  );
}