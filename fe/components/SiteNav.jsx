"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "./SessionProvider";
import PillNav from "./PillNav";
import "./SiteNav.css";

// FR Medpro's pill animation, with TEMAN's session-aware routes.
export default function SiteNav() {
  const activeHref = usePathname();
  const { hasAcceptedPrivacy } = useSession();
  const items = [
    { label: "Beranda", href: "/" },
    { label: "Cerita", href: hasAcceptedPrivacy ? "/chat" : "/mulai" },
    { label: "Materi", href: "/materi" },
  ];

  return (
    <div className="site-nav">
      <PillNav
        ariaLabel="Navigasi utama"
        openMenuLabel="Buka menu"
        closeMenuLabel="Tutup menu"
        linkComponent={Link}
        items={items}
        activeHref={activeHref}
        intro={false}
        itemStyle="flat"
        hoverEffect="glide"
        indicator="pill"
        theme="light"
        surface="glass"
        highlightColor="linear-gradient(155deg, #f3ff89e6, var(--lime))"
        highlightTextColor="#07110e"
        style={{
          "--pn-edge": "transparent",
          "--pn-rim": "transparent",
          "--pn-text": "var(--ink-primary)",
          "--pn-ring": "#aa342d",
          "--pn-pill-shadow": "inset 0 1px 1px #ffffffcf, 0 2px 5px #57440820",
        }}
      />
    </div>
  );
}
