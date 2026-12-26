import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SessionProvider } from "@/components/SessionProvider";
import { GlassDock } from "@/components/GlassDock";
import "./globals.css";

const jakarta = localFont({
  src: [
    {
      path: "./fonts/plus-jakarta-sans-normal.woff2",
      weight: "200 800",
      style: "normal",
    },
    {
      path: "./fonts/plus-jakarta-sans-italic.woff2",
      weight: "200 800",
      style: "italic",
    },
  ],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TEMAN · Ruang Tenang",
  description:
    "Prototipe pendamping AI ramah remaja tanpa login untuk cerita, belajar soal perundungan, dan mengakses bantuan cepat.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf6ed",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body className="min-h-dvh font-sans antialiased">
        <a
          href="#konten-utama"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-sm font-bold focus:text-white"
        >
          Lewati ke konten utama
        </a>
        <SessionProvider>
          {children}
          <GlassDock />
        </SessionProvider>
      </body>
    </html>
  );
}