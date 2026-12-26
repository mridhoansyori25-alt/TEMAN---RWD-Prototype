"use client";

import { usePathname } from "next/navigation";
import { BookOpen, HandHeart, Home, LogOut, MessageCircleHeart } from "lucide-react";
import { FloatingDock } from "./ui/floating-dock";
import { useSession } from "./SessionProvider";

export function GlassDock() {
  const pathname = usePathname();
  const { hasAcceptedPrivacy, sessionStarted } = useSession();
  if (["/chat", "/bantuan", "/akhiri"].includes(pathname)) return null;

  const items = [
    { title: "Beranda", href: "/", Icon: Home },
    { title: "Cerita", href: hasAcceptedPrivacy ? "/chat" : "/mulai", Icon: MessageCircleHeart },
    { title: "Materi", href: "/materi", Icon: BookOpen },
    { title: "Bantuan", href: "/bantuan", Icon: HandHeart },
  ];
  if (sessionStarted) items.push({ title: "Akhiri", href: "/akhiri", Icon: LogOut });

  return (
    <nav
      aria-label="Navigasi cepat TEMAN"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-end px-4 pb-[env(safe-area-inset-bottom,0px)]"
    >
      <FloatingDock
        key={pathname}
        desktopClassName="pointer-events-auto"
        mobileClassName="pointer-events-auto"
        items={items.map(({ title, href, Icon }) => ({
          title,
          href,
          icon: <Icon aria-hidden="true" className="h-full w-full text-current" />,
        }))}
      />
    </nav>
  );
}
