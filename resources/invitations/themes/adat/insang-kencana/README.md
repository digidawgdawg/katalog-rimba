# Insang Kencana ? master undangan Rimba

Versi master **1.0.0**, integrasi diperiksa 4 November 2026. Tema adat dengan hijau hutan, emas, motif kain, bingkai ornamental, burung, dan kelopak. Tersedia 28 gambar WebP lokal, logo, dan musik demo sumber. Dokumen Soft Bloom lama merupakan asal scaffold, bukan spesifikasi tampilan Insang saat ini.

## Alur sistem

- Laravel menyimpan satu record undangan per akun: data pasangan, potret, galeri, acara, musik/video dan RSVP. Tidak menyalin proyek ini untuk setiap pelanggan.
- Katalog dan preview admin: /preview/insang-kencana melalui Laravel.
- Dashboard pelanggan: pilih Insang Kencana, edit isian, lihat preview, Simpan Perubahan, lalu Terbitkan.
- Undangan publik: /u/{slug}. Route renderer /rimba menerima data melalui bridge yang memeriksa origin, window dan channel. Autentikasi, CSRF dan penyimpanan RSVP tetap berada di Laravel.
- Mode katalog/privat tidak menyimpan RSVP. Halaman / pada renderer adalah demo; tidak mempercayai header tenant dari pengunjung.

## Master dan editor

Manifest template.manifest.json mencatat versi, kemampuan dan registry slide. MasterInvitation.tsx menggunakan mesin bersama invitation/_shared/components/SlideshowEngine.tsx: satu slide aktif, Buka Undangan, sebelumnya/berikutnya, pilihan bagian, swipe, keyboard, progres dan gulir internal untuk konten panjang. Galeri memakai PhotoLightbox bersama, termasuk dialog, keyboard dan pengembalian fokus.

Judul pembuka, salam/penutup, profil kedua mempelai, foto potret terpisah dari galeri, Instagram @username, tanggal/lokasi, kisah, busana, rekening, rundown dan turut mengundang mengikuti data editor. Video ditampilkan jika diizinkan dan berisi URL. Batas foto serta hak warna/font/animasi mengikuti snapshot paket Laravel, bukan nama folder kenangan. Data kosong tidak membuat src kosong, kalender invalid atau hitungan NaN. Musik mulai setelah tindakan membuka undangan.

Palet awal berada di invitation.config.json. Scrim mengikuti warna tema, sehingga teks terang tidak bertemu lapisan putih bawaan scaffold. Font lokal **Playfair Display SC + Mazzard**, dengan Georgia untuk aksen, dipakai sesuai aset Rimba yang tersedia. Prata/Work Sans/Alex Brush tidak disertakan di sumber lokal; tidak ada klaim font tersebut terpasang. Paket yang mengizinkan personalisasi dapat memilih font/palet yang terdaftar di editor.

## Menjalankan dari katalog_rimba

```powershell
.\Start-OriginalTheme.ps1 -Theme insang-kencana -Port 3103 -Integrated -PrepareOnly
.\Start-Rimba.ps1
.\Start-Rimba.ps1 -Status
```

Preview katalog: http://127.0.0.1:8000/preview/insang-kencana. Demo mandiri: http://127.0.0.1:3103/?to=Nama+Tamu.

RIMBA_INSANG_KENCANA_RENDERER_URL menentukan origin renderer; default lokal port 3103. Produksi memerlukan origin HTTPS serta NEXT_PUBLIC_STUDIO_ORIGINS yang sesuai. Konfigurasi wrangler lama bukan bukti domain atau hosting sudah aktif. Pengelola lokal ikut memantau dan memulihkan Insang; komputer/MySQL perlu hidup.

Launcher menggunakan runtime privat Next 16.2.6 + React 19.2.4 dengan Webpack. Snapshot commit asli tetap tersedia terpisah; dependensi identik dipakai ulang dari runtime Warm Narrative, tanpa mengubah paket aplikasi utama. Jalankan npm test, node --test src/components/sections/MasterInvitation.test.mjs, npm run typecheck, dan npm run build dari direktori runtime privat. Gunakan RIMBA_VALIDATE_BUILD=1 untuk output build pemeriksaan terpisah.

## Batas verifikasi

Tes render/kontrak dan HTTP tidak menggantikan inspeksi visual desktop/mobile. Inspector browser sesi ini timeout pada Page.enable. Foto demo memakai URL contoh dari sumber; tinjau hak aset/foto/musik sebelum penjualan. Font lokal dan seluruh ornamen sudah tersedia; tidak dibuat ilustrasi pengganti.
