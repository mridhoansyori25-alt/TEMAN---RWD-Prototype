from dataclasses import dataclass, field
import re


@dataclass
class HasilPrivasi:
    """Hasil penyamaran data pribadi sebelum teks disimpan atau dikirim ke API."""

    teks_aman: str
    jenis_tersamarkan: list[str] = field(default_factory=list)

    @property
    def ada_perubahan(self) -> bool:
        return bool(self.jenis_tersamarkan)

    def catatan_singkat(self) -> str:
        if not self.jenis_tersamarkan:
            return ""
        daftar = ", ".join(self.jenis_tersamarkan)
        return (
            f"(Catatan privasi: {daftar} kamu otomatis disamarkan "
            "sebelum disimpan dan diproses AI.)"
        )


# Email
_POLA_EMAIL = re.compile(
    r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"
)

# Nomor telepon / WhatsApp Indonesia (+62, 62, 08, atau kode area 02x-07x)
_POLA_TELEPON = re.compile(
    r"(?<!\w)(?:\+?62[\s.-]?8\d|08\d)(?:[\s.-]?\d){7,12}(?!\w)"
    r"|(?<!\w)0[2-7]\d[\s.-]?\d{3,4}[\s.-]?\d{3,4}(?!\w)"
)

# NIK (16 digit) atau NISN/nomor identitas panjang (10-16 digit berurutan)
_POLA_NOMOR_ID = re.compile(r"(?<!\d)\d{10,16}(?!\d)")

# Akun media sosial (@username), dijalankan setelah email disamarkan
_POLA_AKUN = re.compile(r"(?<!\w)@[A-Za-z0-9._]{3,30}\b")

# Alamat jalan / gang / RT-RW
_POLA_ALAMAT = re.compile(
    r"\b(?:jl\.?|jalan|gg\.?|gang)\s+[A-Za-z0-9.\- ]{3,55}?(?=[,;\n]|$|\s+(?:kec|kel|kota|kab|rt|rw|dekat|depan|di|dan|tapi)\b)"
    r"|\bRT\s*\.?\s*\d{1,3}\s*/?\s*RW\s*\.?\s*\d{1,3}\b",
    re.IGNORECASE,
)

# Nama sekolah spesifik (tidak menyamarkan kata "sekolah" sendirian)
_POLA_SEKOLAH = re.compile(
    r"\b(?:"
    r"(?:SDN|SMPN|SMAN|SMKN|MTsN|MAN|SDIT|SMPIT|SMAIT)\s+[A-Za-z0-9.\- ]{1,40}?"
    r"|(?:SD|SMP|SMA|SMK|MTs|MA|MI)\s+(?:Negeri|Swasta|Islam|Katolik|Kristen|Muhammadiyah|Al[- ]?Azhar|Budi|Tunas|Harapan|[A-Z][A-Za-z0-9.\-]+)(?:\s+[A-Za-z0-9.\-]+){0,3}"
    r")(?=[,;.!?\n]|$|\s+(?:kelas|kls|di|dan|tapi|yang|yg|tadi|kemarin|sekarang|itu|aku|saya)\b)",
    re.IGNORECASE,
)

# Perkenalan nama diri eksplisit ("nama saya Budi Santoso", "namaku Rina", "panggil aku Dika")
_KATA_HENTI_NAMA = (
    r"dari|di|kelas|kls|umur|usia|siswa|siswi|pelajar|anak|tinggal|"
    r"yang|yg|dan|tapi|aku|saya|lagi|sedang|mau|ingin|butuh|sering|baru"
)
_POLA_NAMA = re.compile(
    r"\b(nama\s+(?:saya|aku|ku)|namaku|panggil\s+(?:aku|saya)|kenalin\s+(?:aku|saya))"
    r"(\s*(?:adalah|itu|:)?\s+)"
    r"([A-Za-z][A-Za-z'.-]*(?:\s+(?!(" + _KATA_HENTI_NAMA + r")\b)[A-Za-z][A-Za-z'.-]*){0,2})",
    re.IGNORECASE,
)


def samarkan_data_pribadi(teks: str) -> HasilPrivasi:
    """Menyamarkan data pribadi (nama, sekolah, alamat, nomor, email, akun, ID) pada teks."""
    hasil = teks
    jenis: list[str] = []

    def _catat(label: str) -> None:
        if label not in jenis:
            jenis.append(label)

    # 1. Email (sebelum @akun agar tidak bertabrakan)
    baru, n = _POLA_EMAIL.subn("[EMAIL]", hasil)
    if n:
        hasil = baru
        _catat("email")

    # 2. Nomor telepon / WhatsApp
    baru, n = _POLA_TELEPON.subn("[NOMOR_TELEPON]", hasil)
    if n:
        hasil = baru
        _catat("nomor telepon")

    # 3. Nomor identitas panjang (NIK / NISN)
    baru, n = _POLA_NOMOR_ID.subn("[NOMOR_ID]", hasil)
    if n:
        hasil = baru
        _catat("nomor identitas")

    # 4. Handle akun media sosial
    baru, n = _POLA_AKUN.subn("[AKUN]", hasil)
    if n:
        hasil = baru
        _catat("akun media sosial")

    # 5. Nama sekolah spesifik
    baru, n = _POLA_SEKOLAH.subn("[SEKOLAH]", hasil)
    if n:
        hasil = baru
        _catat("nama sekolah")

    # 6. Alamat jalan / RT-RW
    baru, n = _POLA_ALAMAT.subn("[ALAMAT]", hasil)
    if n:
        hasil = baru
        _catat("alamat")

    # 7. Perkenalan nama diri
    def _ganti_nama(match: re.Match[str]) -> str:
        awalan, pemisah, calon_nama = match.group(1), match.group(2), match.group(3)
        # Jangan samarkan kalau sudah berupa placeholder
        if calon_nama.startswith("["):
            return match.group(0)
        _catat("nama")
        return f"{awalan}{pemisah}[NAMA]"

    hasil = _POLA_NAMA.sub(_ganti_nama, hasil)

    return HasilPrivasi(teks_aman=hasil, jenis_tersamarkan=jenis)
