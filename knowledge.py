from collections import Counter
from dataclasses import dataclass
from pathlib import Path
import math
import re

from config import (
    MATERI_DIR,
    MAX_KARAKTER_KONTEKS,
    MAX_KONTEKS_LANGSUNG,
    OVERLAP_POTONGAN,
    TOP_K_POTONGAN,
    UKURAN_POTONGAN,
)

try:
    from pypdf import PdfReader
except ImportError:
    PdfReader = None

try:
    from docx import Document
except ImportError:
    Document = None

EKSTENSI_DIDUKUNG = {".txt", ".md", ".pdf", ".docx"}

# Kata umum bahasa Indonesia yang diabaikan saat pencocokan relevansi
STOPWORDS_ID = {
    "yang", "dan", "di", "ke", "dari", "pada", "untuk", "dengan", "atau",
    "ini", "itu", "adalah", "sebagai", "dalam", "tidak", "tak", "ada",
    "bisa", "dapat", "akan", "sudah", "telah", "juga", "saya", "aku",
    "kamu", "anda", "kita", "kami", "mereka", "dia", "nya", "apa", "ya",
    "yg", "dgn", "utk", "aja", "saja", "kalau", "kalo", "jika", "bila",
    "karena", "karna", "jadi", "agar", "supaya", "oleh", "tentang", "saat",
    "ketika", "lebih", "sangat", "sekali", "nih", "sih", "dong", "kok",
}


@dataclass
class PotonganMateri:
    sumber: str
    teks: str
    token: Counter


def _tokenisasi(teks: str) -> list[str]:
    kata = re.findall(r"[a-z0-9]{2,}", teks.lower())
    return [k for k in kata if k not in STOPWORDS_ID]


def _bersihkan_teks(teks: str) -> str:
    teks = teks.replace("\r\n", "\n").replace("\r", "\n")
    teks = re.sub(r"[ \t]+", " ", teks)
    teks = re.sub(r"\n{3,}", "\n\n", teks)
    return teks.strip()


def _baca_file(path: Path) -> str:
    ext = path.suffix.lower()

    if ext in {".txt", ".md"}:
        return path.read_text(encoding="utf-8", errors="ignore")

    if ext == ".pdf":
        if PdfReader is None:
            raise RuntimeError(
                f"Library 'pypdf' belum terpasang untuk membaca {path.name}. "
                "Jalankan: pip install -r requirements.txt"
            )
        reader = PdfReader(str(path))
        halaman = [page.extract_text() or "" for page in reader.pages]
        return "\n\n".join(halaman)

    if ext == ".docx":
        if Document is None:
            raise RuntimeError(
                f"Library 'python-docx' belum terpasang untuk membaca {path.name}. "
                "Jalankan: pip install -r requirements.txt"
            )
        doc = Document(str(path))
        bagian: list[str] = [p.text for p in doc.paragraphs if p.text.strip()]
        for tabel in doc.tables:
            for baris in tabel.rows:
                sel = [c.text.strip() for c in baris.cells if c.text.strip()]
                if sel:
                    bagian.append(" | ".join(sel))
        return "\n".join(bagian)

    return ""


def _pecah_teks(teks: str, ukuran: int = UKURAN_POTONGAN, overlap: int = OVERLAP_POTONGAN) -> list[str]:
    teks = _bersihkan_teks(teks)
    if not teks:
        return []
    if len(teks) <= ukuran:
        return [teks]

    paragraf = [p.strip() for p in teks.split("\n\n") if p.strip()]
    hasil: list[str] = []
    buffer = ""

    for p in paragraf:
        if len(p) > ukuran:
            if buffer:
                hasil.append(buffer)
                buffer = ""
            mulai = 0
            langkah = max(1, ukuran - overlap)
            while mulai < len(p):
                hasil.append(p[mulai : mulai + ukuran].strip())
                mulai += langkah
            continue

        kandidat = f"{buffer}\n\n{p}".strip() if buffer else p
        if len(kandidat) <= ukuran:
            buffer = kandidat
        else:
            if buffer:
                hasil.append(buffer)
            buffer = p

    if buffer:
        hasil.append(buffer)

    return hasil


class KnowledgeBase:
    """Membaca dokumen instansi dari folder materi/ dan mengambil bagian yang relevan."""

    def __init__(self, folder_materi: Path | None = None) -> None:
        self.folder_materi = Path(folder_materi or MATERI_DIR)
        self.potongan: list[PotonganMateri] = []
        self.daftar_file: list[str] = []
        self.peringatan: list[str] = []
        self.total_karakter: int = 0
        self.df: Counter = Counter()
        self.muat_ulang()

    def muat_ulang(self) -> None:
        """Membaca ulang semua file materi di folder materi/."""
        self.potongan.clear()
        self.daftar_file.clear()
        self.peringatan.clear()
        self.total_karakter = 0
        self.df.clear()

        if not self.folder_materi.exists():
            self.folder_materi.mkdir(parents=True, exist_ok=True)
            return

        semua_path = sorted(self.folder_materi.rglob("*"))
        for path in semua_path:
            if not path.is_file():
                continue
            if path.name.startswith(".") or path.name.startswith("~$"):
                continue
            if path.suffix.lower() not in EKSTENSI_DIDUKUNG:
                continue

            nama_relatif = path.relative_to(self.folder_materi).as_posix()
            try:
                isi = _baca_file(path)
            except Exception as e:
                self.peringatan.append(f"Gagal membaca {nama_relatif}: {e}")
                continue

            potongan_file = _pecah_teks(isi)
            if not potongan_file:
                self.peringatan.append(f"File kosong atau tidak ada teks terbaca: {nama_relatif}")
                continue

            self.daftar_file.append(nama_relatif)
            for teks in potongan_file:
                token = Counter(_tokenisasi(teks))
                self.potongan.append(
                    PotonganMateri(sumber=nama_relatif, teks=teks, token=token)
                )
                self.total_karakter += len(teks)
                for kata in token:
                    self.df[kata] += 1

    def ringkasan(self) -> str:
        """Mengembalikan ringkasan singkat jumlah file materi yang berhasil dimuat."""
        if not self.daftar_file:
            return f"Belum ada file materi di folder '{self.folder_materi.name}/'."
        daftar = ", ".join(self.daftar_file)
        return (
            f"{len(self.daftar_file)} file materi terbaca ({len(self.potongan)} bagian): {daftar}"
        )

    def ambil_konteks(self, pertanyaan: str, top_k: int = TOP_K_POTONGAN) -> str:
        """Mengembalikan potongan materi yang relevan untuk disisipkan ke prompt."""
        if not self.potongan:
            return ""

        # Jika seluruh materi masih pendek, kirim semuanya agar konteks lengkap
        if self.total_karakter <= MAX_KONTEKS_LANGSUNG:
            return self._format_potongan(self.potongan)

        token_query = _tokenisasi(pertanyaan)
        if not token_query:
            return self._format_potongan(self.potongan[:top_k])

        jumlah_dok = len(self.potongan)
        skor_potongan: list[tuple[float, int, PotonganMateri]] = []

        for idx, item in enumerate(self.potongan):
            skor = 0.0
            for kata in set(token_query):
                tf = item.token.get(kata, 0)
                if tf > 0:
                    idf = math.log((jumlah_dok + 1) / (self.df.get(kata, 0) + 1)) + 1.0
                    skor += (1.0 + math.log(tf)) * idf
            if skor > 0:
                skor_potongan.append((skor, idx, item))

        if not skor_potongan:
            return ""

        skor_potongan.sort(key=lambda x: (-x[0], x[1]))
        terpilih = [item for _, _, item in skor_potongan[:top_k]]
        return self._format_potongan(terpilih)

    def _format_potongan(self, daftar_potongan: list[PotonganMateri]) -> str:
        blok: list[str] = []
        total = 0
        for item in daftar_potongan:
            teks_blok = f"[Sumber: {item.sumber}]\n{item.teks}"
            if total + len(teks_blok) > MAX_KARAKTER_KONTEKS and blok:
                break
            blok.append(teks_blok)
            total += len(teks_blok)
        return "\n\n---\n\n".join(blok)
