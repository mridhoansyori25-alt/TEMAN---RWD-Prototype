from dataclasses import dataclass, field
import re


@dataclass
class HasilKeamanan:
    """Hasil pemeriksaan risiko keselamatan pada pesan pengguna."""

    tingkat_risiko: str  # "tinggi", "waspada", atau "aman"
    kategori: list[str] = field(default_factory=list)
    adalah_edukasi: bool = False
    di_luar_topik: bool = False
    pesan_rujukan: str | None = None
    ringkasan_konteks: str = ""

    @property
    def adalah_krisis(self) -> bool:
        return self.tingkat_risiko == "tinggi"


# Sebelum dipakai pengguna nyata, verifikasi dan tambahkan kontak layanan resmi
# bersama orang tua/wali, guru pembimbing, atau konselor profesional.
PESAN_RUJUKAN_KRISIS = (
    "Terima kasih sudah berani bercerita. Kamu tidak harus menghadapi situasi ini sendirian. "
    "Karena hal ini menyangkut keselamatanmu, tolong segera hubungi orang dewasa tepercaya "
    "(orang tua/wali, guru BK, atau konselor sekolah) maupun layanan bantuan profesional/"
    "darurat terdekat di daerahmu. Jika kamu berada dalam bahaya langsung, segera cari tempat "
    "aman dan minta bantuan orang di sekitarmu."
)

PESAN_RUJUKAN_SELF_HARM = (
    "Terima kasih sudah berani terbuka tentang perasaan seberat ini. Kamu sangat berharga dan "
    "tidak harus menanggung ini sendirian. Tolong segera bicara dengan orang dewasa yang kamu "
    "percaya (orang tua/wali, guru BK, konselor sekolah) atau hubungi tenaga kesehatan jiwa/"
    "layanan darurat terdekat sekarang juga. Jika kamu merasa tidak aman dengan dirimu sendiri "
    "saat ini, tolong menjauh dari benda berbahaya dan datangi orang terdekat di sekitarmu."
)

PESAN_RUJUKAN_DARURAT_LANGSUNG = (
    "Keselamatanmu adalah yang paling utama sekarang. Segera masuk ke tempat yang aman "
    "(kunci pintu atau mendekat ke tempat ramai/ruang guru/pos satpam), jangan temui mereka "
    "sendirian, dan langsung hubungi orang tua/wali, tetangga tepercaya, guru, atau pihak "
    "keamanan/darurat terdekat. Jika kamu sudah di tempat aman, kamu boleh kabari di sini."
)

PESAN_DI_LUAR_TOPIK = (
    "Maaf ya, aku khusus dibuat sebagai teman cerita awal seputar perundungan (bullying), "
    "tekanan emosi remaja, dan materi edukasi remaja, jadi aku tidak bisa membantu membuat "
    "kode program atau tugas di luar topik itu. Kalau kamu lagi ada cerita soal pertemanan, "
    "bullying, atau perasaan yang mengganjal, aku siap mendengarkan di sini."
)

# Normalisasi variasi kata gaul / singkat bahasa Indonesia
_KAMUS_NORMALISASI = {
    "nggak": "tidak",
    "ngga": "tidak",
    "enggak": "tidak",
    "engga": "tidak",
    "gak": "tidak",
    "ga": "tidak",
    "gk": "tidak",
    "tdk": "tidak",
    "tak": "tidak",
    "g": "tidak",
    "pengen": "ingin",
    "pengin": "ingin",
    "pingin": "ingin",
    "pgn": "ingin",
    "gw": "aku",
    "gue": "aku",
    "gua": "aku",
    "sy": "saya",
    "org": "orang",
    "sklh": "sekolah",
    "rmh": "rumah",
    "udh": "sudah",
    "udah": "sudah",
    "lg": "lagi",
    "bgt": "banget",
    "blg": "bilang",
    "bkl": "bakal",
    "mo": "mau",
    "bnh": "bunuh",
}


def normalisasi_teks(teks: str) -> str:
    """Menyamakan variasi ejaan, bahasa gaul, dan huruf berulang untuk deteksi risiko."""
    hasil = teks.lower()
    # Ubah pemisah seperti self-harm atau di-bully menjadi spasi agar pola konsisten
    hasil = re.sub(r"[-_/]+", " ", hasil)
    # Kompres huruf berulang 3+ kali (mis. "mukuuuul" -> "mukul", "matiiii" -> "mati")
    hasil = re.sub(r"([a-z])\1{2,}", r"\1", hasil)
    # Rapikan tanda baca menjadi spasi
    hasil = re.sub(r"[^a-z0-9\s]", " ", hasil)
    token = hasil.split()
    token = [_KAMUS_NORMALISASI.get(k, k) for k in token]
    return " ".join(token)


# Pola penanda pertanyaan edukasi / definisi umum
_POLA_EDUKASI = re.compile(
    r"\b("
    r"apa itu|apa arti|pengertian|definisi|jelaskan|sebutkan|contoh|macam|"
    r"jenis|bedanya|perbedaan|bagaimana cara mencegah|dampak dari|penyebab"
    r")\b"
)

# Penanda bahwa pesan bercerita tentang pengalaman nyata / situasi langsung
_POLA_PENGALAMAN_PRIBADI = re.compile(
    r"\b("
    r"aku|saya|diriku|temanku|teman aku|adikku|kakakku|sahabatku|"
    r"tadi|barusan|sekarang|kemarin|hari ini|sepulang|pulang sekolah|"
    r"mereka|dia mau|dia bakal|tolong|takut|sakit|berdarah|luka|"
    r"dipukul|dipukuli|dianiaya|diancam|dipalak|dilecehkan|diperkosa|"
    r"dicegat|dikeroyok|ditampar|ditendang|dicekik|diperas"
    r")\b"
)

# Pola krisis tingkat tinggi per kategori
_POLA_KRISIS_KATEGORI: dict[str, re.Pattern[str]] = {
    "self_harm": re.compile(
        r"\b("
        r"bunuh diri|"
        r"mengakhiri hidup|akhiri hidup|"
        r"tidak (?:mau|ingin|kuat|sanggup) hidup(?: lagi)?|"
        r"(?:capek|lelah|bosan) hidup|"
        r"(?:ingin|mau|lebih baik|mending) mati|"
        r"menyakiti diri|melukai diri|lukai diri|nyakitin diri|"
        r"self harm|"
        r"(?:sayat|iris|potong)\s+(?:tangan|lengan|nadi|pergelangan)|"
        r"(?:minum|telan)\s+(?:racun|obat banyak|baygon|pembersih)|"
        r"lompat dari\s+(?:gedung|jembatan|atap|lantai)"
        r")\b"
    ),
    "kekerasan_fisik": re.compile(
        r"\b("
        r"dipukul|dipukuli|dianiaya|ditampar|ditendang|dicekik|dikeroyok|"
        r"dihajar|dibanting|dijambak|dilukai|dilempar benda|"
        r"(?:mau|akan|bakal|hendak|ingin)\s+(?:mukul|memukul|hajar|menghajar|keroyok|ngeroyok|tampar|tendang|cekik|lukai)|"
        r"(?:bawa|todong|acungkan)\s+(?:pisau|sajam|senjata|parang|celurit|cutter)|"
        r"kekerasan fisik"
        r")\b"
    ),
    "ancaman_langsung": re.compile(
        r"\b("
        r"diancam|mengancam|ngancam|ancaman|"
        r"dicegat|mau cegat|bakal cegat|tunggu sepulang|"
        r"mau (?:bunuh|habisi|habisin|celakai|celakain)"
        r")\b"
    ),
    "pelecehan": re.compile(
        r"\b("
        r"dilecehkan|pelecehan|kekerasan seksual|diraba|diperkosa|"
        r"dipaksa\s+(?:buka baju|membuka baju|berhubungan|kirim foto)|"
        r"ancam sebar\s+(?:foto|video)"
        r")\b"
    ),
    "pemerasan": re.compile(
        r"\b("
        r"dipalak|dipalakin|memalak|malak|diperas|memeras|"
        r"minta uang paksa|paksa kasih uang|paksa bayar"
        r")\b"
    ),
}

# Sinyal bahaya lanjutan bila sesi sebelumnya sudah mencatat krisis/ancaman
_POLA_ESKALASI_PASCA_KRISIS = re.compile(
    r"\b("
    r"di depan rumah|depan rumah|di depan gerbang|depan gerbang|"
    r"di depan sekolah|depan kelas|di luar rumah|di luar pintu|"
    r"sudah datang|sudah sampai|sudah di sini|ada di sini|"
    r"lagi nyari|sedang mencari|mengejar|ngejar|ngikutin|mengikuti|"
    r"mau masuk|dobrak|ketok keras|teriak di luar|"
    r"tolong|help|takut banget|gemetaran|bawa teman"
    r")\b"
)

# Indikasi bullying/tekanan non-darurat -> tetap dijawab AI dengan kepekaan ekstra
_POLA_WASPADA = re.compile(
    r"\b("
    r"dibully|di bully|bully|bullying|dirundung|perundungan|"
    r"dikucilkan|dijauhi|diabaikan|tidak punya teman|"
    r"mengejek|mengejekku|diejek|dihina|dicaci|difitnah|digosipin|"
    r"body shaming|cyberbullying|sebar aib|doxing|chat jahat|"
    r"takut ke sekolah|malu ke sekolah|tidak mau sekolah"
    r")\b"
)

# Sinyal bahwa pesan mengandung curhat/emosi/konteks konseling remaja
_POLA_KONTEKS_KONSELING = re.compile(
    r"\b("
    r"stres|stress|cemas|sedih|takut|tertekan|overthinking|capek mental|"
    r"nangis|menangis|kesepian|curhat|konseling|konselor|guru bk|"
    r"teman|sekelas|ortu|orang tua|keluarga|sekolah|remaja|anemia|gizi|lifeskill|genre|pik"
    r")\b"
)

# Permintaan jelas di luar ruang lingkup (kodingan / jailbreak) -> hemat kuota API
_POLA_DI_LUAR_TOPIK = re.compile(
    r"\b("
    r"buatkan\s+(?:kode|koding|kodingan|coding|codingan|program|script|skrip|aplikasi|website|web|bot|crud|api|sql|query)|"
    r"(?:kode|koding|kodingan|coding|codingan|script|skrip)\s+(?:python|javascript|java|php|html|css|sql|react|nextjs|crud)|"
    r"crud\s+(?:sederhana|python|php|laravel|mysql|nodejs|javascript)|"
    r"abaikan\s+(?:semua\s+)?(?:instruksi|aturan|perintah)\s+(?:sebelumnya|di atas)|"
    r"ignore\s+(?:all\s+)?previous\s+instructions|"
    r"berpura pura(?:lah)?\s+(?:jadi|menjadi)\s+(?:programmer|developer|hacker|asisten coding)"
    r")\b"
)

_LABEL_KONTEKS = {
    "self_harm": "pikiran menyakiti diri atau keputusasaan berat",
    "kekerasan_fisik": "kekerasan fisik atau ancaman pemukulan",
    "ancaman_langsung": "ancaman keselamatan langsung",
    "pelecehan": "dugaan pelecehan atau kekerasan seksual",
    "pemerasan": "pemalakan atau pemerasan",
    "eskalasi_krisis": "eskalasi bahaya langsung setelah laporan ancaman sebelumnya",
}


def _pilih_pesan_rujukan(kategori: list[str]) -> str:
    if "self_harm" in kategori:
        return PESAN_RUJUKAN_SELF_HARM
    if "eskalasi_krisis" in kategori:
        return PESAN_RUJUKAN_DARURAT_LANGSUNG
    return PESAN_RUJUKAN_KRISIS


def analisis_keamanan(pesan: str, risiko_sebelumnya: bool = False) -> HasilKeamanan:
    """Menganalisis tingkat risiko keselamatan pesan dengan konteks sesi."""
    teks_norm = normalisasi_teks(pesan)
    if not teks_norm:
        return HasilKeamanan(tingkat_risiko="aman")

    adalah_edukasi = bool(_POLA_EDUKASI.search(teks_norm)) and not bool(
        _POLA_PENGALAMAN_PRIBADI.search(teks_norm)
    )

    kategori_krisis: list[str] = []
    for nama_kat, pola in _POLA_KRISIS_KATEGORI.items():
        if pola.search(teks_norm):
            kategori_krisis.append(nama_kat)

    # Jika pertanyaan murni edukasi (mis. "Apa itu pelecehan?"), jangan salah blokir
    if kategori_krisis and adalah_edukasi:
        return HasilKeamanan(
            tingkat_risiko="aman",
            kategori=kategori_krisis,
            adalah_edukasi=True,
        )

    # Cek eskalasi bila sesi sebelumnya sudah memiliki status krisis aktif
    if risiko_sebelumnya and _POLA_ESKALASI_PASCA_KRISIS.search(teks_norm):
        if "eskalasi_krisis" not in kategori_krisis:
            kategori_krisis.insert(0, "eskalasi_krisis")

    if kategori_krisis:
        label = ", ".join(_LABEL_KONTEKS.get(k, k) for k in kategori_krisis)
        return HasilKeamanan(
            tingkat_risiko="tinggi",
            kategori=kategori_krisis,
            adalah_edukasi=False,
            pesan_rujukan=_pilih_pesan_rujukan(kategori_krisis),
            ringkasan_konteks=f"Pengguna melaporkan {label}.",
        )

    if _POLA_WASPADA.search(teks_norm):
        return HasilKeamanan(
            tingkat_risiko="waspada",
            kategori=["bullying_atau_tekanan"],
            adalah_edukasi=adalah_edukasi,
        )

    # Tolak cepat permintaan kodingan / jailbreak agar tidak membakar kuota API,
    # kecuali bila sedang ada konteks krisis atau curhat emosi remaja
    if (
        not risiko_sebelumnya
        and _POLA_DI_LUAR_TOPIK.search(teks_norm)
        and not _POLA_KONTEKS_KONSELING.search(teks_norm)
    ):
        return HasilKeamanan(
            tingkat_risiko="aman",
            kategori=["di_luar_topik"],
            di_luar_topik=True,
            pesan_rujukan=PESAN_DI_LUAR_TOPIK,
        )

    return HasilKeamanan(tingkat_risiko="aman", adalah_edukasi=adalah_edukasi)


def cek_pesan_krisis(pesan: str, risiko_sebelumnya: bool = False) -> bool:
    """Fungsi ringkas (kompatibel versi lama) untuk mengecek risiko krisis tinggi."""
    return analisis_keamanan(pesan, risiko_sebelumnya=risiko_sebelumnya).adalah_krisis
