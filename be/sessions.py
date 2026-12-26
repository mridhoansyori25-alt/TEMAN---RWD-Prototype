from collections import OrderedDict, deque
from dataclasses import dataclass
import threading
import time
import uuid

from openai import OpenAI

from brain import ChatbotBrain, buat_client_openai
from config import MAKS_SESI_AKTIF, RATE_LIMIT_PER_MENIT, SESSION_TTL_DETIK
from knowledge import KnowledgeBase


@dataclass
class _EntriSesi:
    bot: ChatbotBrain
    terakhir_aktif: float


class SessionManager:
    """Mengelola sesi chat sementara per pengguna di RAM tanpa database permanen.

    Semua sesi berbagi satu KnowledgeBase dan satu client OpenAI agar hemat memori
    saat berjalan di server kecil (512 MB RAM).
    """

    def __init__(
        self,
        knowledge: KnowledgeBase,
        api_key: str = "",
        client: OpenAI | None = None,
        ttl_detik: int = SESSION_TTL_DETIK,
        maks_sesi: int = MAKS_SESI_AKTIF,
        daftar_model: list[str] | None = None,
    ) -> None:
        self.knowledge = knowledge
        self.client = client if client is not None else buat_client_openai(api_key)
        self.ttl_detik = ttl_detik
        self.maks_sesi = maks_sesi
        self.daftar_model = daftar_model
        self._sesi: OrderedDict[str, _EntriSesi] = OrderedDict()
        self._lock = threading.Lock()

    def _bersihkan_kedaluwarsa(self, sekarang: float) -> None:
        kadaluwarsa = [
            sid
            for sid, entri in self._sesi.items()
            if sekarang - entri.terakhir_aktif > self.ttl_detik
        ]
        for sid in kadaluwarsa:
            del self._sesi[sid]

    def ambil_atau_buat(self, session_id: str | None = None) -> tuple[str, ChatbotBrain]:
        """Mengambil sesi yang ada atau membuat sesi baru yang aman dan terisolasi."""
        sekarang = time.monotonic()
        sid = (session_id or "").strip()
        if not sid or len(sid) > 128:
            sid = uuid.uuid4().hex

        with self._lock:
            self._bersihkan_kedaluwarsa(sekarang)
            entri = self._sesi.get(sid)
            if entri is not None:
                entri.terakhir_aktif = sekarang
                self._sesi.move_to_end(sid)
                return sid, entri.bot

            # Jika kapasitas penuh, buang sesi paling lama tidak aktif agar RAM tetap terkendali
            while len(self._sesi) >= self.maks_sesi:
                self._sesi.popitem(last=False)

            bot = ChatbotBrain(
                knowledge=self.knowledge,
                daftar_model=self.daftar_model,
                client=self.client,
            )
            self._sesi[sid] = _EntriSesi(bot=bot, terakhir_aktif=sekarang)
            return sid, bot

    def reset_sesi(self, session_id: str) -> bool:
        """Menghapus riwayat dan status keselamatan untuk satu sesi."""
        sid = (session_id or "").strip()
        if not sid:
            return False
        with self._lock:
            entri = self._sesi.get(sid)
            if entri is None:
                return False
            entri.bot.reset_riwayat()
            entri.terakhir_aktif = time.monotonic()
            return True

    def jumlah_aktif(self) -> int:
        with self._lock:
            self._bersihkan_kedaluwarsa(time.monotonic())
            return len(self._sesi)


class RateLimiter:
    """Pembatas permintaan ringan di memori untuk mencegah spam dan menjaga kuota API."""

    def __init__(
        self,
        maks_permintaan: int = RATE_LIMIT_PER_MENIT,
        jendela_detik: float = 60.0,
    ) -> None:
        self.maks_permintaan = maks_permintaan
        self.jendela_detik = jendela_detik
        self._jejak: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def izinkan(self, kunci: str) -> bool:
        """Mengembalikan True jika permintaan masih di bawah batas, False jika melebihi."""
        sekarang = time.monotonic()
        batas_waktu = sekarang - self.jendela_detik

        with self._lock:
            antrean = self._jejak.get(kunci)
            if antrean is None:
                antrean = deque()
                self._jejak[kunci] = antrean

            while antrean and antrean[0] <= batas_waktu:
                antrean.popleft()

            if len(antrean) >= self.maks_permintaan:
                return False

            antrean.append(sekarang)

            # Bersihkan kunci kosong sesekali agar dict tidak membesar
            if len(self._jejak) > 500:
                kosong = [
                    k for k, q in self._jejak.items() if not q or q[-1] <= batas_waktu
                ]
                for k in kosong:
                    del self._jejak[k]

            return True
