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
    "lagi", "udah", "udh", "tadi", "kemarin", "harus", "gimana", "bagaimana",
    "kenapa", "mengapa", "halaman", "sumber", "asli",
}

# Pemetaan kata berimbuhan / bahasa gaul yang sering dipakai remaja -> bentuk dasar
KAMUS_AKAR = {
    "dibully": "bully",
    "membully": "bully",
    "pembully": "bully",
    "pembullyan": "bully",
    "pembulian": "bully",
    "bulian": "bully",
    "bullying": "bully",
    "cyberbullying": "bully",
    "dirundung": "rundung",
    "merundung": "rundung",
    "perundung": "rundung",
    "perundungan": "rundung",
    "dikucilkan": "kucil",
    "mengucilkan": "kucil",
    "pengucilan": "kucil",
    "terkucil": "kucil",
    "dijauhi": "jauh",
    "menjauhi": "jauh",
    "diabaikan": "abai",
    "mengejek": "ejek",
    "mengejekku": "ejek",
    "diejek": "ejek",
    "ejekan": "ejek",
    "diejeek": "ejek",
    "dihina": "hina",
    "menghina": "hina",
    "hinaan": "hina",
    "dicaci": "hina",
    "difitnah": "fitnah",
    "digosipin": "gosip",
    "dipukul": "pukul",
    "dipukuli": "pukul",
    "mukul": "pukul",
    "memukul": "pukul",
    "ditampar": "pukul",
    "ditendang": "pukul",
    "dianiaya": "aniaya",
    "diancam": "ancam",
    "mengancam": "ancam",
    "ngancam": "ancam",
    "ancaman": "ancam",
    "dipalak": "palak",
    "dipalakin": "palak",
    "memalak": "palak",
    "malak": "palak",
    "diperas": "peras",
    "dilecehkan": "leceh",
    "pelecehan": "leceh",
    "kekerasan": "kekerasan",
    "konseling": "konseling",
    "konselor": "konseling",
    "stress": "stres",
    "cemas": "stres",
    "tertekan": "stres",
    "sedih": "emosi",
    "marah": "emosi",
    "takut": "emosi",
    "sekelas": "teman",
    "temanku": "teman",
    "pertemanan": "teman",
    "sebaya": "sebaya",
    "melapor": "lapor",
    "dilaporkan": "lapor",
    "laporan": "lapor",
    "membantu": "bantu",
    "bantuan": "bantu",
}

# Ekspansi sinonim saat pencarian (bobot lebih ringan dari kata asli pengguna)
SINONIM_DOMAIN: dict[str, list[str]] = {
    "bully": ["rundung", "kekerasan", "ejek", "intimidasi", "asertif", "emosi", "sebaya"],
    "rundung": ["bully", "kekerasan", "ejek", "asertif", "emosi", "sebaya"],
    "kucil": ["bully", "rundung", "teman", "sebaya", "emosi", "mental", "asertif"],
    "jauh": ["bully", "teman", "sebaya", "emosi", "mental"],
    "ejek": ["bully", "rundung", "kekerasan", "emosi", "asertif", "sebaya"],
    "hina": ["bully", "ejek", "kekerasan", "emosi", "asertif"],
    "fitnah": ["bully", "ejek", "emosi", "asertif", "lapor"],
    "pukul": ["kekerasan", "bully", "ancam", "lapor", "bantu"],
    "aniaya": ["kekerasan", "bully", "ancam", "lapor", "bantu"],
    "ancam": ["kekerasan", "bully", "lapor", "bantu", "emosi"],
    "palak": ["kekerasan", "bully", "ancam", "lapor", "bantu"],
    "peras": ["kekerasan", "bully", "ancam", "lapor", "bantu"],
    "leceh": ["kekerasan", "ancam", "lapor", "bantu", "konseling"],
    "stres": ["emosi", "mental", "konseling", "sebaya", "bantu"],
    "emosi": ["stres", "mental", "asertif", "konseling"],
    "mental": ["stres", "emosi", "konseling", "bully"],
    "jadwal": ["konseling", "layanan", "bantu"],
    "kontak": ["konseling", "layanan", "lapor", "bantu"],
}

# Dokumen administratif diberi bobot sedikit lebih rendah agar modul edukasi diprioritaskan
_PREFIX_ADMIN = ("form-", "formulir-", "rtl-")
_BOBOT_ADMIN = 0.55
_BOBOT_SINONIM = 0.45
_AMBANG_SKOR_MIN = 0.8


@dataclass
class PotonganMateri:
    sumber: str
    teks: str
    token: Counter
    halaman: str | None = None
    bobot_dokumen: float = 1.0


def _akar_kata(kata: str) -> str:
    """Normalisasi ringan imbuhan bahasa Indonesia tanpa library eksternal."""
    kata = kata.lower()
    if kata in KAMUS_AKAR:
        return KAMUS_AKAR[kata]

    # Buang akhiran milik/partikel (-ku, -mu, -nya, -lah, -kah)
    for akhiran in ("nya", "lah", "kah", "ku", "mu"):
        if len(kata) > len(akhiran) + 3 and kata.endswith(akhiran):
            kandidat = kata[: -len(akhiran)]
            if kandidat in KAMUS_AKAR:
                return KAMUS_AKAR[kandidat]
            kata = kandidat
            break

    # Buang akhiran umum (-kan, -an, -i)
    for akhiran in ("kan", "an", "i"):
        if len(kata) > len(akhiran) + 3 and kata.endswith(akhiran):
            kandidat = kata[: -len(akhiran)]
            if kandidat in KAMUS_AKAR:
                return KAMUS_AKAR[kandidat]

    # Cek awalan umum (di-, me-, ter-, ber-, pe-) bila mengarah ke kata penting
    for awalan in ("meng", "meny", "mem", "men", "per", "ter", "ber", "di", "me", "pe"):
        if len(kata) > len(awalan) + 3 and kata.startswith(awalan):
            kandidat = kata[len(awalan) :]
            if kandidat in KAMUS_AKAR:
                return KAMUS_AKAR[kandidat]
            if kandidat in SINONIM_DOMAIN:
                return kandidat

    return kata


def _tokenisasi(teks: str) -> list[str]:
    teks_norm = teks.lower()
    # Gabungkan pola "di-bully" / "di bully" menjadi "dibully" agar konsisten
    teks_norm = re.sub(r"\bdi[-\s]+bully\b", "dibully", teks_norm)
    teks_norm = re.sub(r"\bself[-\s]+harm\b", "selfharm", teks_norm)
    kata_mentah = re.findall(r"[a-z0-9]{2,}", teks_norm)
    hasil: list[str] = []
    for k in kata_mentah:
        if k in STOPWORDS_ID:
            continue
        akar = _akar_kata(k)
        if akar not in STOPWORDS_ID:
            hasil.append(akar)
    return hasil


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
        bagian: list[str] = []
        for idx, page in enumerate(reader.pages, start=1):
            isi_hal = (page.extract_text() or "").strip()
            if isi_hal:
                bagian.append(f"## Halaman {idx}\n\n{isi_hal}")
        return "\n\n".join(bagian)

    if ext == ".docx":
        if Document is None:
            raise RuntimeError(
                f"Library 'python-docx' belum terpasang untuk membaca {path.name}. "
                "Jalankan: pip install -r requirements.txt"
            )
        doc = Document(str(path))
        bagian = [p.text for p in doc.paragraphs if p.text.strip()]
        for tabel in doc.tables:
            for baris in tabel.rows:
                sel = [c.text.strip() for c in baris.cells if c.text.strip()]
                if sel:
                    bagian.append(" | ".join(sel))
        return "\n".join(bagian)

    return ""


def _pecah_teks(
    teks: str, ukuran: int = UKURAN_POTONGAN, overlap: int = OVERLAP_POTONGAN
) -> list[str]:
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


def _pecah_per_halaman(
    isi: str, ukuran: int = UKURAN_POTONGAN, overlap: int = OVERLAP_POTONGAN
) -> list[tuple[str | None, str]]:
    """Memecah teks berdasarkan penanda '## Halaman N' bila tersedia agar nomor halaman terjaga."""
    bagian = re.split(r"(?m)^##\s+Halaman\s+(\d+)\s*$", isi)
    if len(bagian) <= 1:
        return [(None, p) for p in _pecah_teks(isi, ukuran=ukuran, overlap=overlap)]

    hasil: list[tuple[str | None, str]] = []
    for i in range(1, len(bagian), 2):
        no_hal = bagian[i]
        teks_hal = bagian[i + 1]
        for potongan in _pecah_teks(teks_hal, ukuran=ukuran, overlap=overlap):
            hasil.append((no_hal, potongan))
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
        self.rata_panjang_dok: float = 1.0
        self.muat_ulang()

    def muat_ulang(self) -> None:
        """Membaca ulang semua file materi di folder materi/."""
        self.potongan.clear()
        self.daftar_file.clear()
        self.peringatan.clear()
        self.total_karakter = 0
        self.df.clear()
        self.rata_panjang_dok = 1.0

        if not self.folder_materi.exists():
            self.folder_materi.mkdir(parents=True, exist_ok=True)
            return

        semua_path = sorted(self.folder_materi.rglob("*"))
        total_token = 0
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

            potongan_file = _pecah_per_halaman(isi)
            if not potongan_file:
                self.peringatan.append(f"File kosong atau tidak ada teks terbaca: {nama_relatif}")
                continue

            nama_kecil = path.name.lower()
            bobot_dok = _BOBOT_ADMIN if nama_kecil.startswith(_PREFIX_ADMIN) else 1.0

            self.daftar_file.append(nama_relatif)
            for no_hal, teks in potongan_file:
                daftar_tok = _tokenisasi(teks)
                token = Counter(daftar_tok)
                total_token += len(daftar_tok)
                self.potongan.append(
                    PotonganMateri(
                        sumber=nama_relatif,
                        teks=teks,
                        token=token,
                        halaman=no_hal,
                        bobot_dokumen=bobot_dok,
                    )
                )
                self.total_karakter += len(teks)
                for kata in token:
                    self.df[kata] += 1

        if self.potongan:
            self.rata_panjang_dok = max(1.0, total_token / len(self.potongan))

    def ringkasan(self) -> str:
        """Mengembalikan ringkasan singkat jumlah file materi yang berhasil dimuat."""
        if not self.daftar_file:
            return f"Belum ada file materi di folder '{self.folder_materi.name}/'."
        daftar = ", ".join(self.daftar_file)
        return (
            f"{len(self.daftar_file)} file materi terbaca ({len(self.potongan)} bagian): {daftar}"
        )

    def _perluas_query(self, token_query: list[str]) -> dict[str, float]:
        """Menghasilkan bobot kata asli (1.0) dan sinonim domain (0.45)."""
        bobot_kata: dict[str, float] = {}
        for kata in token_query:
            bobot_kata[kata] = 1.0
        for kata in token_query:
            for sin in SINONIM_DOMAIN.get(kata, ()):
                if sin not in bobot_kata:
                    bobot_kata[sin] = _BOBOT_SINONIM
        return bobot_kata

    def ambil_konteks(self, pertanyaan: str, top_k: int = TOP_K_POTONGAN) -> str:
        """Mengembalikan potongan materi yang relevan untuk disisipkan ke prompt."""
        if not self.potongan:
            return ""

        # Jika seluruh materi masih pendek, kirim semuanya agar konteks lengkap
        if self.total_karakter <= MAX_KONTEKS_LANGSUNG:
            return self._format_potongan(self.potongan)

        token_query = _tokenisasi(pertanyaan)
        if not token_query:
            return ""

        kata_berbobot = self._perluas_query(token_query)
        jumlah_dok = len(self.potongan)
        k1 = 1.2
        b = 0.75
        skor_potongan: list[tuple[float, int, PotonganMateri]] = []

        for idx, item in enumerate(self.potongan):
            panjang_dok = sum(item.token.values()) or 1
            skor = 0.0
            for kata, bobot_q in kata_berbobot.items():
                tf = item.token.get(kata, 0)
                if tf > 0:
                    df = self.df.get(kata, 0)
                    idf = math.log(1.0 + (jumlah_dok - df + 0.5) / (df + 0.5))
                    tf_norm = (tf * (k1 + 1.0)) / (
                        tf + k1 * (1.0 - b + b * (panjang_dok / self.rata_panjang_dok))
                    )
                    skor += bobot_q * tf_norm * idf
            skor *= item.bobot_dokumen
            if skor >= _AMBANG_SKOR_MIN:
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
            info_sumber = (
                f"{item.sumber} | Halaman {item.halaman}"
                if item.halaman
                else item.sumber
            )
            teks_blok = f"[Sumber: {info_sumber}]\n{item.teks}"
            if total + len(teks_blok) > MAX_KARAKTER_KONTEKS and blok:
                break
            blok.append(teks_blok)
            total += len(teks_blok)
        return "\n\n---\n\n".join(blok)
