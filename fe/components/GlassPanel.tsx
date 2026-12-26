import type { ReactNode } from "react";
import GlassSurface from "./GlassSurface";
import styles from "./GlassPanel.module.css";

type GlassPanelProps = {
  children?: ReactNode;
  tone?: "light" | "pine" | "clear";
  radius?: number;
  refract?: boolean;
};

export function GlassPanel({
  children,
  tone = "light",
  radius = 24,
  refract = false,
}: GlassPanelProps) {
  return (
    <GlassSurface
      width="100%"
      height="100%"
      borderRadius={radius}
      className={`${styles.panel} ${styles[tone]}`}
      refraction={refract}
      backgroundOpacity={tone === "light" ? 0.24 : 0.04}
      saturation={1.12}
      blur={5}
      displace={3}
      distortionScale={-48}
      greenOffset={3}
      blueOffset={6}
    >
      {children}
    </GlassSurface>
  );
}

// Keep controls and keyboard focus outlines outside the clipped glass layer.
export function GlassBackdrop({ radius }: { radius: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <GlassPanel radius={radius} />
    </div>
  );
}
