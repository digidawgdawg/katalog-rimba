# Twilight Castle ? master kategori Dongeng

Master versi **1.0.0**, diintegrasikan 4 November 2026. Folder Dongeng saat ini berisi satu tema: kisah/twilight-castle. Karakter Twilight Royal, dua lapis gerbang/istana, ornamen kerajaan, lentera, bintang, galeri polaroid, warna dan keluarga font asli dipertahankan. Tidak dibuat gambar, musik, logo atau ornamen pengganti.

## Status aset sumber

- Satu berkas lokal: public/icon.png. SHA-256 dipertahankan dan diperiksa oleh tests/twilight-assets.test.mjs pada aplikasi Laravel.
- src/lib/assets.ts tetap identik: gambar diambil dari https://assets-themes.rimba.io/dongeng/kisah/twilight-castle/. DuniaIstana.webp, GerbangDepan.webp dan ornamen lain tidak ditemukan sebagai berkas lokal. Pengguna telah mengonfirmasi tidak memiliki salinan di folder lain.
- CDN belum dapat dijangkau dari lingkungan pengujian. HTTP 200 pada halaman renderer tidak membuktikan gambar CDN tersedia di browser pelanggan. Gradien/efek kode yang sudah ada di tema menjadi tampilan bawaan ketika gambar gagal dimuat; ini bukan gambar pengganti baru.
- Cinzel, Cormorant Garamond dan Plus Jakarta Sans tetap menjadi keluarga font default. Stylesheet Google Fonts dimuat browser agar build tidak bergantung pada unduhan font saat kompilasi; ketika tidak terjangkau browser memakai fallback sistem. Pilihan font platform untuk paket yang mengizinkan memakai salinan file Rimba yang sudah ada di runtime privat, tanpa mengubah berkas aset tema sumber.
- Foto dan musik demo tetap memakai URL sumber. Tinjau ketersediaan serta hak distribusinya sebelum penjualan.

## Hubungan dengan Laravel

Katalog dan admin membuka /preview/twilight-castle; dashboard pelanggan memakai editor yang sudah ada. Satu record undangan menyimpan data per pelanggan; tidak menyalin instalasi tema atau membuat database baru per akun. Template manifest dan MasterInvitation memakai SlideshowEngine bersama. Gerbang mempertahankan efek zoom melalui gulir internal slide; slide lain memiliki tombol navigasi, pemilih bagian, keyboard, swipe dan progres.

Data judul, profil/foto mempelai, Instagram @username, salam/penutup, acara, galeri, cerita, busana, rekening, video, rundown serta turut mengundang mengikuti Laravel. Semua hak fitur dan kuota berasal dari snapshot pesanan; nama folder kisah bukan otorisasi fitur. Musik hanya mulai sesudah tindakan tamu. Kalender/peta/foto kosong tidak menghasilkan URL invalid.

/rimba menerima konfigurasi melalui bridge yang memeriksa origin, window dan channel. Mode katalog/privat tidak menyimpan RSVP; undangan terbit memakai callback Laravel dengan sesi/CSRF yang sudah ada. / pada renderer hanya demo, bukan resolver tenant dari header pengunjung. /preview memakai bridge yang sama. Laravel tetap menangani autentikasi, kepemilikan, pembayaran, media dan publikasi.

## Menjalankan dari folder katalog_rimba

```powershell
.\Start-OriginalTheme.ps1 -Theme twilight-castle -Port 3104 -Integrated -PrepareOnly -Build
.\Start-Rimba.ps1
.\Start-Rimba.ps1 -Status
```

Preview katalog: http://127.0.0.1:8000/preview/twilight-castle. Demo: http://127.0.0.1:3104/?to=Nama+Tamu. RIMBA_TWILIGHT_CASTLE_RENDERER_URL mengatur origin; produksi membutuhkan HTTPS dan NEXT_PUBLIC_STUDIO_ORIGINS yang cocok. Konfigurasi Cloudflare lama bukan bukti hosting/domain sudah aktif.

Launcher memakai runtime privat Next.js 16.2.6 / React 19.2.4 / Webpack, dengan dependensi identik dari runtime Warm Narrative. Sumber dan snapshot asli tetap terpisah. Dari direktori runtime, jalankan node --test src/components/sections/MasterInvitation.test.mjs, node node_modules/typescript/bin/tsc --noEmit, dan npm run build. Gunakan RIMBA_VALIDATE_BUILD=1 untuk output .next-validation agar tidak mengganggu dev server.

Preview visual lengkap masih memerlukan CDN yang dapat diakses atau file aset asli untuk disalin apa adanya. Tidak ada klaim seluruh gambar telah diverifikasi. Catatan ASSET_PROMPTS dan spesifikasi scaffold lama dipertahankan sebagai arsip; tidak dipakai untuk membuat aset baru.

## Runtime hemat memori

Start-Rimba memakai hasil build Twilight melalui next start. Kode/aset/origin bridge dan BUILD_ID diperiksa sebelum memakai cache build; perubahan sumber memerlukan stop/start pengelola agar persiapan membangun ulang. Isi undangan dari dashboard tetap berubah melalui bridge tanpa build ulang. Untuk pengembangan kode dengan hot reload, launcher tema tanpa -Build masih tersedia. Build otomatis lokal memasukkan origin Laravel yang diizinkan; jangan memakai build manual tanpa NEXT_PUBLIC_STUDIO_ORIGINS yang benar untuk integrasi.

## Potret kerajaan dan folio kisah, 9 November 2026

Section mempelai memakai potret 4:5 besar dalam bingkai lengkung emas bertingkat, susunan berselang, crest SVG orisinal, nama lengkap, keluarga dan tautan Instagram dari data pelanggan. Gambar kosong/gagal memuat menampilkan inisial; mengganti sumber foto mereset kegagalan. Kisah Kami menjadi folio berurutan dengan foto 4:3, penanda tahun, judul bab dan narasi 16 px. Foto gagal dilipat tanpa menghilangkan teks dan dapat pulih saat sumber diganti. Cerita kosong menghilangkan wrapper section secara nonmutating agar tidak menghasilkan halaman kosong.

`RoyalRevealController` dipasang pada master produksi dan menjadi satu-satunya pemilik entrance kedua section. Potret memakai 600 ms / 16 px / scale .985, foto bab 560 ms / 12 px / scale .985, heading/copy 450 ms / 8 px dengan jeda copy 60 ms; seluruhnya memakai `cubic-bezier(.23,1,.32,1)` dan opacity/transform. Durasi naratif ini dipakai sekali ketika elemen nyata terlihat, bukan pada kontrol berulang. Animasi parent slide dinonaktifkan khusus mempelai/kisah agar gerak tidak berganda. Tidak ada loop dekoratif baru, blur, parallax atau flip 3D.

Pemicu mengikuti pembuka, viewport reader, visibilitas tab dan penggantian elemen editor. Interseksi yang sudah usang setelah reader kembali ke cover dibuang tanpa menghabiskan animasi; teks panjang tetap terbaca walaupun hanya sebagian kecil masuk layar. Fokus keyboard membatalkan gerak langsung. Preview privat, animasi mati, preferensi Reduced Motion perangkat atau observer tidak tersedia menampilkan konten statis segera. `safeRoyalPhoto` mempertahankan URL media pelanggan termasuk jalur root; hanya nama file relatif lama diteruskan ke CDN, sedangkan URL aktif/ambigu ditolak. Resolver global dan semua aset publik asli tetap identik.

Validasi: **393 tes JavaScript dan 16 tes PHP / 447 assertions lulus**, termasuk kegagalan/penggantian foto, data pelanggan, cerita kosong, pemicu motion, fokus, tab, deep link dan teks panjang. TypeScript kedua section/controller/helper/crest beserta impornya, build renderer Laravel, parsing CSS/JS serta HTTP preview/iframe/bundle lulus. Review gerak dari kode disetujui; komposisi/feel langsung di browser belum terverifikasi karena keterbatasan inspector. Perubahan Laravel tersedia di http://127.0.0.1:8000/preview/twilight-castle tanpa menjalankan Node untuk preview katalog.

## Render galeri preview, 9 November 2026

Jika galeri bawaan Twilight belum memiliki foto lokal, `CatalogPreviewProfile` mempertahankan dua gambar contoh sebelumnya lalu menambahkan empat render lokal yang sudah tersedia pada Sage Amour: `demo-couple.webp`, `demo-walk.webp`, `demo-rings-bouquet.webp`, dan `demo-garden-celebration.webp`. Preview kini menampilkan enam gambar unik dengan keterangan ilustratif; tidak ada file gambar baru atau duplikasi berkas. Galeri lokal/konfigurasi master khusus yang sudah tersedia tidak ditimpa. Preview katalog dan admin memakai kumpulan yang sama; galeri undangan pelanggan privat/publik tetap hanya berisi media pelanggan. Aset publik asli Twilight dan resolver CDN tetap dipertahankan.

Validasi pembaruan: 8 tes PHP / 631 assertions dan Pint lulus; keenam URL gambar pada preview lokal merespons HTTP 200. Pembaruan data preview langsung berlaku tanpa rebuild frontend. Saat hosting website lengkap, sertakan direktori aset renderer Sage yang sudah menjadi bagian dari proyek.
