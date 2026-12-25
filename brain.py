import time

from openai import (
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    InternalServerError,
    NotFoundError,
    OpenAI,
    RateLimitError,
)

from config import (
    DAFTAR_MODEL,
    JEDA_RETRY_DETIK,
    MAKS_COBA_PER_MODEL,
    MAX_RIWAYAT,
    MAX_TOKENS,
    NVIDIA_BASE_URL,
    PENGATURAN_MODEL,
    TEMPERATURE,
    TIMEOUT_DETIK,
)
from knowledge import KnowledgeBase
from prompts import SYSTEM_PROMPT

PESAN_TERPOTONG = "\n(Jawaban terpotong karena terlalu panjang. Ketik 'lanjut' bila ingin diteruskan.)"

# Error sementara yang layak dicoba ulang atau dialihkan ke model cadangan
ERROR_SEMENTARA = (APITimeoutError, APIConnectionError, RateLimitError, InternalServerError)


class JawabanKosongError(RuntimeError):
    """Semua model merespons, tetapi tidak ada teks jawaban yang dihasilkan."""


class ChatbotBrain:
    """Mengelola koneksi NVIDIA NIM API, knowledge materi instansi, riwayat, & fallback model."""

    def __init__(
        self,
        api_key: str,
        knowledge: KnowledgeBase | None = None,
        daftar_model: list[str] | None = None,
    ) -> None:
        self.client = OpenAI(
            base_url=NVIDIA_BASE_URL,
            api_key=api_key,
            timeout=TIMEOUT_DETIK,
            # Percobaan ulang diatur sendiri di stream_pesan agar tidak menunggu berlipat-lipat
            max_retries=0,
        )
        self.knowledge = knowledge or KnowledgeBase()
        self.daftar_model = daftar_model or DAFTAR_MODEL
        self.riwayat: list[dict[str, str]] = []
        self.model_terakhir: str | None = None

    def reset_riwayat(self) -> None:
        """Menghapus riwayat obrolan untuk memulai sesi baru."""
        self.riwayat.clear()

    def _susun_messages(self, pesan_user: str) -> list[dict[str, str]]:
        konteks_materi = self.knowledge.ambil_konteks(pesan_user)
        if not konteks_materi:
            system_content = SYSTEM_PROMPT.strip()
        else:
            system_content = (
                f"{SYSTEM_PROMPT.strip()}\n\n"
                "[MATERI INSTANSI]\n"
                "Gunakan informasi berikut sebagai acuan utama bila relevan dengan pertanyaan pengguna:\n\n"
                f"{konteks_materi}"
            )

        return (
            [{"role": "system", "content": system_content}]
            + self.riwayat[-MAX_RIWAYAT:]
            + [{"role": "user", "content": pesan_user}]
        )

    def _simpan_giliran(self, pesan_user: str, balasan: str) -> None:
        self.riwayat.append({"role": "user", "content": pesan_user})
        self.riwayat.append({"role": "assistant", "content": balasan})
        self.riwayat = self.riwayat[-MAX_RIWAYAT:]

    def stream_pesan(self, pesan_user: str):
        """Mengirim pesan ke NVIDIA API dan menghasilkan potongan teks secara bertahap.

        Menghasilkan pasangan (potongan_teks, nama_model). Jika gagal total, melempar error
        terakhir agar main.py bisa menampilkan pesan yang jelas.
        """
        messages = self._susun_messages(pesan_user)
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
                        self._simpan_giliran(pesan_user, balasan_penuh)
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
