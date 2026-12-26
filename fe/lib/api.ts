import { isOutputSafe, normalizeText } from "./safety";

export interface MessageSource {
  title: string;
  section: string;
  quote: string;
}

export interface ChatReplyPayload {
  sessionId: string | null;
  text: string;
  riskLevel: "aman" | "waspada" | "tinggi";
  mode: "live" | "local";
  source?: MessageSource;
  editableDraft?: string;
  privacyNote?: string;
  noSourceNote?: boolean;
  blocked?: boolean;
}

export async function checkBackendHealth(signal?: AbortSignal): Promise<boolean> {
  try {
    const res = await fetch("/api/health", {
      method: "GET",
      signal,
      cache: "no-store",
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function resetBackendSession(sessionId: string | null): Promise<void> {
  if (!sessionId || sessionId === "local-prototype-session") return;
  try {
    await fetch("/api/session/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId }),
    });
  } catch {
    // Sesi lokal sudah bersih walau backend sedang mati.
  }
}

function buildLocalPrototypeReply(message: string): Omit<ChatReplyPayload, "sessionId"> {
  const norm = normalizeText(message);

  if (
    /\b(jadwal konseling|kontak resmi|nomor konselor|hotline|nomor bantuan|jam layanan)\b/.test(
      norm,
    )
  ) {
    return {
      text: "Aku belum bisa memastikan jadwal konseling atau nomor kontak resmi karena daftar layanan untuk wilayahmu belum terverifikasi di prototipe ini. Kamu tetap bisa membuka halaman Bantuan untuk melihat langkah aman dan kalimat pembuka ke orang dewasa tepercaya.",
      riskLevel: "aman",
      mode: "local",
      noSourceNote: true,
    };
  }

  if (/\b(apa itu|pengertian|definisi|contoh|jenis)\b/.test(norm) && /\b(kekerasan fisik|fisik|perundungan|bully)\b/.test(norm)) {
    return {
      text: "Kekerasan fisik dalam perundungan adalah tindakan berulang yang menyakiti tubuh atau merusak barang seseorang, misalnya mendorong, memukul, menendang, atau menghadang jalan. Kalau kamu ingin baca ringkasannya tanpa chat, semua topik juga tersedia di halaman Materi.",
      riskLevel: "aman",
      mode: "local",
      source: {
        title: "Draf Materi Prototipe TEMAN",
        section: "Topik Fisik, Bag. 3",
        quote:
          "Mendorong, memukul, menendang, menghadang jalan, atau sengaja merusak barang milik orang lain termasuk tindakan fisik yang menyakiti.",
      },
    };
  }

  if (/\b(bantu aku bicara|bilang ke|ngomong ke|kalimat pembuka|cara bilang)\b/.test(norm)) {
    return {
      text: "Boleh, kita susun pelan-pelan. Kamu bisa mulai dengan contoh kalimat di bawah ini, lalu ubah bagian mana pun sebelum memakainya.",
      riskLevel: "waspada",
      mode: "local",
      editableDraft:
        "Bu, saya sering diejek di kelas dan rasanya mulai mengganggu. Boleh saya bicara sebentar setelah pelajaran?",
    };
  }

  if (/\b(temanku|teman aku|saksi|di grup|grup kelas)\b/.test(norm)) {
    return {
      text: "Kepedulianmu ke teman itu berarti banget. Kamu bisa menyapanya secara pribadi dulu untuk menanyakan apakah ia ingin ditemani, tanpa perlu meneruskan isi grup atau menghadapi pelaku sendirian. Kamu ingin aku bantu siapkan kalimat sapaan singkat buat temanmu?",
      riskLevel: "waspada",
      mode: "local",
      source: {
        title: "Draf Materi Prototipe TEMAN",
        section: "Topik Daring, Bag. 4",
        quote:
          "Kamu bisa menyapa temanmu secara pribadi untuk menanyakan apakah ia ingin ditemani, tanpa ikut menyebarkan foto atau pesan ejekan.",
      },
    };
  }

  if (/\b(cuma mau cerita|hanya mau cerita|rasanya berat|capek|sedih|dikucilkan|diejek)\b/.test(norm)) {
    return {
      text: "Makasih sudah mau cerita di sini. Wajar kalau hari ini terasa berat, dan kamu tidak harus langsung mengambil keputusan besar atau melapor sekarang. Kamu mau lanjut cerita dulu, atau mau lihat beberapa langkah kecil yang bisa bikin lebih lega?",
      riskLevel: "waspada",
      mode: "local",
    };
  }

  return {
    text: "Makasih sudah menuliskan itu. Aku di sini buat mendengarkan tanpa menghakimi, dan kamu bebas bercerita seperlunya saja. Hal apa yang paling membuatmu tidak nyaman dari situasi ini?",
    riskLevel: "aman",
    mode: "local",
  };
}

export async function sendChatMessage(params: {
  message: string;
  sessionId: string | null;
  backendLive: boolean;
  signal: AbortSignal;
}): Promise<ChatReplyPayload> {
  const { message, sessionId, backendLive, signal } = params;

  if (backendLive) {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pesan: message,
        session_id: sessionId === "local-prototype-session" ? null : sessionId,
      }),
      signal,
    });

    if (response.status === 429) {
      throw new Error("BUSY");
    }
    if (!response.ok) {
      throw new Error("OFFLINE");
    }

    const data = (await response.json()) as {
      session_id: string;
      balasan: string;
      tingkat_risiko?: string;
      catatan_privasi?: string;
    };

    if (!isOutputSafe(data.balasan)) {
      return {
        sessionId: data.session_id,
        text: "Aku belum bisa menampilkan balasan yang sesuai untuk pesan ini. Kamu tetap bisa membuka pilihan bantuan tanpa AI kapan saja.",
        riskLevel: "aman",
        mode: "live",
        blocked: true,
      };
    }

    const risk =
      data.tingkat_risiko === "tinggi"
        ? "tinggi"
        : data.tingkat_risiko === "waspada"
          ? "waspada"
          : "aman";

    return {
      sessionId: data.session_id,
      text: data.balasan,
      riskLevel: risk,
      mode: "live",
      privacyNote: data.catatan_privasi || undefined,
    };
  }

  await new Promise<void>((resolve, reject) => {
    const delay = setTimeout(resolve, 1150);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(delay);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });

  const simulated = buildLocalPrototypeReply(message);
  return {
    sessionId: sessionId || "local-prototype-session",
    ...simulated,
  };
}