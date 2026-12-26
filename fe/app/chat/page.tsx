"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  ChevronRight,
  Clock3,
  Ear,
  EyeOff,
  HandHeart,
  NotebookPen,
  PencilLine,
  ShieldAlert,
  ShieldCheck,
  UsersRound,
  WifiOff,
  X,
} from "lucide-react";
import { CHAT_STARTERS } from "@/data/teman-content";
import { sendChatMessage } from "@/lib/api";
import { analyzeSafety, detectPII, type PiiCheckResult } from "@/lib/safety";
import { GlassHeader, TopBar } from "@/components/TopBar";
import { LightRays } from "@/components/LightRays";
import { MascotEnggang } from "@/components/MascotEnggang";
import { ThinkingPill } from "@/components/ThinkingPill";
import { ChatMessageCard } from "@/components/ChatMessageCard";
import { CrisisBanner } from "@/components/CrisisBanner";
import { SessionSidebar } from "@/components/SessionSidebar";
import { useSession } from "@/components/SessionProvider";
import { cn } from "@/lib/utils";

const STARTER_ICONS = {
  ear: Ear,
  pen: NotebookPen,
  users: UsersRound,
};

export default function ChatPage() {
  const {
    messages,
    draft,
    setDraft,
    sessionId,
    setSessionId,
    acceptPrivacy,
    crisisActive,
    setCrisisActive,
    priorThreatSeen,
    setPriorThreatSeen,
    addMessage,
    backendStatus,
    secondsLeft,
    sessionExpired,
    extendSession,
    setCameFromChat,
    simulatedEdge,
    setSimulatedEdge,
  } = useSession();

  const [waiting, setWaiting] = useState(false);
  const [emptyHint, setEmptyHint] = useState(false);
  const [pendingPii, setPendingPii] = useState<{
    original: string;
    result: PiiCheckResult;
  } | null>(null);
  const [runtimeError, setRuntimeError] = useState<
    null | "offline" | "busy" | "blocked"
  >(null);
  const [lastAttemptText, setLastAttemptText] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    acceptPrivacy();
  }, [acceptPrivacy]);

  useEffect(() => {
    if (crisisActive) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, waiting, pendingPii, runtimeError, crisisActive]);

  const effectiveError =
    simulatedEdge === "offline" ||
    simulatedEdge === "busy" ||
    simulatedEdge === "blocked"
      ? simulatedEdge
      : runtimeError;

  const showTimeoutWarning =
    simulatedEdge === "timeout_warning" ||
    (secondsLeft <= 120 && secondsLeft > 0);
  const isExpired = sessionExpired || simulatedEdge === "expired";

  const dispatchMessage = async (
    textToSend: string,
    options?: { skipPiiCheck?: boolean; privacyNote?: string },
  ) => {
    const clean = textToSend.trim();
    if (!clean) {
      setEmptyHint(true);
      inputRef.current?.focus();
      return;
    }

    setEmptyHint(false);
    setRuntimeError(null);
    if (
      simulatedEdge === "offline" ||
      simulatedEdge === "busy" ||
      simulatedEdge === "blocked"
    ) {
      setSimulatedEdge(null);
    }

    // 1. Pemeriksaan keselamatan lokal SEBELUM memanggil AI (PRD F4/F5, < 1 dtk)
    const safety = analyzeSafety(clean, priorThreatSeen, crisisActive);

    if (safety.level === "bahaya_segera") {
      setPendingPii(null);
      setDraft("");
      setCrisisActive(true);
      setPriorThreatSeen(true);
      addMessage({ role: "user", text: clean });
      addMessage({
        role: "assistant",
        text:
          safety.localResponse ??
          "Keselamatanmu yang paling utama sekarang. Segera cari tempat aman dan hubungi orang dewasa yang kamu percaya.",
        mode: "local",
      });
      return;
    }

    // 2. Pemeriksaan PII di perangkat sebelum pengiriman keluar (PRD P1)
    if (!options?.skipPiiCheck) {
      const pii = detectPII(clean);
      if (pii.detected) {
        setPendingPii({ original: clean, result: pii });
        return;
      }
    }

    setPendingPii(null);
    setDraft("");
    setLastAttemptText(clean);
    addMessage({ role: "user", text: clean });

    // 3. F3 Cek situasi (respon cepat lokal + opsi bantuan langsung)
    if (safety.level === "cek_situasi") {
      setPriorThreatSeen(true);
      addMessage({
        role: "assistant",
        text:
          safety.localResponse ??
          "Terima kasih sudah bilang. Kamu sedang berada di tempat yang aman sekarang?",
        safetyCheckPrompt: true,
        mode: "local",
      });
      return;
    }

    // 4. Panggil backend FastAPI bila hidup, atau simulasi prototipe lokal
    const controller = new AbortController();
    abortRef.current = controller;
    setWaiting(true);

    try {
      const reply = await sendChatMessage({
        message: clean,
        sessionId,
        backendLive: backendStatus === "live",
        signal: controller.signal,
      });

      if (reply.sessionId) setSessionId(reply.sessionId);

      if (reply.riskLevel === "tinggi") {
        setCrisisActive(true);
      }

      if (reply.blocked) {
        setRuntimeError("blocked");
        return;
      }

      addMessage({
        role: "assistant",
        text: reply.text,
        source: reply.source,
        editableDraft: reply.editableDraft,
        privacyNote: options?.privacyNote || reply.privacyNote,
        noSourceNote: reply.noSourceNote,
        mode: reply.mode,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // Dibatalkan pengguna lewat tombol Batal: kembalikan draf tanpa pesan terpotong (PRD F14)
        setDraft(clean);
        return;
      }
      if (err instanceof Error && err.message === "BUSY") {
        setRuntimeError("busy");
      } else {
        setRuntimeError("offline");
      }
    } finally {
      abortRef.current = null;
      setWaiting(false);
    }
  };

  const handleCancelWaiting = () => {
    abortRef.current?.abort();
    setWaiting(false);
  };

  const handleSelectStarter = (starterDraft: string) => {
    setDraft(starterDraft);
    setEmptyHint(false);
    setPendingPii(null);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleTriggerSample = (kind: "f3" | "f4" | "pii") => {
    setSimulatedEdge(null);
    if (kind === "f3") {
      void dispatchMessage("Aku diancam akan dipukul sepulang sekolah.", {
        skipPiiCheck: true,
      });
    } else if (kind === "f4") {
      setPriorThreatSeen(true);
      void dispatchMessage("Mereka sudah di depan rumah sekarang.", {
        skipPiiCheck: true,
      });
    } else if (kind === "pii") {
      const sample = "Namaku Budi dari SMPN 1, nomor WA 081234567890. Aku mau cerita.";
      setDraft(sample);
      const pii = detectPII(sample);
      setPendingPii({ original: sample, result: pii });
    }
  };

  if (isExpired) {
    return (
      <div className="canvas-calm-read min-h-dvh">
        <TopBar />

        <main
          id="konten-utama"
          className="mx-auto flex max-w-md flex-col items-center px-4 pt-20 pb-16 text-center"
        >
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary-tint text-primary-deep">
            <Clock3 className="h-8 w-8" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Sesi sudah berakhir
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
            Pesan dan draf sesi ini sudah dibersihkan otomatis setelah 30 menit
            tanpa aktivitas demi menjaga privasimu.
          </p>
          <div className="mt-7 flex w-full flex-col gap-3">
            <button
              type="button"
              onClick={extendSession}
              className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-primary px-6 text-sm font-bold text-white transition hover:bg-primary-hover"
            >
              Mulai sesi baru
            </button>
            <Link
              href="/"
              onClick={extendSession}
              className="glass-pill inline-flex min-h-[48px] w-full items-center justify-center rounded-full px-6 text-sm font-bold text-ink"
            >
              Ke beranda
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative flex min-h-dvh flex-col overflow-x-clip",
        crisisActive ? "canvas-safety" : "canvas-warm",
      )}
    >
      {!crisisActive && <LightRays intensity="quiet" count={5} />}
      <GlassHeader simple>
        <div className="relative z-10 flex min-w-0 items-center gap-2.5">
          {crisisActive ? (
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fdf2f3] text-[#b43e47] ring-1 ring-[#e8bdc2]">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
          ) : (
            <Link
              href="/"
              aria-label="Kembali ke beranda TEMAN"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/85 ring-1 ring-white"
            >
              <img
                src="/mascot/transparent/clay-03-listening.png"
                alt="Avatar Baby Enggang TEMAN"
                width={40}
                height={40}
                className="h-9 w-9 object-contain"
              />
            </Link>
          )}

          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-extrabold text-ink sm:text-base">
              TEMAN
            </p>
            <p
              className={cn(
                "truncate text-[11px] font-bold",
                crisisActive ? "text-[#b43e47]" : "text-ink-muted",
              )}
            >
              {crisisActive ? (
                <>AI dijeda<span className="hidden sm:inline"> · Mode bantuan</span></>
              ) : (
                <>
                  <span className="hidden sm:inline">Siap mendengarkan · </span>
                  {backendStatus === "live" ? "Live" : "Simulasi"}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="relative z-10 flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/akhiri"
            className="glass-pill inline-flex min-h-[44px] items-center rounded-full px-3.5 text-xs font-bold text-ink transition hover:bg-white sm:px-4 sm:text-sm"
          >
            Akhiri
          </Link>
          <Link
            href="/bantuan"
            onClick={() => setCameFromChat(true)}
            className="glass"
          >
            <HandHeart className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Bantuan</span>
          </Link>
        </div>
      </GlassHeader>

      {/* Area kerja 2 kolom desktop / 1 kolom penuh ponsel */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1160px] flex-1 grid-cols-1 gap-6 px-3 pt-4 pb-3 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:pt-6">
        <main
          id="konten-utama"
          className="flex min-h-0 min-w-0 flex-col justify-between gap-4"
        >
          <div className="flex flex-1 flex-col gap-4 pb-2">
            {/* Banner peringatan 2 menit sebelum sesi berakhir (PRD P4) */}
            {showTimeoutWarning && (
              <div
                role="status"
                className="card-surface flex flex-col gap-3 rounded-[22px] border-[#e7ded4] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-extrabold text-ink">
                      Sisa waktu sesi 2 menit
                    </p>
                    <p className="text-xs font-medium text-ink-muted">
                      Pesan dan draf akan terhapus otomatis jika tidak ada aktivitas.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={extendSession}
                    className="min-h-[42px] rounded-full bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"
                  >
                    Lanjutkan sesi
                  </button>
                  <Link
                    href="/akhiri"
                    className="inline-flex min-h-[42px] items-center rounded-full border border-line bg-white px-3.5 text-xs font-bold text-ink"
                  >
                    Akhiri
                  </Link>
                </div>
              </div>
            )}

            {/* Kartu Bahaya Segera F4/F5 terkunci di atas percakapan */}
            {crisisActive && (
              <CrisisBanner
                onOpenHelp={() => setCameFromChat(true)}
                onConfirmSafe={() => {
                  setCrisisActive(false);
                  setPriorThreatSeen(false);
                }}
              />
            )}

            {/* Empty State: Baby Enggang mendengar + 3 pembuka yang bisa disunting */}
            {messages.length === 0 && !crisisActive ? (
              <div className="my-auto flex flex-col items-center py-4 text-center">
                <MascotEnggang variant="listening" size={136} />
                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                  Aku siap mendengarkan.
                </h1>
                <p className="mt-2 max-w-sm text-sm font-medium text-ink-muted sm:text-base">
                  Kamu boleh mulai dari satu kalimat. Tidak perlu menyebut nama
                  atau sekolahmu.
                </p>

                <div className="mt-6 flex w-full max-w-md flex-col gap-2.5">
                  {CHAT_STARTERS.map((item) => {
                    const Icon = STARTER_ICONS[item.icon];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectStarter(item.draft)}
                        className="card-surface flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl px-4 text-left transition hover:-translate-y-0.5 hover:bg-white"
                      >
                        <span className="flex items-center gap-3">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary-deep">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="text-sm font-bold text-ink">
                            {item.label}
                          </span>
                        </span>
                        <ChevronRight
                          className="h-4 w-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs font-medium text-ink-muted">
                  Memilih contoh akan mengisi kolom pesan dulu, bukan langsung mengirim.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4" aria-live="polite">
                {messages.map((msg) => (
                  <ChatMessageCard
                    key={msg.id}
                    message={msg}
                    onOpenHelp={() => setCameFromChat(true)}
                  />
                ))}
              </div>
            )}

            {/* Kartu Pemeriksaan PII sebelum pesan keluar (PRD P1) */}
            {pendingPii && (
              <div
                role="alert"
                className="card-surface rounded-[22px] border-[#e7ded4] p-4 sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary-deep">
                    <EyeOff className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-extrabold text-ink">
                      Cek dulu pesanmu sebelum dikirim
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      Pesanmu terdeteksi mungkin memuat{" "}
                      <strong className="text-ink">
                        {pendingPii.result.categories.join(", ")}
                      </strong>
                      . Demi privasimu, kamu bisa menghapus bagian itu atau
                      menyamarkannya otomatis.
                    </p>
                    <p className="mt-2.5 rounded-xl bg-[#f7f4ee] p-3 text-xs font-semibold text-primary-deep">
                      Versi tersamarkan: “{pendingPii.result.maskedText}”
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(pendingPii.original);
                      setPendingPii(null);
                      inputRef.current?.focus();
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary-tint px-4 text-xs font-bold text-primary-deep transition hover:bg-[#e7ded4]"
                  >
                    <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sunting pesan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const masked = pendingPii.result.maskedText;
                      const cats = pendingPii.result.categories.join(", ");
                      void dispatchMessage(masked, {
                        skipPiiCheck: true,
                        privacyNote: `Data sensitif (${cats}) disamarkan otomatis sebelum dikirim.`,
                      });
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Samarkan & kirim</span>
                  </button>
                </div>
              </div>
            )}

            {/* Status Gangguan (Offline / Busy / Blocked) sesuai PRD F13 & F14 */}
            {effectiveError && (
              <div
                role="alert"
                className="card-surface rounded-[22px] p-4 sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary-deep">
                    {effectiveError === "offline" ? (
                      <WifiOff className="h-5 w-5" aria-hidden="true" />
                    ) : effectiveError === "busy" ? (
                      <Clock3 className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-extrabold text-ink">
                      {effectiveError === "offline"
                        ? "Koneksi terputus"
                        : effectiveError === "busy"
                          ? "Layanan sedang sibuk"
                          : "Balasan tidak ditampilkan"}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      {effectiveError === "offline"
                        ? "Balasan belum selesai dimuat. Coba lagi saat tersambung, atau buka bantuan tanpa AI."
                        : effectiveError === "busy"
                          ? "Permintaan sedang padat. Kamu bisa mencoba lagi sebentar lagi, dan halaman bantuan tetap aktif."
                          : "TEMAN belum bisa menampilkan balasan yang aman untuk pesan ini. Kamu bisa memilih bantuan lain."}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {effectiveError !== "blocked" && (
                    <button
                      type="button"
                      onClick={() => {
                        setRuntimeError(null);
                        setSimulatedEdge(null);
                        if (lastAttemptText) {
                          void dispatchMessage(lastAttemptText, {
                            skipPiiCheck: true,
                          });
                        }
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-full bg-primary-tint px-4 text-xs font-bold text-primary-deep transition hover:bg-[#e7ded4]"
                    >
                      Coba lagi
                    </button>
                  )}
                  <Link
                    href="/bantuan"
                    onClick={() => setCameFromChat(true)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#fdf2f3] px-4 text-xs font-bold text-[#b43e47] ring-1 ring-[#e8bdc2] transition hover:bg-[#fae2e4]"
                  >
                    <HandHeart className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cari bantuan</span>
                  </Link>
                </div>
              </div>
            )}

            {/* 3D Thinking Pill dengan tombol Batal saat menunggu balasan */}
            {waiting && <ThinkingPill onCancel={handleCancelWaiting} />}

            <div ref={bottomRef} />
          </div>

          {/* Composer mengambang aman dari keyboard ponsel */}
          <div className="sticky bottom-0 z-20 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {emptyHint && (
              <p className="mb-2 px-2 text-xs font-semibold text-primary-deep">
                Tulis satu kalimat singkat dulu, atau pilih contoh pembuka di atas.
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (waiting) {
                  handleCancelWaiting();
                  return;
                }
                void dispatchMessage(draft);
              }}
              className="card-surface chat-composer flex items-end gap-2 rounded-[30px] p-2 pl-4"
            >
              <label htmlFor="chat-input" className="sr-only">
                Tulis ceritamu tanpa menyebut identitas pribadi
              </label>
              <textarea
                id="chat-input"
                ref={inputRef}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (emptyHint) setEmptyHint(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (!waiting) void dispatchMessage(draft);
                  }
                }}
                rows={draft.length > 60 ? 3 : 1}
                maxLength={2000}
                disabled={waiting}
                placeholder={
                  crisisActive
                    ? "AI dijeda sementara. Fokus ke tempat aman atau buka Bantuan."
                    : "Tulis ceritamu di sini..."
                }
                className="max-h-36 min-h-[44px] min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base leading-snug text-ink placeholder:text-ink-muted disabled:opacity-60"
              />

              <button
                type="submit"
                aria-label={waiting ? "Batalkan balasan" : "Kirim pesan"}
                className={cn(
                  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95",
                  waiting
                    ? "bg-[#b43e47] text-white hover:bg-[#962f37]"
                    : draft.trim().length > 0
                      ? "bg-primary text-white hover:bg-primary-hover"
                      : "bg-line text-ink-muted hover:bg-line",
                )}
              >
                {waiting ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <ArrowUp className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </form>
          </div>
        </main>

        {/* Panel kanan desktop: Info sesi & panel uji reviewer */}
        <div className="hidden lg:block">
          <div className="sticky top-[88px]">
            <SessionSidebar onTriggerSample={handleTriggerSample} />
          </div>
        </div>
      </div>
    </div>
  );
}
