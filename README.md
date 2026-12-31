# Mesin RepublikZ (`@mesinrepublikz`)

Website satu halaman (*mobile-first editorial hub*) untuk **Mesin RepublikZ**, ruang edukasi kewargaan dan ekonomi politik Indonesia berbasis data primer. Dibangun sebagai situs statis murni tanpa CMS dan tanpa ketergantungan *build* agar ringan, cepat dibuka di ponsel, dan mudah dirawat.

## Fitur Utama

- **Hero & Perkenalan Ringkas:** Identitas `@mesinrepublikz`, misi anti-fatalisme berbasis data, kompas redaksi, dan tautan cepat ke Instagram, TikTok, Substack, serta Medium.
- **4 Pilar Konten:** Lembaga Negara 101, Benchmarking Negara, Ekonomi Rakyat & Data, serta sorotan kolom esai **Catatan RepublikZ** (*Edisi Indonesia* & *Global English Edition*).
- **Lab Warga (Alat Interaktif):** Kartu unggulan menuju [QRIS Consent Governance Simulator](https://qris-consent-governance.vercel.app), filter status & pencarian, serta 2 slot riset mendatang.
- **Kirim Tulisan (Open Contributor):** Jaminan 100% hak cipta tetap milik penulis asli, perbandingan Jalur A (Adaptasi Tulisan Pribadi) dan Jalur B (Penulis Tamu), serta penyusun format pengajuan siap salin.
- **Media Partner Kampus & Lomba:** Ringkasan program gratis untuk UNAIR, kampus Surabaya/Jatim, hingga kompetisi nasional (khusus Stories + Highlight `Media Partner` agar *grid* utama tetap bersih).
- **Tema Terang & Gelap:** Mode *Arsip* (`#F4EFE6`) dan *Malam* (`#171717`) yang diverifikasi kontras WCAG AA, dengan aksen *Warm Liquid Glass* pada navigasi mengambang dan modal pengajuan.

## Struktur File

- `index.html` : Struktur halaman utama dan modal penyusun pengajuan.
- `styles.css` : Sistem desain *Archival Constructivist Civic Editorial*, responsif 3 rentang layar, mode Terang/Gelap, dan *Warm Liquid Glass*.
- `app.js` : Pengalih tema, menu ponsel aksesibel, penyaring Lab Warga, serta validasi & penyusun draf DM `@mesinrepublikz`.
- `favicon.svg` : Ikon tab tipografis `MZ`.
- `vercel.json` : Konfigurasi URL bersih dan *header* keamanan Vercel.
- `_headers` : Konfigurasi *header* keamanan Cloudflare Pages.

## Pratinjau Lokal

```powershell
# Opsi 1: Python
python -m http.server 4173

# Opsi 2: Node.js
npx serve . -l 4173
```

Buka `http://127.0.0.1:4173` di peramban.

## Deploy

- **Vercel:** Hubungkan repositori ini di dashboard Vercel (Framework Preset: `Other`, Build Command kosong, Output Directory: `.`) atau jalankan `npx vercel --prod`.
- **Cloudflare Pages:** Hubungkan repositori dengan Build Command kosong dan Build Output Directory `.`.
