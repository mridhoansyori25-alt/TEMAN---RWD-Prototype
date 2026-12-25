import time
from openai import OpenAI

from config import (
    DAFTAR_MODEL,
    JEDA_RETRY_DETIK,
    MAKS_COBA_PER_MODEL,
    MAX_RIWAYAT,
    MAX_TOKENS,
    NVIDIA_BASE_URL,
    TEMPERATURE,
)
from knowledge import KnowledgeBase
from prompts import PESAN_BLOKIR_KEAMANAN, SYSTEM_PROMPT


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
            timeout=20.0,
        )
        self.knowledge = knowledge or KnowledgeBase()
        self.daftar_model = daftar_model or DAFTAR_MODEL
        self.riwayat: list[dict[str, str]] = []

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
        """Mengirim pesan ke NVIDIA API dan menghasilkan potongan teks secara bertahap."""
        messages = self._susun_messages(pesan_user)
        error_terakhir: Exception | None = None

        for nama_model in self.daftar_model:
            for _ in range(MAKS_COBA_PER_MODEL):
                try:
                    stream = self.client.chat.completions.create(
                        model=nama_model,
                        messages=messages,
                        temperature=TEMPERATURE,
                        max_tokens=MAX_TOKENS,
                        stream=True,
                    )
                    terkumpul: list[str] = []
                    for chunk in stream:
                        delta = chunk.choices[0].delta.content if chunk.choices else None
                        if delta:
                            terkumpul.append(delta)
                            yield delta, nama_model

                    balasan_penuh = "".join(terkumpul).strip()
                    if balasan_penuh:
                        self._simpan_giliran(pesan_user, balasan_penuh)
                    else:
                        yield PESAN_BLOKIR_KEAMANAN, nama_model
                    return
                except Exception as e:
                    error_terakhir = e
                    pesan_err = str(e)
                    if any(kode in pesan_err for kode in ("503", "502", "504", "UNAVAILABLE")):
                        time.sleep(JEDA_RETRY_DETIK)
                        continue
                    if any(kode in pesan_err for kode in ("429", "404", "410", "NotFound", "Gone")):
                        break
                    raise

        if error_terakhir is not None:
            raise error_terakhir
        raise RuntimeError(
            "Daftar model kosong. Periksa pengaturan DAFTAR_MODEL di config.py."
        )

    def kirim_pesan(self, pesan_user: str) -> tuple[str, str]:
        """Mengirim pesan ke NVIDIA API dan mengembalikan (balasan, nama_model)."""
        balasan = "".join(potongan for potongan, _ in self.stream_pesan(pesan_user)).strip()
        model_dipakai = self.daftar_model[0] if self.daftar_model else "unknown"
        return balasan or PESAN_BLOKIR_KEAMANAN, model_dipakai