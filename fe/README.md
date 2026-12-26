# TEMAN Frontend (`fe`)

Prototipe antarmuka web **TEMAN** (*Teknologi Empati untuk Mendampingi Anak dan Remaja*) menggunakan Next.js 16.5, React 19, TypeScript, Tailwind CSS v4, Motion, GSAP, dan font lokal **Plus Jakarta Sans**.

## Struktur Folder
- `D:\VScode\project-rwd-bully\fe` : Frontend Next.js (U1 sampai U6, safety engine lokal, animasi opening Baby Enggang, Card Shuffle, 3D Thinking Pill, Glass Dock)
- `D:\VScode\project-rwd-bully\be` : Backend FastAPI Python (opsional saat meninjau UI; frontend otomatis masuk mode simulasi lokal bila server `be` belum menyala)

## Cara Menjalankan
```bash
cd D:\VScode\project-rwd-bully\fe
npm run dev
```
Lalu buka `http://localhost:3000`.

## Menghubungkan ke Backend (`be`)
Jika ingin menyambungkan chat ke server FastAPI di `../be`:
1. Jalankan backend di `http://127.0.0.1:8000` (atau ubah alamat di `.env.local` dengan `NEXT_PUBLIC_API_URL=...`).
2. Frontend otomatis mendeteksi `/health` dan beralih dari **Mode simulasi lokal** ke **Server FastAPI aktif**.