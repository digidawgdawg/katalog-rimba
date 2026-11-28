# Kategori Dongeng

> Undangan digital bertema **dunia dongeng** (istana, gerbang kerajaan, langit
> senja berbintang). Pembeda tier = kekayaan komponen + animasi.

Setiap subfolder adalah **tier**. Di dalamnya ada tema mandiri (app Next.js sendiri).

## Tier yang Tersedia

| Folder | Tier | Harga | Level komponen & animasi |
|--------|------|-------|--------------------------|
| `kisah/` | 2 · Standard | Rp300rb | Efek gerbang zoom sinematik, animasi sedang |

## Tema

| Tema | Tier | Estetika |
|------|------|----------|
| `kisah/twilight-castle` | Standard | Twilight Royal — istana dongeng senja, gerbang zoom |

## Cara Menjalankan

```bash
cd <tier>/<nama-tema>
bun dev   # → http://localhost:3000
```

## Integrasi katalog Rimba ? 4 November 2026

Twilight Castle kini memakai master v1.0.0 yang terhubung ke katalog, editor pelanggan, preview dan pengaturan desain admin. Buka http://127.0.0.1:8000/preview/twilight-castle setelah Start-Rimba.ps1 berjalan. Pengelola memantau renderer lokal port 3104. Hak paket dan harga mengikuti konfigurasi/snapshot Laravel, bukan angka historis folder di atas. Aset tidak diubah: logo lokal dan referensi CDN sumber dipertahankan. Gambar CDN belum dapat diverifikasi, dan tidak ada salinan lokal. Lihat README di dalam tema untuk rincian serta batas preview.
