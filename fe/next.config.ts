import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the mobile dock and chat input usable in local previews.
  devIndicators: false,
  images: {
    unoptimized: true,
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
