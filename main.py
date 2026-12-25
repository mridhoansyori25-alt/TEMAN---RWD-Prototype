from openai import (
    APIConnectionError,
    APITimeoutError,
    AuthenticationError,
    NotFoundError,
    PermissionDeniedError,
    RateLimitError,
)

from brain import ChatbotBrain, JawabanKosongError
from config import ambil_api_key
from knowledge import KnowledgeBase
from prompts import PESAN_PEMBUKA, PESAN_PENUTUP
from safety import PESAN_RUJUKAN_KRISIS, cek_pesan_krisis

TANDA_MENGETIK = "Bot sedang mengetik..."


def hapus_tanda_mengetik() -> None:
    print("\r" + " " * len(TANDA_MENGETIK) + "\r", end="", flush=True)


def jelaskan_error(e: Exception) -> str:
    """Mengubah error teknis menjadi pesan yang mudah dipahami."""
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


def tampilkan_info_materi(knowledge: KnowledgeBase) -> None:
    print(f"Info materi: {knowledge.ringkasan()}")
    for peringatan in knowledge.peringatan:
        print(f"Peringatan materi: {peringatan}")


def main() -> None:
    api_key = ambil_api_key()
    knowledge = KnowledgeBase()
    bot = ChatbotBrain(api_key=api_key, knowledge=knowledge)

    print(PESAN_PEMBUKA)
    tampilkan_info_materi(knowledge)
    print()

    while True:
        try:
            pesan = input("Kamu: ").strip()
        except (KeyboardInterrupt, EOFError):
            print(f"\nBot: {PESAN_PENUTUP}")
            break

        if not pesan:
            continue

        perintah = pesan.lower()
        if perintah == "keluar":
            print(f"Bot: {PESAN_PENUTUP}")
            break
        if perintah == "reset":
            bot.reset_riwayat()
            print("Bot: Riwayat obrolan sudah dibersihkan. Kita bisa mulai dari awal ya.\n")
            continue
        if perintah == "materi":
            tampilkan_info_materi(knowledge)
            print()
            continue
        if perintah == "reload":
            knowledge.muat_ulang()
            print("Bot: Folder materi sudah dimuat ulang.")
            tampilkan_info_materi(knowledge)
            print()
            continue

        if cek_pesan_krisis(pesan):
            print(f"Bot (rujukan keamanan): {PESAN_RUJUKAN_KRISIS}\n")
            continue

        print(TANDA_MENGETIK, end="", flush=True)
        pertama = True
        try:
            for potongan, nama_model in bot.stream_pesan(pesan):
                if pertama:
                    hapus_tanda_mengetik()
                    print(f"Bot ({nama_model}): ", end="", flush=True)
                    pertama = False
                print(potongan, end="", flush=True)
            print("\n")
        except Exception as e:
            if pertama:
                hapus_tanda_mengetik()
            else:
                print()
            print(f"Bot: {jelaskan_error(e)}\n")


if __name__ == "__main__":
    main()