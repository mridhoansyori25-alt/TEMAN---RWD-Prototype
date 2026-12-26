"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useSession } from "./SessionProvider";

// Document lifetime only. Refresh starts a new greeting, SPA back keeps the hero at rest.
let lastPlayed = -1;

export function LaunchOpening({ children }: { children: ReactNode }) {
  const { openingReplayCount } = useSession();
  const root = useRef<HTMLElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const finish = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const hero = root.current!;
    const button = skip.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const replay = openingReplayCount > 0;
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const followAnchor = location.hash && !replay && navigation?.type !== "reload";
    if (lastPlayed === openingReplayCount || reduce.matches || followAnchor) {
      lastPlayed = openingReplayCount;
      hero.dataset.intro = "done";
      return;
    }

    // Animate the real hero in place. The same bird, title and rays stay mounted.
    hero.dataset.intro = "pending";
    window.scrollTo({ top: 0, behavior: "instant" });
    const bird = hero.querySelector<HTMLElement>(".home-enggang")!;
    const title = hero.querySelector<HTMLElement>("h1")!;
    const subtitle = hero.querySelector<HTMLElement>("p")!;
    const cta = hero.querySelector<HTMLElement>("a")!;
    const note = hero.querySelector<HTMLElement>("p:last-of-type")!;
    const strokes = hero.querySelector<SVGElement>(".hello-strokes")!;
    const box = bird.getBoundingClientRect();
    const name = title.getBoundingClientRect();
    const line = subtitle.getBoundingClientRect();
    const height = window.innerHeight;
    const width = hero.clientWidth;
    const size = Math.min(height * .455, width * .78, 440);
    const startY = height * .435;
    const titleScale = Math.min(.76, height * .39 / name.width);
    const titleY = startY + size * .46 + name.height * titleScale / 2;
    const lineY = titleY + name.height * titleScale / 2 + 22;
    const offset = (rect: DOMRect, y: number) => y - rect.top - rect.height / 2;
    const start = offset(box, startY);
    const scale = size / box.width;
    const dx = width / 2 - box.left - box.width / 2;
    let finished = false;
    let timeline: gsap.core.Timeline;

    function complete() {
      if (finished) return;
      finished = true;
      lastPlayed = openingReplayCount;
      hero.dataset.intro = "done";
      if (document.activeElement === button) cta.focus({ preventScroll: true });
      button.hidden = true;
    }

    const ctx = gsap.context(() => {
      timeline = gsap.timeline({ paused: true, onComplete: complete });
      timeline
        .fromTo(bird,
          { x: dx, y: start + 26, scale: scale * .9, rotation: -5, opacity: 0 },
          { y: start, scale, rotation: 0, opacity: 1, duration: .52, ease: "back.out(1.35)" }, 0)
        .fromTo(title,
          { y: offset(name, titleY) + 12, scale: titleScale, opacity: 0 },
          { y: offset(name, titleY), opacity: 1, duration: .42, ease: "power2.out" }, .15)
        .fromTo(subtitle,
          { y: offset(line, lineY) + 10, scale: .82, opacity: 0 },
          { y: offset(line, lineY), opacity: 1, duration: .45, ease: "power2.out" }, .28)
        .from(strokes, { scale: .1, opacity: 0, transformOrigin: "0% 100%", duration: .35, ease: "back.out(2)" }, .36)
        .to([bird, title, subtitle], { x: 0, y: 0, scale: 1, duration: 1.16, ease: "power3.inOut" }, 1.16)
        .from([cta, note], { y: 18, autoAlpha: 0, duration: .54, stagger: .08, ease: "power2.out" }, 1.79)
        .to(button, { opacity: 0, duration: .22 }, 2.16)
        .set([bird, title, subtitle, cta, note, strokes], { clearProps: "transform,transformOrigin,opacity,visibility" });
    }, hero);

    const stop = () => { if (!finished) timeline.progress(1); };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Tab") stop();
    };
    finish.current = stop;
    const play = () => {
      if (finished) return;
      // Scroll restoration can run after hydration on a hard reload.
      window.scrollTo({ top: 0, behavior: "instant" });
      hero.dataset.intro = "playing";
      button.hidden = false;
      timeline.play(0);
    };
    const frame = requestAnimationFrame(play);
    window.addEventListener("keydown", key);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    window.addEventListener("resize", stop);
    reduce.addEventListener("change", stop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("resize", stop);
      reduce.removeEventListener("change", stop);
      ctx.revert();
    };
  }, [openingReplayCount]);

  return (
    <section ref={root} aria-labelledby="teman-title" className="home-hero" data-intro="pending">
      {children}
      <button ref={skip} type="button" hidden onClick={() => finish.current()}
        className="glass-pill fixed right-5 bottom-20 z-20 min-h-11 rounded-full px-5 text-sm font-semibold text-ink hover:bg-white md:bottom-6">
        Lewati
      </button>
    </section>
  );
}
