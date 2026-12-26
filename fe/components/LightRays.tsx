"use client";

import { LightRays as MagicLightRays, type LightRaysProps } from "@/components/ui/light-rays";
import { cn } from "@/lib/utils";

interface TemanLightRaysProps extends LightRaysProps {
  intensity?: "quiet" | "hero";
}

// The hue stays consistent with Enggang. Lower the light behind longer text.
const redOpacity = { quiet: 0.16, hero: 0.79 };

export function LightRays({
  className,
  intensity = "hero",
  count,
  color,
  blur,
  speed,
  length,
  ...props
}: TemanLightRaysProps) {
  const hero = intensity === "hero";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden select-none",
        className,
      )}
    >
      <MagicLightRays
        count={count ?? (hero ? 9 : 5)}
        color={color ?? `rgb(238 67 57 / ${redOpacity[intensity]})`}
        blur={blur ?? (hero ? 9 : 11)}
        speed={speed ?? (hero ? 5.25 : 9)}
        length={length ?? (hero ? "min(112svh, 1140px)" : "min(96svh, 940px)")}
        {...props}
      />
    </div>
  );
}
