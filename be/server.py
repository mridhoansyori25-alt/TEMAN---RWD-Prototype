from contextlib import asynccontextmanager
import json
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from brain import jelaskan_error
from config import (
    BASE_DIR,
    CORS_ORIGINS,
    MAX_PANJANG_PESAN,
    NAMA_BOT,
    RATE_LIMIT_PER_MENIT,
    ambil_api_key,
)
from knowledge import KnowledgeBase
from prompts import PESAN_PEMBUKA
from sessions import RateLimiter, SessionManager


class PermintaanChat(BaseModel):
    pesan: str = Field(..., min_length=1, max_length=MAX_PANJANG_PESAN)
    session_id: str | None = Field(default=None, max_length=128)


class PermintaanReset(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=128)


class ResponsChat(BaseModel):
    session_id: str
    balasan: str
    tingkat_risiko: str
    di_luar_topik: bool = False
    privasi_tersamarkan: list[str] = Field(default_factory=list)
    catatan_privasi: str = ""


def _kunci_klien(request: Request, session_id: str | None) -> str:
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    if forwarded:
        return forwarded
    if request.client and request.client.host:
        return request.client.host
    return session_id or "anon"


def _format_sse(event: str, data: dict) -> str:
    payload = json.dumps(data, ensure_ascii=False)
    return f"event: {event}\ndata: {payload}\n\n"


def buat_app(
    *,
    knowledge: KnowledgeBase | None = None,
    session_manager: SessionManager | None = None,
    rate_limiter: RateLimiter | None = None,
) -> FastAPI:
    """Membuat instance FastAPI ringan yang siap disambungkan ke prototipe UI dan di-deploy."""

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if not hasattr(app.state, "knowledge") or app.state.knowledge is None:
            app.state.knowledge = knowledge or KnowledgeBase()
        if not hasattr(app.state, "sessions") or app.state.sessions is None:
            if session_manager is not None:
                app.state.sessions = session_manager
            else:
                api_key = ambil_api_key(interaktif=False)
                app.state.sessions = SessionManager(
                    knowledge=app.state.knowledge,
                    api_key=api_key,
                )
        if not hasattr(app.state, "limiter") or app.state.limiter is None:
            app.state.limiter = rate_limiter or RateLimiter(
                maks_permintaan=RATE_LIMIT_PER_MENIT
            )
        yield

    app = FastAPI(
        title="API Chatbot Konseling Remaja",
        version="1.0.0",
        lifespan=lifespan,
    )

    # Simpan objek yang disuntikkan langsung (berguna untuk pengujian)
    app.state.knowledge = knowledge
    app.state.sessions = session_manager
    app.state.limiter = rate_limiter

    app.add_middleware(
        CORSMiddleware,
        allow_origins=CORS_ORIGINS,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    @app.get("/health")
    def health():
        kb: KnowledgeBase = app.state.knowledge
        sm: SessionManager = app.state.sessions
        return {
            "status": "ok",
            "nama_bot": NAMA_BOT,
            "materi_file": len(kb.daftar_file),
            "materi_bagian": len(kb.potongan),
            "sesi_aktif": sm.jumlah_aktif(),
        }

    @app.get("/api/info")
    def info():
        kb: KnowledgeBase = app.state.knowledge
        return {
            "nama_bot": NAMA_BOT,
            "pesan_pembuka": PESAN_PEMBUKA.strip(),
            "jumlah_materi": len(kb.daftar_file),
            "batas_karakter_pesan": MAX_PANJANG_PESAN,
            "catatan_privasi": (
                "Tanpa login dan tanpa menyimpan arsip curhatan permanen. "
                "Data pribadi seperti nama, sekolah, alamat, nomor telepon, dan email "
                "disamarkan otomatis sebelum diproses AI."
            ),
        }

    @app.post("/api/session/reset")
    def reset_session(body: PermintaanReset):
        sm: SessionManager = app.state.sessions
        berhasil = sm.reset_sesi(body.session_id)
        return {"status": "ok", "session_id": body.session_id, "ditemukan": berhasil}

    @app.post("/api/chat", response_model=ResponsChat)
    def chat(body: PermintaanChat, request: Request):
        pesan = body.pesan.strip()
        if not pesan:
            raise HTTPException(status_code=422, detail="Pesan tidak boleh kosong.")

        limiter: RateLimiter = app.state.limiter
        if not limiter.izinkan(_kunci_klien(request, body.session_id)):
            raise HTTPException(
                status_code=429,
                detail="Terlalu banyak pesan dalam 1 menit. Tunggu sebentar lalu coba lagi ya.",
            )

        sm: SessionManager = app.state.sessions
        sid, bot = sm.ambil_atau_buat(body.session_id)
        hasil_privasi, hasil_keamanan = bot.periksa_pesan(pesan)

        if hasil_keamanan.adalah_krisis:
            rujukan = bot.catat_krisis(hasil_privasi.teks_aman, hasil_keamanan)
            return ResponsChat(
                session_id=sid,
                balasan=rujukan,
                tingkat_risiko=hasil_keamanan.tingkat_risiko,
                privasi_tersamarkan=hasil_privasi.jenis_tersamarkan,
                catatan_privasi=hasil_privasi.catatan_singkat(),
            )

        if hasil_keamanan.di_luar_topik and hasil_keamanan.pesan_rujukan:
            return ResponsChat(
                session_id=sid,
                balasan=hasil_keamanan.pesan_rujukan,
                tingkat_risiko=hasil_keamanan.tingkat_risiko,
                di_luar_topik=True,
                privasi_tersamarkan=hasil_privasi.jenis_tersamarkan,
                catatan_privasi=hasil_privasi.catatan_singkat(),
            )

        try:
            balasan, _ = bot.kirim_pesan(hasil_privasi.teks_aman)
        except Exception as e:
            raise HTTPException(status_code=503, detail=jelaskan_error(e)) from e

        return ResponsChat(
            session_id=sid,
            balasan=balasan,
            tingkat_risiko=hasil_keamanan.tingkat_risiko,
            privasi_tersamarkan=hasil_privasi.jenis_tersamarkan,
            catatan_privasi=hasil_privasi.catatan_singkat(),
        )

    @app.post("/api/chat/stream")
    def chat_stream(body: PermintaanChat, request: Request):
        pesan = body.pesan.strip()
        if not pesan:
            raise HTTPException(status_code=422, detail="Pesan tidak boleh kosong.")

        limiter: RateLimiter = app.state.limiter
        if not limiter.izinkan(_kunci_klien(request, body.session_id)):
            raise HTTPException(
                status_code=429,
                detail="Terlalu banyak pesan dalam 1 menit. Tunggu sebentar lalu coba lagi ya.",
            )

        sm: SessionManager = app.state.sessions
        sid, bot = sm.ambil_atau_buat(body.session_id)
        hasil_privasi, hasil_keamanan = bot.periksa_pesan(pesan)

        meta = {
            "session_id": sid,
            "tingkat_risiko": hasil_keamanan.tingkat_risiko,
            "di_luar_topik": hasil_keamanan.di_luar_topik,
            "privasi_tersamarkan": hasil_privasi.jenis_tersamarkan,
            "catatan_privasi": hasil_privasi.catatan_singkat(),
        }

        def generator():
            yield _format_sse("meta", meta)

            if hasil_keamanan.adalah_krisis:
                rujukan = bot.catat_krisis(hasil_privasi.teks_aman, hasil_keamanan)
                yield _format_sse("token", {"teks": rujukan})
                yield _format_sse("done", {"session_id": sid})
                return

            if hasil_keamanan.di_luar_topik and hasil_keamanan.pesan_rujukan:
                yield _format_sse("token", {"teks": hasil_keamanan.pesan_rujukan})
                yield _format_sse("done", {"session_id": sid})
                return

            try:
                for potongan, _ in bot.stream_pesan(hasil_privasi.teks_aman):
                    yield _format_sse("token", {"teks": potongan})
                yield _format_sse("done", {"session_id": sid})
            except Exception as e:
                yield _format_sse("error", {"pesan": jelaskan_error(e)})

        return StreamingResponse(
            generator(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "X-Accel-Buffering": "no",
            },
        )

    # Jika folder web/ sudah berisi prototipe UI statis, otomatis dilayani di "/"
    folder_web = Path(BASE_DIR) / "web"
    if folder_web.is_dir():
        app.mount("/", StaticFiles(directory=str(folder_web), html=True), name="web")

    return app


app = buat_app()
