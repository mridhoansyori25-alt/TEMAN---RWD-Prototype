# Chatbot Konseling Remaja (NVIDIA NIM + Knowledge Markdown)

Backend modular dan ringan untuk chatbot konseling awal remaja terkait perundungan (*bullying*), tekanan sebaya, dan materi edukasi remaja. Mendukung mode **terminal** (`main.py`) dan **Web API** (`server.py` berbasis FastAPI) yang siap disambungkan ke antarmuka web serta di-deploy tanpa database permanen.

## Struktur Folder

```text
be/
├── .env.example          # Contoh konfigurasi NVIDIA_API_KEY & pengaturan server
├── .gitignore            # Mengabaikan .env, .venv, cache Python, dan materi_asli/
├── .dockerignore         # Mengabaikan berkas besar/lokal saat build Docker
├── Dockerfile            # Container ringan Python 3.12-slim siap deploy
├── Procfile              # Perintah start untuk Render / Railway / PaaS
├── requirements.txt      # Dependensi ringan: openai, python-dotenv, fastapi, uvicorn
├── config.py             # Pengaturan NVIDIA NIM, daftar model, nama bot, & batas server
├── prompts.py            # System prompt (alur bullying & batas ruang lingkup)
├── privacy.py            # Penyamaran otomatis data pribadi sebelum dikirim ke AI
├── safety.py             # Deteksi krisis bahasa sehari-hari, anti false-positive, & batas topik
├── knowledge.py          # Pencarian materi Markdown (BM25 + normalisasi imbuhan + sinonim)
├── brain.py              # Koneksi NVIDIA NIM, memori keselamatan sesi, retry, & fallback model
├── sessions.py           # Pengelola sesi sementara per pengguna (TTL) & pembatas spam
├── main.py               # Antarmuka terminal (CLI)
├── server.py             # Pintu Web API (REST + SSE streaming) untuk frontend web
├── materi/               # Materi edukasi dalam format Markdown (.md), ringan (~404 KB)
└── tests/                # Pengujian otomatis lokal (unittest)
```

## Cara Menjalankan

### 1. Siapkan environment & instal library

Dari folder utama proyek, jalankan perintah ini di PowerShell.
```powershell
cd .\be
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Isi `NVIDIA_API_KEY` di file `.env` (salin dari `.env.example`) atau di Environment Variables Windows.

### 2. Mode Terminal (uji coba cepat)

```powershell
.\.venv\Scripts\python.exe main.py
```

Perintah di dalam terminal: `materi`, `reload`, `reset`, `keluar`.

### 3. Mode Web API (untuk disambungkan ke UI Web)

```powershell
.\.venv\Scripts\python.exe -m uvicorn server:app --reload --port 8000
```

Jika nanti ada folder `web/` berisi prototipe HTML/CSS/JS statis di dalam `be/`, server otomatis menampilkannya di `http://127.0.0.1:8000/`.

## Kontrak Endpoint Web API (`server.py`)

| Method & Path | Fungsi |
|---|---|
| `GET /health` | Cek kesehatan server, jumlah materi, dan jumlah sesi aktif |
| `GET /api/info` | Info publik bot (nama, pesan pembuka, catatan privasi, batas karakter) |
| `POST /api/chat` | Kirim `{"pesan": "...", "session_id": "..."}`, terima jawaban JSON |
| `POST /api/chat/stream` | Sama seperti `/api/chat`, tetapi mengirim *streaming* SSE (`meta`, `token`, `done`, `error`) |
| `POST /api/session/reset` | Bersihkan riwayat dan status sesi untuk `{"session_id": "..."}` |

## Menjalankan Pengujian Otomatis

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

## Catatan Deploy & Keamanan

Gunakan `be` sebagai direktori kerja layanan backend dan `fe` untuk frontend. Untuk membangun image backend dari folder utama, jalankan `docker build -t teman-be ./be`.

- **Tanpa login dan tanpa database permanen:** Riwayat sesi hanya disimpan sementara di RAM (`SESSION_TTL_DETIK`, bawaan 30 menit) dan otomatis terhapus.
- **Penyamaran data pribadi:** Nama perkenalan, sekolah, alamat, nomor telepon/WA, email, akun `@username`, dan nomor identitas panjang disamarkan otomatis oleh `privacy.py` sebelum dikirim ke API NVIDIA.
- **Model publik NVIDIA NIM:** Default menggunakan `nvidia/nemotron-3.5-lightning-30b-a3b` (mode berpikir dimatikan agar cepat) dengan cadangan `thinkingmachines/inkling-2-mini`. Pengguna lain yang melakukan clone cukup memasang `NVIDIA_API_KEY` mereka sendiri.
- **Sebelum rilis publik:** Ganti `CORS_ORIGINS` dari `*` ke domain frontend kamu, gunakan `NVIDIA_API_KEY` khusus produksi, dan verifikasi nomor rujukan layanan resmi bersama guru BK atau konselor profesional.
