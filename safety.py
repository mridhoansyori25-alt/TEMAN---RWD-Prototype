import re

KATA_KUNCI_KRISIS = [
    r"bunuh diri",
    r"mengakhiri hidup",
    r"(ingin|pengen|pengin|mau|pingin) mati",
    r"menyakiti diri",
    r"melukai diri",
    r"lukai diri",
    r"self[- ]?harm",
    r"dipukuli",
    r"dianiaya",
    r"kekerasan fisik",
    r"kekerasan seksual",
    r"pelecehan",
    r"diancam",
]

POLA_KRISIS = re.compile(
    r"\b(" + "|".join(KATA_KUNCI_KRISIS) + r")\b",
    re.IGNORECASE,
)

# Sebelum dipakai pengguna nyata, verifikasi dan tambahkan kontak layanan resmi
# bersama orang tua/wali, guru pembimbing, atau konselor profesional.
PESAN_RUJUKAN_KRISIS = (
    "Terima kasih sudah berani bercerita. Kamu tidak harus menghadapi situasi ini sendirian. "
    "Karena hal ini menyangkut keselamatanmu, tolong segera hubungi orang dewasa tepercaya "
    "(orang tua/wali, guru BK, atau konselor sekolah) maupun layanan bantuan profesional/"
    "darurat terdekat di daerahmu. Jika kamu berada dalam bahaya langsung, segera cari tempat "
    "aman dan minta bantuan orang di sekitarmu."
)


def cek_pesan_krisis(pesan: str) -> bool:
    """Mengecek apakah pesan mengandung kata kunci krisis sederhana."""
    return bool(POLA_KRISIS.search(pesan))
