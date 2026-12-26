"use client";

import { useMemo, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

export interface LightRaysProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Ref to the root element. */
  ref?: React.Ref<HTMLDivElement>;
  /** Total number of animated rays. */
  count?: number;
  /** Base colour used for the gradients. */
  color?: string;
  /** Pixel radius applied to the blur filter. */
  blur?: number;
  /** Average seconds each ray takes to complete a cycle. */
  speed?: number;
  /** CSS length for the ray height. */
  length?: string;
}

type LightRay = {
  id: string;
  left: number;
  rotate: number;
  width: string;
  swing: number;
  delay: number;
  duration: number;
  intensity: number;
};

const createRays = (count: number, cycle: number): LightRay[] => {
  if (count <= 0) return [];

  return Array.from({ length: count }, (_, index) => {
    // Space the beams in pairs so the red highlights don't stack into one
    // opaque patch on small screens. Start mid-cycle, even during the intro.
    const position = (index + (index % 2 ? 0.2 : 0.55)) / count;
    const left = position * 92 - 10;
    const rotate = -14 - position * 23;
    const width = index % 2 ? "clamp(20px, 3.2vw, 64px)" : "clamp(44px, 8vw, 150px)";
    const swing = 6 + (index % 3) * 2;
    const duration = cycle * (0.84 + (index % 4) * 0.11);
    const delay = -duration * ((0.3 + index * 0.37) % 1);
    const intensity = index % 2 ? 0.88 : 0.66;

    return {
      id: `${index}-${Math.round(left * 10)}`,
      left,
      rotate,
      width,
      swing,
      delay,
      duration,
      intensity,
    };
  });
};

const Ray = ({
  left,
  rotate,
  width,
  swing,
  delay,
  duration,
  intensity,
}: LightRay) => {
  const reduced = useReducedMotion();
  return (
    <motion.div
      data-light-ray=""
      className="pointer-events-none absolute -top-12 left-[var(--ray-left)] h-[var(--light-rays-length)] w-[var(--ray-width)] origin-top -translate-x-1/2 blur-[min(2.5vw,var(--light-rays-blur))]"
      style={
        {
          "--ray-left": `${left}%`,
          "--ray-width": width,
          background: "linear-gradient(to bottom, var(--light-rays-color), transparent 88%)",
        } as CSSProperties
      }
      initial={{ rotate, opacity: intensity * 0.65 }}
      animate={reduced ? { rotate, opacity: intensity * 0.65, x: "0vw" } : {
        x: ["-3vw", "3vw", "-3vw"],
        opacity: [intensity * 0.36, intensity, intensity * 0.36],
        rotate: [rotate - swing, rotate + swing, rotate - swing],
      }}
      transition={reduced ? { duration: 0 } : {
        duration,
        repeat: Infinity,
        ease: "easeInOut",
        delay: delay,
      }}
    />
  );
};

export function LightRays({
  className,
  style,
  count = 7,
  color = "rgba(255, 255, 255, 0.72)",
  blur = 32,
  speed = 14,
  length = "82vh",
  ref,
  ...props
}: LightRaysProps) {
  const cycleDuration = Math.max(speed, 0.1);
  const rays = useMemo(() => createRays(count, cycleDuration), [count, cycleDuration]);

  return (
    <div
      ref={ref}
      className={cn(
        "pointer-events-none absolute inset-0 isolate overflow-hidden rounded-[inherit]",
        className,
      )}
      style={
        {
          "--light-rays-color": color,
          "--light-rays-blur": `${blur}px`,
          "--light-rays-length": length,
          ...style,
        } as CSSProperties
      }
      {...props}
    >
      <div className="absolute inset-x-0 top-0 h-[var(--light-rays-length)] overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={
            {
              background:
                "radial-gradient(ellipse 86% 76% at 32% 0%, #fff9ed 4%, #fff8f6a8 46%, transparent 95%)",
            } as CSSProperties
          }
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-70"
          style={
            {
              background:
                "radial-gradient(ellipse 60% 52% at 20% 0%, color-mix(in srgb, var(--light-rays-color) 26%, transparent), transparent 84%)",
            } as CSSProperties
          }
        />
        {rays.map((ray) => (
          <Ray key={ray.id} {...ray} />
        ))}
      </div>
    </div>
  );
}
