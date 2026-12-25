import getpass
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
MATERI_DIR = BASE_DIR / "materi"

load_dotenv(BASE_DIR / ".env")

NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1"

# Urutan model NVIDIA NIM yang dicoba otomatis (yang pertama = prioritas utama).
# Jika suatu saat muncul error 404 atau timeout, buka build.nvidia.com, pilih model yang diinginkan,
# lalu salin persis teks pada bagian model="..." ke daftar ini.
DAFTAR_MODEL = [
    "thinkingmachines/inkling-2-mini",
]

# Pengaturan respons cepat
MAX_RIWAYAT = 8
TEMPERATURE = 0.7
MAX_TOKENS = 700
JEDA_RETRY_DETIK = 1
MAKS_COBA_PER_MODEL = 1

# Batasi teks materi yang ikut dikirim
UKURAN_POTONGAN = 600
OVERLAP_POTONGAN = 80
MAX_KONTEKS_LANGSUNG = 2000
MAX_KARAKTER_KONTEKS = 2200
TOP_K_POTONGAN = 2


def ambil_api_key() -> str:
    """Mengambil NVIDIA_API_KEY dari file .env atau environment variable."""
    api_key = os.environ.get("NVIDIA_API_KEY", "").strip()
    if not api_key or "PASTE_API_KEY" in api_key:
        api_key = getpass.getpass(
            "NVIDIA API key belum diisi di .env. Tempel key kamu (tidak tampil di layar): "
        ).strip()

    if not api_key:
        raise SystemExit("API key masih kosong. Isi file .env atau tempel saat diminta.")

    return api_key