import time

from openai import (
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    AuthenticationError,
    InternalServerError,
    NotFoundError,
    OpenAI,
    PermissionDeniedError,
    RateLimitError,
)

from config import (
    DAFTAR_MODEL,
    JEDA_RETRY_DETIK,
    MAKS_COBA_PER_MODEL,
    MAX_KARAKTER_RIWAYAT,
    MAX_RIWAYAT,
    MAX_TOKENS,
    NVIDIA_BASE_URL,
    PENGATURAN_MODEL,
    TEMPERATURE,
    TIMEOUT_DETIK,
)
from knowledge import KnowledgeBase
from privacy import HasilPrivasi, samarkan_data_pribadi
from prompts import SYSTEM_PROMPT
from safety import HasilKeamanan, PESAN_RUJUKAN_KRISIS, analisis_keamanan

PESAN_TERPOTONG = "\n(Jawaban terpotong karena terlalu panjang. Ketik 'lanjut' bila ingin diteruskan.)"

# Error sementara yang layak dicoba ulang atau dialihkan ke model cadangan
ERROR_SEMENTARA = (APITimeoutError, APIConnectionError, RateLimitError, InternalServerError)


class JawabanKosongError(RuntimeError):
    """Semua model merespons, tetapi tidak ada teks jawaban yang dihasilkan."""


def buat_client_openai(api_key: str) -> OpenAI:
    """Membuat satu client OpenAI bersama agar hemat memori dan koneksi saat multi-pengguna."""
    return OpenAI(
        base_url=NVIDIA_BASE_URL,
        api_key=api_key,
        timeout=TIMEOUT_DETIK,
        # Percobaan ulang diatur sendiri di stream_pesan agar tidak menunggu berlipat-lipat
        max_retries=0,
    )


def jelaskan_error(e: Exception) -> str:
    """Mengubah error teknis menjadi pesan yang mudah dipahami pengguna."""
    if isinstance(e, (AuthenticationError, PermissionDeniedError)):
        return "API key NVIDIA ditolak. Periksa NVIDIA_API_KEY di .env atau Environment Variables."
    if isinstance(e, RateLimitError):
        return "Batas permintaan atau kuota NVIDIA sedang habis. Tunggu sebentar lalu coba lagi."
    if isinstance(e, APITimeoutError):
        return "Server AI terlalu lama merespons. Coba kirim ulang pesanmu sebentar lagi."
    if isinstance(e, APIConnectionError):
        return "Tidak bisa terhubung ke server NVIDIA. Periksa koneksi internet atau DNS."
    if isinstance(e, NotFoundError):
        return (
            "Model di config.py tidak tersedia. Buka build.nvidia.com, pilih model, "
            "lalu salin teks model='...' ke DAFTAR_MODEL di config.py."
        )
    if isinstance(e, JawabanKosongError):
        return "AI tidak menghasilkan jawaban kali ini. Coba ulangi dengan kalimat lain."
    return f"Terjadi error: {e}"


class ChatbotBrain:
    """Mengelola koneksi NVIDIA NIM API, knowledge materi instansi, privasi, keselamatan sesi, & fallback model."""

    def __init__(
        self,
        api_key: str = "",
        knowledge: KnowledgeBase | None = None,
        daftar_model: list[str] | None = None,
        client: OpenAI | None = None,
    ) -> None:
        self.client = client if client is not None else buat_client_openai(api_key)
        self.knowledge = knowledge or KnowledgeBase()
        self.daftar_model = daftar_model or DAFTAR_MODEL
        self.riwayat: list[dict[str, str]] = []
        self.model_terakhir: str | None = None
        self.risiko_aktif: bool = False
        self.catatan_keselamatan: list[str] = []

    def reset_riwayat(self) -> None:
        """Menghapus riwayat obrolan dan status keselamatan untuk memulai sesi baru."""
        self.riwayat.clear()
        self.risiko_aktif = False
        self.catatan_keselamatan.clear()

    def periksa_pesan(self, pesan_user: str) -> tuple[HasilPrivasi, HasilKeamanan]:
        """Menyamarkan data pribadi lalu mengevaluasi tingkat risiko pesan dengan konteks sesi."""
        hasil_privasi = samarkan_data_pribadi(pesan_user)
        hasil_keamanan = analisis_keamanan(
            hasil_privasi.teks_aman,
            risiko_sebelumnya=self.risiko_aktif,
        )
        return hasil_privasi, hasil_keamanan

    def catat_krisis(self, teks_aman: str, hasil_keamanan: HasilKeamanan) -> str:
        """Menyimpan konteks krisis ke memori sesi agar pesan berikutnya tidak kehilangan riwayat."""
        balasan_rujukan = hasil_keamanan.pesan_rujukan or PESAN_RUJUKAN_KRISIS
        self.risiko_aktif = True
        if hasil_keamanan.ringkasan_konteks and (
            hasil_keamanan.ringkasan_konteks not in self.catatan_keselamatan
        ):
            self.catatan_keselamatan.append(hasil_keamanan.ringkasan_konteks)
            self.catatan_keselamatan = self.catatan_keselamatan[-5:]
        self._simpan_giliran(teks_aman, balasan_rujukan)
        return balasan_rujukan

    def _susun_messages(self, pesan_aman: str) -> list[dict[str, str]]:
        bagian_system = [SYSTEM_PROMPT.strip()]

        if self.risiko_aktif or self.catatan_keselamatan:
            catatan = "\n".join(f"- {c}" for c in self.catatan_keselamatan)
            bagian_system.append(
                "[STATUS SESI]\n"
                "Perhatian: Pada sesi ini pengguna sebelumnya pernah menyampaikan situasi berisiko tinggi.\n"
                f"{catatan}\n"
                "Tetap utamakan keselamatan pengguna, pastikan kondisinya aman sekarang, dan jangan abaikan riwayat ancaman sebelumnya."
            )

        konteks_materi = self.knowledge.ambil_konteks(pesan_aman)
        if konteks_materi:
            bagian_system.append(
                "[MATERI INSTANSI]\n"
                "Gunakan informasi berikut sebagai acuan utama bila relevan dengan pertanyaan pengguna:\n\n"
                f"{konteks_materi}"
            )

        system_content = "\n\n".join(bagian_system)

        return (
            [{"role": "system", "content": system_content}]
            + self._ambil_riwayat_terbatas()
            + [{"role": "user", "content": pesan_aman}]
        )

    def _ambil_riwayat_terbatas(self) -> list[dict[str, str]]:
        """Mengambil riwayat terbaru sesuai batas jumlah pesan dan batas karakter agar tetap hemat token."""
        kandidat = self.riwayat[-MAX_RIWAYAT:]
        terpilih: list[dict[str, str]] = []
        total_karakter = 0

        for pesan in reversed(kandidat):
            panjang = len(pesan["content"])
            if terpilih and total_karakter + panjang > MAX_KARAKTER_RIWAYAT:
                break
            terpilih.append(pesan)
            total_karakter += panjang

        terpilih.reverse()
        # Pastikan riwayat selalu dimulai dari pesan user agar urutan giliran rapi
        if terpilih and terpilih[0]["role"] == "assistant":
            terpilih = terpilih[1:]
        return terpilih

    def _simpan_giliran(self, pesan_aman: str, balasan: str) -> None:
        self.riwayat.append({"role": "user", "content": pesan_aman})
        self.riwayat.append({"role": "assistant", "content": balasan})
        self.riwayat = self.riwayat[-MAX_RIWAYAT:]

    def stream_pesan(self, pesan_user: str):
        """Mengirim pesan (yang sudah disamarkan data pribadinya) ke NVIDIA API secara bertahap.

        Menghasilkan pasangan (potongan_teks, nama_model). Jika gagal total, melempar error
        terakhir agar pemanggil bisa menampilkan pesan yang jelas.
        """
        pesan_aman = samarkan_data_pribadi(pesan_user).teks_aman
        messages = self._susun_messages(pesan_aman)
        error_terakhir: Exception | None = None
        self.model_terakhir = None

        for nama_model in self.daftar_model:
            for percobaan in range(MAKS_COBA_PER_MODEL):
                sudah_tampil = False
                terkumpul: list[str] = []
                try:
                    stream = self.client.chat.completions.create(
                        model=nama_model,
                        messages=messages,
                        temperature=TEMPERATURE,
                        max_tokens=MAX_TOKENS,
                        stream=True,
                        **PENGATURAN_MODEL.get(nama_model, {}),
                    )
                    alasan_selesai = None
                    for chunk in stream:
                        if not chunk.choices:
                            continue
                        pilihan = chunk.choices[0]
                        if pilihan.finish_reason:
                            alasan_selesai = pilihan.finish_reason
                        delta = pilihan.delta.content if pilihan.delta else None
                        if delta:
                            sudah_tampil = True
                            terkumpul.append(delta)
                            yield delta, nama_model

                    balasan_penuh = "".join(terkumpul).strip()
                    if balasan_penuh:
                        if alasan_selesai == "length":
                            yield PESAN_TERPOTONG, nama_model
                        self._simpan_giliran(pesan_aman, balasan_penuh)
                        self.model_terakhir = nama_model
                        return

                    # Model menjawab tanpa teks (misalnya token habis untuk berpikir): pindah ke model berikutnya
                    error_terakhir = JawabanKosongError(
                        f"Model {nama_model} tidak menghasilkan teks (alasan: {alasan_selesai})."
                    )
                    break
                except ERROR_SEMENTARA as e:
                    # Jangan pindah model bila sebagian jawaban sudah tampil, agar teks tidak tercampur
                    if sudah_tampil:
                        raise
                    error_terakhir = e
                    boleh_ulang = not isinstance(e, RateLimitError)
                    if boleh_ulang and percobaan + 1 < MAKS_COBA_PER_MODEL:
                        time.sleep(JEDA_RETRY_DETIK)
                        continue
                    break
                except NotFoundError as e:
                    error_terakhir = e
                    break
                except APIStatusError as e:
                    # 401/403 berarti masalah API key: model lain pun pasti gagal
                    if sudah_tampil or e.status_code in (401, 403):
                        raise
                    error_terakhir = e
                    break

        if error_terakhir is not None:
            raise error_terakhir
        raise RuntimeError(
            "Daftar model kosong. Periksa pengaturan DAFTAR_MODEL di config.py."
        )

    def kirim_pesan(self, pesan_user: str) -> tuple[str, str]:
        """Mengirim pesan ke NVIDIA API dan mengembalikan (balasan, nama_model)."""
        balasan = "".join(potongan for potongan, _ in self.stream_pesan(pesan_user)).strip()
        return balasan, self.model_terakhir or "unknown"
