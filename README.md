# NIRR — Portal Peraturan Resmi

Website resmi daftar dan pembaca **Kitab Undang-Undang & Peraturan Nusantara Indonesia Roblox Roleplay (NIRR)** dengan tampilan interaktif 3D Flipbook (bergaya AnyFlip), pencarian penuh lintas pasal, serta backend Express yang siap jalan lokal maupun serverless di **Netlify**.

## Fitur Utama
- **Beranda (`/`):** Hero section full-bleed logo resmi NIRR, filter cepat bidang peraturan, pencarian full-text lintas seluruh 29 dokumen & pasal, serta 6 kategori hukum (KUHAP, KUHP, Rules Nusantara, UUD NIRR, UU Republik NIRR, PERPRES).
- **Kategori Peraturan (`/kategori/:slug`):** Daftar nomor undang-undang lengkap dengan thumbnail buku 3D, ringkasan, jumlah BAB/Pasal, dan tanggal pengesahan.
- **Pembaca Buku Interaktif (`/buku/:slug`):** Flipbook 3D real-time dengan efek lipatan kertas diagonal dari sampul hingga halaman isi, hardcover bertema per kategori, muka surat resmi, Daftar Isi interaktif, sidebar thumbnail 2 kolom, pencarian di dalam buku, zoom, auto-flip, suara balik kertas, dan fullscreen.
- **Full-Stack Ready for Netlify:** Backend Express (`backend/app.js`) terhubung otomatis ke Netlify Serverless Functions (`netlify/functions/api.js`) melalui `netlify.toml`.

## Menjalankan Secara Lokal

```bash
npm install
npm run build
npm start
```

Buka `http://localhost:3001`.

Untuk mode development (API + Vite hot-reload):
```bash
npm run dev
```

## Deploy ke Netlify
1. Hubungkan repository ini di dashboard Netlify.
2. Netlify akan otomatis membaca konfigurasi dari `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions`
   - **Redirects:** `/api/*` → `/.netlify/functions/api/:splat` dan SPA fallback `/*` → `/index.html`.
