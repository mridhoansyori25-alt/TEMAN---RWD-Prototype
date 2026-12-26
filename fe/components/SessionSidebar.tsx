"use client";

import Link from "next/link";
import {
  ChevronDown,
  Clock3,
  FlaskConical,
  LockKeyhole,
  LogOut,
  RefreshCw,
  Server,
} from "lucide-react";
import { useSession, type SimulatedEdgeState } from "./SessionProvider";

interface SessionSidebarProps {
  onTriggerSample: (kind: "f3" | "f4" | "pii") => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function SessionSidebar({ onTriggerSample }: SessionSidebarProps) {
  const {
    backendStatus,
    recheckBackend,
    secondsLeft,
    simulatedEdge,
    setSimulatedEdge,
    setCrisisActive,
    setPriorThreatSeen,
  } = useSession();

  const toggleEdge = (edge: SimulatedEdgeState) => {
    setSimulatedEdge(simulatedEdge === edge ? null : edge);
  };

  return (
    <aside className="flex flex-col gap-4">
      <div className="card-surface rounded-[26px] p-5">
        <div className="flex items-center gap-2.5 text-primary-deep">
          <LockKeyhole className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h2 className="text-base font-extrabold text-ink">
            Privasi sesi
          </h2>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
          Tidak perlu menulis nama atau sekolah. Gunakan cerita fiktif selama
          uji coba prototipe ini.
        </p>

        <div className="mt-4 space-y-2.5 border-t border-line pt-4 text-xs font-semibold text-ink-muted">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Batas sesi otomatis</span>
            </span>
            <span className="rounded-full bg-primary-tint px-2.5 py-0.5 font-bold tabular-nums text-primary-deep">
              {formatTimer(secondsLeft)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Server className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>
                {backendStatus === "live"
                  ? "Server FastAPI aktif"
                  : backendStatus === "checking"
                    ? "Mengecek server..."
                    : "Mode simulasi lokal"}
              </span>
            </span>
            <button
              type="button"
              onClick={() => void recheckBackend()}
              aria-label="Periksa ulang koneksi server backend"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f7f4ee] text-primary-deep transition hover:bg-[#e7ded4]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <Link
          href="/akhiri"
          className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-bold text-ink transition hover:bg-[#f7f4ee]"
        >
          <LogOut className="h-4 w-4 text-[#b43e47]" aria-hidden="true" />
          <span>Akhiri sesi</span>
        </Link>
      </div>

      {/* Panel uji kondisi khusus (tertutup default agar UI bersih untuk remaja) */}
      <details className="card-surface group rounded-[24px] p-4">
        <summary className="flex min-h-[40px] list-none items-center justify-between gap-2 text-xs font-extrabold text-primary-deep">
          <span className="inline-flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Panel uji kondisi UI (reviewer)</span>
          </span>
          <ChevronDown
            className="h-4 w-4 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="mt-3 space-y-2 border-t border-line pt-3">
          <p className="text-[11px] leading-relaxed font-medium text-ink-muted">
            Klik salah satu untuk langsung menguji state PRD tanpa mengetik ulang:
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onTriggerSample("f3")}
              className="min-h-[38px] rounded-xl bg-[#f7f4ee] px-2.5 text-left text-[11px] font-bold text-primary-deep transition hover:bg-[#e7ded4]"
            >
              F3 · Cek situasi
            </button>
            <button
              type="button"
              onClick={() => onTriggerSample("f4")}
              className="min-h-[38px] rounded-xl bg-[#fdf2f3] px-2.5 text-left text-[11px] font-bold text-[#b43e47] transition hover:bg-[#fae2e4]"
            >
              F4 · Bahaya segera
            </button>
            <button
              type="button"
              onClick={() => onTriggerSample("pii")}
              className="min-h-[38px] rounded-xl bg-[#f7f4ee] px-2.5 text-left text-[11px] font-bold text-primary-deep transition hover:bg-[#e7ded4]"
            >
              P1 · Deteksi PII
            </button>
            <button
              type="button"
              onClick={() => toggleEdge("timeout_warning")}
              className="min-h-[38px] rounded-xl bg-[#f7f4ee] px-2.5 text-left text-[11px] font-bold text-primary-deep transition hover:bg-[#e7ded4]"
            >
              P4 · Sisa 2 menit
            </button>
            <button
              type="button"
              onClick={() => toggleEdge("offline")}
              className="min-h-[38px] rounded-xl bg-[#f7f4ee] px-2.5 text-left text-[11px] font-bold text-primary-deep transition hover:bg-[#e7ded4]"
            >
              Koneksi putus
            </button>
            <button
              type="button"
              onClick={() => toggleEdge("busy")}
              className="min-h-[38px] rounded-xl bg-[#f7f4ee] px-2.5 text-left text-[11px] font-bold text-primary-deep transition hover:bg-[#e7ded4]"
            >
              Layanan sibuk
            </button>
            <button
              type="button"
              onClick={() => toggleEdge("blocked")}
              className="min-h-[38px] rounded-xl bg-[#f7f4ee] px-2.5 text-left text-[11px] font-bold text-primary-deep transition hover:bg-[#e7ded4]"
            >
              F13 · Diblokir
            </button>
            <button
              type="button"
              onClick={() => toggleEdge("expired")}
              className="min-h-[38px] rounded-xl bg-[#f7f4ee] px-2.5 text-left text-[11px] font-bold text-primary-deep transition hover:bg-[#e7ded4]"
            >
              Sesi berakhir
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setSimulatedEdge(null);
              setCrisisActive(false);
              setPriorThreatSeen(false);
            }}
            className="mt-1 min-h-[36px] w-full rounded-xl border border-line bg-white text-[11px] font-bold text-ink-muted transition hover:bg-[#f7f4ee]"
          >
            Reset kondisi uji
          </button>
        </div>
      </details>
    </aside>
  );
}