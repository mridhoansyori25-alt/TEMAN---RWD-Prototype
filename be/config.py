import getpass
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
MATERI_DIR = BASE_DIR / "materi"

load_dotenv(BASE_DIR / ".env")

NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1"

# Identitas bot terpusat (tinggal ganti ke nama maskot nanti saat sudah dipilih)
NAMA_BOT = "Bot"

# Urutan model NVIDIA NIM yang dicoba otomatis (yang pertama = prioritas utama).
# Jika suatu saat muncul error 404 atau timeout, buka build.nvidia.com, pilih model yang diinginkan,
# lalu salin persis teks pada bagian model="..." ke daftar ini.
DAFTAR_MODEL = [
    "nvidia/nemotron-3.5-lightning-30b-a3b",  # utama: cepat, mulai menjawab ~1-2 detik
    "thinkingmachines/inkling-2-mini",  # cadangan
]

# Pengaturan tambahan per model.
# Model "reasoning" memakai sebagian token untuk berpikir dulu sebelum menjawab.
# Kalau tidak dibatasi, token bisa habis untuk berpikir dan jawabannya kosong.
PENGATURAN_MODEL = {
    "nvidia/nemotron-3.5-lightning-30b-a3b": {
        "extra_body": {"chat_template_kwargs": {"enable_thinking": False}},
    },
    "thinkingmachines/inkling-2-mini": {
        "reasoning_effort": "low",
    },
}

# Pengaturan respons
MAX_RIWAYAT = 30  # 15 pasang percakapan pengguna + bot
MAX_KARAKTER_RIWAYAT = 24000  # pengaman ~6K-8K token agar tetap ringan meski curhat panjang
TEMPERATURE = 0.7
MAX_TOKENS = 1500
TIMEOUT_DETIK = 60.0
JEDA_RETRY_DETIK = 1
MAKS_COBA_PER_MODEL = 2

# Batasi teks materi yang ikut dikirim
UKURAN_POTONGAN = 600
OVERLAP_POTONGAN = 80
MAX_KONTEKS_LANGSUNG = 2000
MAX_KARAKTER_KONTEKS = 2800
TOP_K_POTONGAN = 3

# Pengaturan server web ringan (dapat diatur lewat environment variables saat deploy)
MAX_PANJANG_PESAN = 2000
SESSION_TTL_DETIK = int(os.environ.get("SESSION_TTL_DETIK", "1800"))
MAKS_SESI_AKTIF = int(os.environ.get("MAKS_SESI_AKTIF", "200"))
RATE_LIMIT_PER_MENIT = int(os.environ.get("RATE_LIMIT_PER_MENIT", "20"))
CORS_ORIGINS = [
    asal.strip()
    for asal in os.environ.get("CORS_ORIGINS", "*").split(",")
    if asal.strip()
]


def ambil_api_key(interaktif: bool = True) -> str:
    """Mengambil NVIDIA_API_KEY dari file .env atau environment variable."""
    api_key = os.environ.get("NVIDIA_API_KEY", "").strip()
    if not api_key or "PASTE_API_KEY" in api_key:
        if not interaktif:
            raise RuntimeError(
                "NVIDIA_API_KEY belum diatur di environment variable atau file .env."
            )
        api_key = getpass.getpass(
            "NVIDIA API key belum diisi di .env. Tempel key kamu (tidak tampil di layar): "
        ).strip()

    if not api_key:
        if not interaktif:
            raise RuntimeError("NVIDIA_API_KEY masih kosong.")
        raise SystemExit("API key masih kosong. Isi file .env atau tempel saat diminta.")

    return api_key
