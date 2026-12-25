from brain import ChatbotBrain
from config import ambil_api_key
from knowledge import KnowledgeBase
from prompts import PESAN_BLOKIR_KEAMANAN, PESAN_PEMBUKA, PESAN_PENUTUP
from safety import PESAN_RUJUKAN_KRISIS, cek_pesan_krisis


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

        try:
            pertama = True
            for potongan, nama_model in bot.stream_pesan(pesan):
                if pertama:
                    print(f"Bot ({nama_model}): ", end="", flush=True)
                    pertama = False
                print(potongan, end="", flush=True)

            if pertama:
                model_fallback = bot.daftar_model[0] if bot.daftar_model else "unknown"
                print(f"Bot ({model_fallback}): {PESAN_BLOKIR_KEAMANAN}", end="")

            print("\n")
        except Exception as e:
            print(f"\nTerjadi error: {e}")
            if "404" in str(e) or "410" in str(e) or "NotFound" in str(e):
                print(
                    "Tips: Nama model di config.py mungkin tidak tersedia di akunmu. "
                    "Buka build.nvidia.com, pilih model, lalu salin teks model='...' ke config.py."
                )
            print()


if __name__ == "__main__":
    main()