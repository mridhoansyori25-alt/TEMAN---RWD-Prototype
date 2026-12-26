"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { STARTER_CARDS, type StarterCardItem } from "@/data/teman-content";
import { CardPose } from "./CardPose";
import { useSession } from "./SessionProvider";

const artwork = [
  { title: "Cerita tanpa nama", color: "#f9dacf", pose: "listen" },
  { title: "Susun kata untuk guru", color: "#fbe9bf", pose: "write" },
  { title: "Dampingi teman", color: "#e6dff5", pose: "wave" },
  { title: "Kenali perundungan", color: "#f6e0c8", pose: "read" },
] as const;

export function CardShuffle() {
  const [index, setIndex] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const pointerStart = useRef<number | null>(null);
  const router = useRouter();
  const { setDraft, hasAcceptedPrivacy } = useSession();
  const total = STARTER_CARDS.length;

  function go(next: number) {
    const row = strip.current;
    const card = row?.children[(next + total) % total] as HTMLElement | undefined;
    if (!row || !card) return;
    row.scrollTo({
      left: card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  function open(card: StarterCardItem) {
    if (card.target === "materi") return router.push("/materi");
    if (card.prefill) setDraft(card.prefill);
    router.push(hasAcceptedPrivacy ? "/chat" : "/mulai");
  }

  return (
    <section aria-labelledby="fitur" aria-roledescription="karusel"
      className="border-y border-black/5 bg-[#f2eee5] py-12 sm:py-20"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          go(index + (event.key === "ArrowRight" ? 1 : -1));
        }
      }}>
      <h2 id="fitur" className="mb-8 px-6 text-center text-balance text-[clamp(28px,4vw,54px)] leading-tight font-extrabold tracking-[-.036em]">
        Apa yang bisa <span className="inline-block">TEMAN bantu?</span>
      </h2>
      <div className="relative">
        <div ref={strip} className="feature-strip relative cursor-grab select-none active:cursor-grabbing"
          onScroll={(event) => {
            const row = event.currentTarget;
            const distance = row.scrollWidth - row.clientWidth;
            if (distance > 0) setIndex(Math.max(0, Math.min(total - 1, Math.round(row.scrollLeft / distance * (total - 1)))));
          }}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse" || e.button !== 0 || (e.target as Element).closest("button")) return;
            pointerStart.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onLostPointerCapture={() => { pointerStart.current = null; }}
          onPointerUp={(e) => {
            if (pointerStart.current === null) return;
            const delta = e.clientX - pointerStart.current;
            pointerStart.current = null;
            if (Math.abs(delta) > 40) go(index + (delta > 0 ? -1 : 1));
          }}>
          {STARTER_CARDS.map((card, i) => (
            <article key={card.id} style={{ background: artwork[i].color }}
              aria-label={`${i + 1} dari ${total}`} aria-roledescription="kartu fitur">
              <CardPose pose={artwork[i].pose} />
              <div className="flex h-full flex-col items-start justify-center">
                <span aria-hidden="true" className="mb-3 hidden text-sm font-bold tabular-nums md:block">0{i + 1} / 0{total}</span>
                <h3 className="text-[clamp(24px,2.6vw,36px)] leading-tight font-extrabold tracking-[-.04em]">{artwork[i].title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-primary-deep sm:text-base">{card.note}</p>
                <p className="mt-4 text-sm leading-relaxed font-semibold italic">{card.quote}</p>
                <button type="button" onClick={() => open(card)} onFocus={(event) => { if (event.target.matches(":focus-visible")) go(i); }}
                  className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-white hover:bg-primary-hover">
                  {card.actionLabel} <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
        <div className="feature-controls mt-6 flex items-center justify-center gap-5">
          <button type="button" aria-label="Fitur sebelumnya" className="grid size-12 place-items-center rounded-full border border-black/15 hover:bg-white" onClick={() => go(index - 1)}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <span aria-live="polite" aria-atomic="true" className="text-sm font-bold tabular-nums md:sr-only">
            0{index + 1} / 0{total}<span className="sr-only"> {artwork[index].title}</span>
          </span>
          <button type="button" aria-label="Fitur berikutnya" className="grid size-12 place-items-center rounded-full border border-black/15 hover:bg-white" onClick={() => go(index + 1)}>
            <ArrowRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
