# Chatbot Konseling Remaja (Versi NVIDIA NIM + Knowledge Materi)

Struktur proyek Python modular untuk prototipe chatbot konseling remaja menggunakan **NVIDIA NIM API** (kompatibel dengan library `openai`) dan dukungan pembacaan **materi dari instansi** (`.txt`, `.md`, `.pdf`, `.docx`).

## Struktur Folder

```text
CHATBOTKONSELING/
├── .env                  # Menyimpan NVIDIA_API_KEY (rahasia, jangan dibagikan)
├── .env.example          # Contoh format isi .env
├── .gitignore            # Mengabaikan .env, .venv, dan cache Python di Git
├── README.md             # Panduan penggunaan
├── requirements.txt      # Library: openai, python-dotenv, pypdf, python-docx
├── config.py             # Pengaturan NVIDIA API, daftar model, dan batas knowledge
├── prompts.py            # System prompt (termasuk aturan acuan materi) & sapaan
├── safety.py             # Filter kata kunci krisis awal & pesan rujukan keamanan
├── knowledge.py          # Membaca dokumen di folder materi/ dan mencari bagian relevan
├── brain.py              # Koneksi NVIDIA NIM API, riwayat chat, retry, & fallback model
├── main.py               # File utama untuk menjalankan chatbot di terminal
└── materi/               # Taruh file materi instansi (.txt, .md, .pdf, .docx) di sini
    └── contoh_materi.txt # Contoh file materi (boleh dihapus/diganti)
```

## Cara Menjalankan

1. **Ekstrak** file ZIP ini, lalu buka folder `CHATBOTKONSELING` di VS Code (**File -> Open Folder...**).
2. **Isi API key NVIDIA** di file `.env`:
   ganti `nvapi-PASTE_API_KEY_NVIDIA_KAMU_DI_SINI` dengan API key NVIDIA milikmu (tanpa tanda kutip dan tanpa spasi di sekitar `=`).
   *(Di macOS/Linux, file `.env` biasanya tersembunyi di Finder/File Manager, tetapi tetap terlihat di Explorer VS Code.)*
3. **Buat virtual environment, instal library, dan jalankan:**

   **Windows (PowerShell):**
   ```powershell
   py -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   .\.venv\Scripts\python.exe main.py
   ```
   *(Jika perintah `py` tidak dikenali, ganti dengan `python` atau pastikan Python terpasang dengan opsi **Add python.exe to PATH**.)*

   **macOS / Linux:**
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   python -m pip install -r requirements.txt
   python main.py
   ```

## Cara Memasukkan Materi Instansi

1. Salin file materi (`.txt`, `.md`, `.pdf`, atau `.docx`) ke dalam folder **`materi/`**.
2. Hapus `materi/contoh_materi.txt` jika sudah tidak dibutuhkan.
3. Jika chatbot sedang berjalan, ketik `reload` lalu tekan Enter agar materi baru langsung terbaca (atau jalankan ulang `main.py`).
4. Catatan untuk PDF: file PDF harus berisi teks yang bisa diseleksi (bukan hanya hasil scan gambar).

## Cara Mengganti Model NVIDIA

Secara default, `config.py` memakai urutan model cadangan:
- `meta/llama-3.3-70b-instruct`
- `meta/llama-3.1-70b-instruct`
- `meta/llama-3.1-8b-instruct`

Jika ingin mengganti model (atau muncul error `404`), buka **build.nvidia.com**, klik salah satu model teks/chat yang kamu suka, lihat potongan kode Python di bagian `model="..."`, lalu salin nama model itu ke daftar `DAFTAR_MODEL` di `config.py`.

## Catatan Keamanan & Privasi

- Jangan membagikan file `.env` atau menempelkan API key ke chat/GitHub.
- Selama tahap uji coba, gunakan cerita fiktif dan jangan memasukkan dokumen internal/rahasia instansi atau data pribadi remaja tanpa izin dan peninjauan privasi layanan API.
- Filter di `safety.py` hanyalah penyaring kata kunci awal. Sebelum dipakai oleh pengguna remaja sungguhan, libatkan orang tua/wali, guru pembimbing, atau konselor profesional untuk meninjau keamanan, etika, serta kontak layanan resmi.
