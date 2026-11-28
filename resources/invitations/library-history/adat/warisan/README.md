# Warisan · Kategori Adat

> **Tier 3 — Premium · Rp 700rb**
> Diwariskan untuk generasi.

Setiap subfolder di bawah ini adalah master desain yang mandiri. Serambi Kencana memakai renderer Laravel terbundel; tema yang masih direncanakan mengikuti spesifikasi sumbernya.

---

## Tema yang Tersedia

| Folder | Tema | Aesthetic | Status |
|--------|------|-----------|--------|
| `nusa-pranaya/` | Nusa Pranaya | Foto alam, tenun geometris, palma dan kertas pasir | Siap — renderer Laravel |
| `sagara-pasundan/` | Sagara Pasundan | Indigo dan porselen, bingkai berukir, danau berkabut dan merak | Siap — renderer Laravel |
| `laras-pradipta/` | Laras Pradipta | Taman joglo Jawa, bunga merlot, ivory dan ornamen gunungan | Siap — renderer Laravel |
| `serambi-kencana/` | Serambi Kencana | Plum, emas antik, bingkai lengkung dan lampion Melayu | Siap — renderer Laravel |
| `sacred-heritage/` | Sacred Heritage | Blackened Parchment + 24K Gold + Ukiran Keraton | 🔜 Planned |
| `keraton-noir/` | Keraton Noir | Deep Noir + Gold + Motif Batik Klasik | 🔜 Planned |

---

## Serambi Kencana

Dari root katalog Rimba, jalankan `node resources/js/build/build-renderers.mjs serambi-kencana`, lalu `php artisan rimba:themes-sync --theme=serambi-kencana --no-interaction`. Preview tersedia di `/preview/serambi-kencana`. Registrasi tidak memulihkan tema lain yang telah dihapus admin.

Manifest, konfigurasi, skema, aset lokal dan pemeriksaan tipe berada dalam folder master. Hak fitur tetap mengikuti snapshot paket pesanan Laravel. Preview katalog memakai Warisan lengkap; data contoh tidak digabungkan ke undangan pelanggan. Animasi isi 1,6 detik, judul 1,8 detik, foto 2,2 detik dan ornamen 2,4 detik, dengan dukungan pengurangan gerak.

## Cara Menjalankan Tema Sumber Next.js

```bash
cd <nama-tema>
bun dev
# → http://localhost:3000
```

---

## Panduan Menambah Tema Baru

1. Buat folder baru: `mkdir nama-tema`
2. Init Next.js: `cd nama-tema && bun x create-next-app@latest ./`
3. Salin `DESIGN_SPEC.md` sebagai referensi
4. Tambahkan baris baru di tabel di atas
