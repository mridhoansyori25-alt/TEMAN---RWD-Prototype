"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  HandHeart,
  PencilLine,
  ShieldCheck,
} from "lucide-react";
import type { ChatMessage } from "./SessionProvider";
import { cn } from "@/lib/utils";

export function ChatMessageCard({
  message,
  onOpenHelp,
}: {
  message: ChatMessage;
  onOpenHelp: () => void;
}) {
  const [sourceOpen, setSourceOpen] = useState(false);
  const [editingDraft, setEditingDraft] = useState(false);
  const [customSentence, setCustomSentence] = useState(
    message.editableDraft ?? "",
  );
  const [copied, setCopied] = useState(false);

  const isUser = message.role === "user";

  const copySentence = async () => {
    try {
      await navigator.clipboard.writeText(customSentence);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-2",
        isUser ? "items-end" : "items-start",
      )}
    >
      <div
        className={cn(
          "max-w-[88%] rounded-[22px] px-4 py-3 text-[15px] leading-relaxed sm:max-w-[80%] sm:px-5 sm:py-3.5 sm:text-base",
          isUser
            ? "rounded-br-[6px] bg-[#fae9df] font-medium text-primary-deep"
            : "card-surface rounded-bl-[6px] text-ink",
        )}
      >
        <p className="whitespace-pre-wrap">{message.text}</p>

        {message.privacyNote && (
          <p className="mt-2.5 flex items-center gap-1.5 border-t border-line pt-2 text-xs font-semibold text-ink-muted">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{message.privacyNote}</span>
          </p>
        )}

        {message.noSourceNote && (
          <p className="mt-2.5 border-t border-line pt-2 text-xs font-semibold text-ink-muted">
            Catatan: daftar kontak & jadwal resmi belum terverifikasi pada prototipe ini.
          </p>
        )}
      </div>

      {/* Kartu kalimat pembuka yang bisa disunting (alurnya "Bantu aku bicara") */}
      {message.editableDraft && (
        <div className="card-surface w-full max-w-[92%] rounded-[22px] p-4 sm:max-w-[82%] sm:p-5">
          <p className="text-xs font-bold tracking-wide text-primary-deep uppercase">
            Contoh kalimat (bebas kamu ubah)
          </p>

          {editingDraft ? (
            <textarea
              value={customSentence}
              onChange={(e) => setCustomSentence(e.target.value)}
              rows={3}
              aria-label="Sunting contoh kalimat pembuka"
              className="mt-2.5 w-full resize-none rounded-2xl border border-primary bg-[#f7f4ee] p-3 text-sm leading-relaxed font-semibold text-ink"
            />
          ) : (
            <p className="mt-2 rounded-2xl bg-[#f7f4ee] p-3.5 text-sm leading-relaxed font-bold text-primary-deep sm:text-[15px]">
              “{customSentence}”
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setEditingDraft((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary-tint px-4 text-xs font-bold text-primary-deep transition hover:bg-[#e7ded4]"
            >
              <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{editingDraft ? "Selesai ubah" : "Ubah kalimat"}</span>
            </button>
            <button
              type="button"
              onClick={copySentence}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-ink ring-1 ring-line transition hover:bg-[#f7f4ee]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Aksi 1 klik bantuan saat F3 Cek situasi */}
      {message.safetyCheckPrompt && (
        <Link
          href="/bantuan"
          onClick={onOpenHelp}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#fdf2f3] px-5 text-sm font-bold text-[#b43e47] ring-1 ring-[#e8bdc2] transition hover:bg-[#fae2e4]"
        >
          <HandHeart className="h-4 w-4" aria-hidden="true" />
          <span>Aku butuh bantuan sekarang</span>
        </Link>
      )}

      {/* Sumber kutipan yang bisa dibuka-tutup (PRD F12) */}
      {message.source && (
        <div className="w-full max-w-[92%] sm:max-w-[82%]">
          <button
            type="button"
            aria-expanded={sourceOpen}
            onClick={() => setSourceOpen((v) => !v)}
            className="glass-pill inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-xs font-bold text-primary-deep transition hover:bg-white"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{sourceOpen ? "Tutup sumber" : "Lihat sumber"}</span>
            {sourceOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          {sourceOpen && (
            <div className="card-surface mt-2 rounded-2xl p-4 text-xs leading-relaxed text-ink-muted">
              <p className="font-extrabold text-primary-deep">
                {message.source.title} · {message.source.section}
              </p>
              <p className="mt-1.5 italic">“{message.source.quote}”</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}