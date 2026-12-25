from openai import (
    APIConnectionError,
    APITimeoutError,
    AuthenticationError,
    NotFoundError,
    PermissionDeniedError,
    RateLimitError,
)

from brain import ChatbotBrain, JawabanKosongError
from config import NAMA_BOT, ambil_api_key
from knowledge import KnowledgeBase
from prompts import PESAN_PEMBUKA, PESAN_PENUTUP

TANDA_MENGETIK = f"{NAMA_BOT} sedang mengetik..."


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
            print(f"\n{NAMA_BOT}: {PESAN_PENUTUP}")
            break

        if not pesan:
            continue

        perintah = pesan.lower()
        if perintah == "keluar":
            print(f"{NAMA_BOT}: {PESAN_PENUTUP}")
            break
        if perintah == "reset":
            bot.reset_riwayat()
            print(f"{NAMA_BOT}: Riwayat obrolan dan status sesi sudah dibersihkan. Kita bisa mulai dari awal ya.\n")
            continue
        if perintah == "materi":
            tampilkan_info_materi(knowledge)
            print()
            continue
        if perintah == "reload":
            knowledge.muat_ulang()
            print(f"{NAMA_BOT}: Folder materi sudah dimuat ulang.")
            tampilkan_info_materi(knowledge)
            print()
            continue

        hasil_privasi, hasil_keamanan = bot.periksa_pesan(pesan)
        if hasil_privasi.ada_perubahan:
            print(hasil_privasi.catatan_singkat())

        if hasil_keamanan.adalah_krisis:
            rujukan = bot.catat_krisis(hasil_privasi.teks_aman, hasil_keamanan)
            print(f"{NAMA_BOT} (rujukan keamanan): {rujukan}\n")
            continue

        if hasil_keamanan.di_luar_topik and hasil_keamanan.pesan_rujukan:
            print(f"{NAMA_BOT}: {hasil_keamanan.pesan_rujukan}\n")
            continue

        print(TANDA_MENGETIK, end="", flush=True)
        pertama = True
        try:
            for potongan, _ in bot.stream_pesan(hasil_privasi.teks_aman):
                if pertama:
                    hapus_tanda_mengetik()
                    print(f"{NAMA_BOT}: ", end="", flush=True)
                    pertama = False
                print(potongan, end="", flush=True)
            print("\n")
        except Exception as e:
            if pertama:
                hapus_tanda_mengetik()
            else:
                print()
            print(f"{NAMA_BOT}: {jelaskan_error(e)}\n")


if __name__ == "__main__":
    main()
