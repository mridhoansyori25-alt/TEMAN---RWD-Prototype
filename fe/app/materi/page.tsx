"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  BookOpen,
  HandHeart,
  MessageCircleHeart,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { MATERI_TOPICS, type MateriTopic } from "@/data/teman-content";
import { LightRays } from "@/components/LightRays";
import { TopBar } from "@/components/TopBar";
import { useSession } from "@/components/SessionProvider";
import { cn } from "@/lib/utils";

export default function MateriPage() {
  const [activeId, setActiveId] = useState<MateriTopic["id"]>("sosial");
  const { hasAcceptedPrivacy } = useSession();
  const topic =
    MATERI_TOPICS.find((t) => t.id === activeId) ?? MATERI_TOPICS[0];

  return (
    <div className="canvas-calm-read relative min-h-dvh overflow-x-clip">
      <LightRays intensity="quiet" count={5} />
      <TopBar backHref="/" />

      <main id="konten-utama" className="relative z-10 mx-auto max-w-4xl px-4 pt-7 pb-32 sm:px-6 sm:pt-11"
      >
        <div className="max-w-2xl">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Pelajari perundungan
          </h1>
          <p className="mt-2 text-sm font-medium text-ink-muted sm:text-base">
            Baca panduan singkat tanpa memulai percakapan dengan AI.
          </p>
        </div>

        {/* Filter pil kaca 4 topik */}
        <div
          role="tablist"
          aria-label="Pilih topik perundungan"
          className="glass-pill mt-6 inline-grid w-full max-w-lg grid-cols-4 gap-1 rounded-full p-1.5"
        >
          {MATERI_TOPICS.map((item) => {
            const isSelected = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={isSelected}
                aria-controls={`panel-${item.id}`}
                onClick={() => setActiveId(item.id)}
                className={cn(
                  "relative min-h-[44px] rounded-full px-2 text-sm font-bold transition-colors",
                  isSelected
                    ? "text-white"
                    : "text-primary-deep hover:bg-white/65",
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="materi-active-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-primary-deep shadow-xs"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Kartu materi bacaan utama */}
        <article
          id={`panel-${topic.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${topic.id}`}
          className="card-surface mt-6 rounded-[28px] p-5 sm:p-8"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-9">
            <div className="flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-tint px-3 py-1 text-xs font-bold text-primary-deep">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Topik {topic.label}</span>
                </span>
                <h2 className="mt-3.5 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                  {topic.headline}
                </h2>
                <blockquote className="mt-4 rounded-2xl bg-[#f7f4ee] p-4 text-base leading-relaxed font-bold text-primary-deep sm:text-lg">
                  {topic.exampleQuote}
                </blockquote>
                <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
                  {topic.explanation}
                </p>
              </div>

              <p className="mt-6 border-t border-line pt-4 text-xs font-semibold text-ink-muted">
                {topic.sourceLabel}
              </p>
            </div>

            <div className="flex flex-col gap-4">
              <div className="rounded-2xl border border-line bg-[#f7f4ee] p-4 sm:p-5">
                <div className="flex items-center gap-2.5 text-primary-deep">
                  <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-extrabold sm:text-base">
                    Kalau kamu mengalaminya
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {topic.forVictim}
                </p>
              </div>

              <div className="rounded-2xl border border-line bg-[#f7f4ee] p-4 sm:p-5">
                <div className="flex items-center gap-2.5 text-primary-deep">
                  <UsersRound className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-extrabold sm:text-base">
                    Kalau kamu melihat teman mengalaminya
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {topic.forWitness}
                </p>
              </div>

              <div className="mt-auto flex flex-wrap gap-2.5 pt-2">
                <Link
                  href={hasAcceptedPrivacy ? "/chat" : "/mulai"}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-white transition hover:bg-primary-hover"
                >
                  <MessageCircleHeart className="h-4 w-4" aria-hidden="true" />
                  <span>Mulai cerita</span>
                </Link>
                <Link
                  href="/bantuan"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#fdf2f3] px-5 text-sm font-bold text-[#b43e47] ring-1 ring-[#e8bdc2] transition hover:bg-[#fae2e4]"
                >
                  <HandHeart className="h-4 w-4" aria-hidden="true" />
                  <span>Cari bantuan</span>
                </Link>
              </div>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}