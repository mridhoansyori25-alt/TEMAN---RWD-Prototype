"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useSession } from "./SessionProvider";

interface MascotEnggangProps {
  variant?: "hero" | "listening";
  size?: number;
  className?: string;
  interactive?: boolean;
  priority?: boolean;
}

const gestures = ["wave", "tilt", "hop", "nod"] as const;
type Gesture = (typeof gestures)[number] | "rest";

// Each source layer shares the rig's 512px coordinate system.
export function EnggangLayer({ name, priority = false }: { name: string; priority?: boolean }) {
  return (
    <img
      className={`enggang-layer ${name}`}
      src={`/mascot/layers/layer-${name}.png`}
      width={512} height={512} alt="" draggable={false}
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}

export function MascotEnggang({
  variant = "hero", size = 220, className, interactive = false, priority = false,
}: MascotEnggangProps) {
  const { openingReplayCount } = useSession();
  const [gesture, setGesture] = useState<Gesture>("rest");
  const next = useRef<() => void>(() => {});

  useEffect(() => {
    if (variant !== "hero") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cursor = 0;
    let end: ReturnType<typeof setTimeout>;
    let idle: ReturnType<typeof setTimeout>;

    const perform = () => {
      clearTimeout(idle);
      clearTimeout(end);
      if (reduce.matches || document.hidden) {
        setGesture("rest");
        return;
      }
      const pose = gestures[cursor++ % gestures.length];
      setGesture(pose);
      end = setTimeout(() => setGesture("rest"), pose === "wave" ? 1780 : 1420);
      idle = setTimeout(perform, pose === "wave" ? 4900 : 4150);
    };
    next.current = perform;
    perform();
    document.addEventListener("visibilitychange", perform);
    reduce.addEventListener("change", perform);
    return () => {
      clearTimeout(idle);
      clearTimeout(end);
      document.removeEventListener("visibilitychange", perform);
      reduce.removeEventListener("change", perform);
    };
  }, [variant, openingReplayCount]);

  if (variant === "listening") {
    return (
      <div className={cn("relative inline-flex items-center justify-center select-none", className)}
        style={{ width: size, height: size }}>
        <img src="/mascot/transparent/clay-03-listening.png"
          alt="Maskot Baby Enggang TEMAN sedang siap mendengarkan"
          width={size} height={size} decoding="async"
          className="h-full w-full object-contain drop-shadow-[0_12px_18px_rgba(69,45,29,0.14)]" />
      </div>
    );
  }

  return (
    <div
      className={cn("enggang relative inline-flex select-none", interactive && "cursor-pointer", className)}
      style={{ width: size, height: size }}
      data-gesture={gesture}
      onMouseEnter={() => { if (interactive && gesture === "rest") next.current(); }}
      onClick={() => { if (interactive) next.current(); }}
      role={interactive ? "button" : "img"}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? "Baby Enggang. Ketuk untuk melihat gerakan lain." : "Baby Enggang"}
      onKeyDown={(e) => {
        if (interactive && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          next.current();
        }
      }}
    >
      <span className="enggang-shadow" aria-hidden="true" />
      <div className="enggang-pose" aria-hidden="true">
        <div className="mascot-breathe relative h-full w-full">
          <EnggangLayer name="tail" />
          <EnggangLayer name="wing-right-rest" />
          <EnggangLayer name="wing-right-out" />
          <EnggangLayer name="body-core" priority={priority} />
          <EnggangLayer name="eyes-happy" />
          <EnggangLayer name="eyes-blink" />
          <EnggangLayer name="wing-left-rest" />
          <EnggangLayer name="wing-left-wave" />
        </div>
      </div>
    </div>
  );
}
