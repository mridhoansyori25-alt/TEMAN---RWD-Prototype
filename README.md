# TEMAN

**TEMAN** (*Teknologi Empati untuk Mendampingi Anak dan Remaja*) adalah prototipe aplikasi web dan backend AI untuk pendampingan awal remaja terkait perundungan (*bullying*), tekanan sebaya, dan edukasi remaja.

Pengguna dapat membaca materi, mengakses bantuan cepat, atau mulai bercerita tanpa perlu membuat akun maupun mengisi identitas pribadi.

## Fitur Utama

- **Ruang Percakapan Tanpa Login (`/chat`)**: Bercerita dengan pilihan pembuka yang bisa diubah, indikator proses menjawab, dan tombol akhiri sesi kapan saja.
- **Penjelasan Privasi Sebelum Mulai (`/mulai`)**: Ringkasan singkat tentang cara kerja sesi sementara dan batas layanan AI sebelum percakapan dimulai.
- **Materi Edukasi & Bantuan Cepat (`/materi`, `/bantuan`)**: Akses bacaan terstruktur dan daftar rujukan bantuan tanpa harus memulai chat.
- **Mode Simulasi Lokal & Mode AI Penuh**: Frontend dapat langsung dicoba tanpa menyalakan backend, lalu otomatis beralih ke AI saat server FastAPI aktif.
- **Penjaga Privasi & Deteksi Krisis (`be/`)**: Penyamaran otomatis data pribadi (nama perkenalan, nomor telepon, email, akun, alamat) sebelum dikirim ke API AI, serta deteksi kondisi darurat untuk segera mengarahkan ke bantuan manusia.

## Struktur Proyek

```text
project-rwd-bully/
├── fe/                 # Frontend Next.js (UI/UX, maskot Baby Enggang, alur U1-U6)
│   ├── app/            # Halaman web (/, /mulai, /chat, /materi, /bantuan, /akhiri)
│   ├── components/     # Komponen antarmuka, animasi, dan navigasi
│   └── public/         # Aset visual dan maskot
├── be/                 # Backend FastAPI + pencarian materi Markdown (BM25)
│   ├── server.py       # Web API (REST + SSE streaming)
│   ├── brain.py        # Koneksi NVIDIA NIM, retry, dan fallback model
│   ├── safety.py       # Deteksi krisis dan batasan topik
│   ├── privacy.py      # Penyamaran data pribadi sebelum dikirim ke AI
│   ├── knowledge.py    # Indeks pencarian materi edukasi
│   ├── materi/         # Kumpulan materi edukasi dalam format Markdown
│   └── tests/          # Pengujian otomatis backend
└── README.md
```

## Teknologi

| Bagian | Teknologi |
|---|---|
| **Frontend (`fe/`)** | Next.js 16, React 19, TypeScript, Tailwind CSS v4, Motion, GSAP, Plus Jakarta Sans |
| **Backend (`be/`)** | Python 3.12, FastAPI, Uvicorn, OpenAI SDK (NVIDIA NIM), python-dotenv |

## Cara Menjalankan di Komputer Lokal

### 1. Menjalankan Frontend Saja (Mode Simulasi Lokal)

Cocok untuk meninjau tampilan, animasi, dan alur percakapan tanpa perlu menyiapkan API key.

```powershell
cd fe
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

### 2. Menjalankan Frontend + Backend AI Bersamaan

Buka dua terminal terpisah:

**Terminal 1 (Backend di port `8000`):**

```powershell
cd be
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Salin `be/.env.example` menjadi `be/.env`, lalu isi `NVIDIA_API_KEY` dengan API key NVIDIA NIM milikmu. Setelah itu jalankan server:

```powershell
.\.venv\Scripts\python.exe -m uvicorn server:app --reload --port 8000
```

**Terminal 2 (Frontend di port `3000`):**

```powershell
cd fe
npm install
npm run dev
```

Saat backend aktif di `http://127.0.0.1:8000`, frontend akan otomatis mendeteksi `/health` dan beralih dari mode simulasi ke mode AI.

## Panduan Singkat Deploy

- **Frontend (Vercel):** Impor repository ini, setel **Root Directory** ke `fe`, lalu tambahkan environment variable `NEXT_PUBLIC_API_URL` menuju URL backend (opsional jika masih ingin mode simulasi).
- **Backend (Render / Railway / Docker):** Setel **Root Directory** ke `be` (atau bangun dari `./be/Dockerfile`), isi `NVIDIA_API_KEY`, dan ubah `CORS_ORIGINS` dari `*` ke domain frontend kamu.

## Dokumentasi Detail

- Dokumentasi Frontend: [`fe/README.md`](./fe/README.md)
- Dokumentasi Backend & Kontrak API: [`be/README.md`](./be/README.md)

## Catatan & Batasan Layanan

Proyek ini merupakan **prototipe** dan bukan pengganti layanan medis, diagnosis psikologis, konseling profesional, maupun layanan darurat. Jika berada dalam kondisi bahaya atau krisis, segera hubungi orang dewasa tepercaya, guru BK, konselor, atau layanan bantuan darurat setempat.