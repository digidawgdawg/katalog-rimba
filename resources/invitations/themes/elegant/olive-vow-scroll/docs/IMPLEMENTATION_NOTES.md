# Implementasi dan QA — 5 November 2026

Panduan Warm Narrative dibaca bersama source platform yang sudah tersedia. Pola config/section, reader, musik, bridge dan runtime existing menjadi acuan kualitas teknis. Tidak memakai kode/aset/dokumentasi Insang Kencana sebagai referensi. Default nama Modern Editorial dan slideshow dalam panduan tidak menimpa permintaan terbaru pengguna: master **Olive Vow** yang memakai scroll dan JPG elegan olive/ivory.

UI baru mencakup cover foto dan audio card, ornamen olive lokal, agenda garis waktu, bidang olive menyambung, informasi tamu opsional dan penutup foto lengkung. Kontrol galeri/RSVP/video/gift memanfaatkan pola master platform; reader scroll diekstrak menjadi komponen bersama dan Ivory Bloom tetap memakai API/prefix `iv` melalui export kompatibilitas. Tidak membuat app/deployment per pelanggan.

## Hasil pengujian

- **406 tes PHP / 4.032 assertions lulus**, mencakup 16 kasus Olive Vow: registry, katalog/admin, pergantian master, tiga kombinasi hak, preview/simpan/publish/RSVP, ownership, expiry, 15/25/35 foto, penolakan/pembersihan data premium dan validasi informasi tamu.
- **170 tes JavaScript lulus**, termasuk 15 Olive Vow: continuous scroll, jangkar/progress, reveal galeri panjang, reduced motion, konten/media aman, 35 foto/lightbox, RSVP demo/publik/error, validator, audio bersama/seek/lifecycle, tidak memakai foto/lagu demo pada pelanggan dan contrast ink.
- Typecheck Olive Vow 21 file dan Ivory Bloom 20 file: **0 error**.
- Build produksi Olive Vow dan Ivory Bloom berhasil. Laravel Pint lulus.
- Lint taste-skill: 0 FAIL, 9 WARN; alasan mempertahankan outline dan zero-padding dicatat dalam panduan desain.
- Pemeriksaan HTTP lokal: preview, renderer, JS/CSS, cover statis, enam media dan font mengembalikan 200. Kartu Olive Vow ditemukan pada katalog halaman kedua. Preview memakai mode `catalog` dengan `rsvpEndpoint=null`.
- Setelah penyesuaian terakhir CSS/cover, build ulang dan 41 tes katalog/Olive Vow lulus (500 assertions).

## Batas pemeriksaan visual

DevTools MCP tidak tersedia. Inspector taste-skill mencoba Chrome dan Edge dengan profil terisolasi/sandbox normal; keduanya gagal `CDP timeout: Page.enable`. Screenshot atau skor visual tidak dihasilkan. Tidak mematikan sandbox atau membuat screenshot palsu. Source menyediakan responsif 320–430 px, tablet/desktop, safe area, menu dialog scroll, reduced motion dan konten panjang; ini **bukan bukti inspeksi visual** pada perangkat tersebut. Playback audio/video, VoiceOver/TalkBack dan gesture pada perangkat nyata masih perlu diperiksa.

Build memakai toolchain privat existing; provisioning toolchain pada checkout/CI bersih belum dirapikan oleh tugas ini. Saat hosting, source master/bundle Laravel sudah mandiri dari folder digitalrimba. Lisensi komersial Mazzard tetap perlu bukti dari pemilik font. Semua foto merupakan ilustrasi sintetis yang harus diganti oleh pelanggan saat membuat undangan pribadi.

Deadline RSVP hanya pengingat yang ditampilkan. Feed ucapan publik, WhatsApp/reminder, domain/TLS dan version pinning tidak dijanjikan sebagai fitur baru selesai. QRIS sungguhan tidak dihasilkan tanpa sumber merchant sah.

## Menambah master berikutnya

Gunakan ID/version baru; buat manifest/schema/config dan aset lokal dengan sumber jelas di `resources/invitations/themes`. Daftarkan hanya ID itu di registry PHP/build, tambah mapping konten bila perlu, gunakan bridge/reader yang sama, buat pengujian terisolasi dan build. Sync dengan `--theme=ID`, tanpa memulihkan semua tema yang dihapus admin. Jangan menyalin folder proyek per pelanggan atau menyemai ulang akun/transaksi untuk memasang tema.
