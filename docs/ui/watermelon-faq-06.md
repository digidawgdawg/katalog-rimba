# Watermelon FAQ 06 untuk Rimba

Komponen asal yang sudah terpasang: `C:/Users/Acer/Rimba/Rimba/components/ui/faq-06.tsx`. Homepage yang aktif berada di aplikasi Laravel `katalog_rimba`; proyek Next.js tempat komponen asal dipasang masih berupa halaman starter.

Komposisi FAQ 06 diadaptasi ke `resources/views/components/watermelon-faq.blade.php`: dua kolom pada desktop, garis putus-putus, nomor pertanyaan Q1–Q8, dan kontrol plus/minus. Warna, font, lebar kontainer, serta tautan panduan mengikuti website Rimba. File React asal tidak diubah dan tidak ditambahkan runtime React untuk section ini.

## Perilaku

- HTML `details/summary` memastikan FAQ dapat dibuka tanpa JavaScript. Named details menyediakan pengelompokan native pada browser yang mendukungnya.
- JavaScript di `public/assets/rimba.js` mengatur satu jawaban terbuka, animasi tinggi 350 ms mengikuti token UI yang ada, pembatalan animasi saat klik cepat, serta navigasi ArrowUp/ArrowDown/Home/End. Enter dan Space tetap memakai aktivasi summary native.
- Reduced motion menyelesaikan perubahan keadaan langsung. Jika Web Animations API tidak tersedia, FAQ tetap berfungsi.
- Pertanyaan tetap menjadi teks yang terlihat dan terbaca screen reader; nomor dan SVG ikon merupakan dekorasi.
- Styling berada di `public/assets/watermelon-faq.css`. Aturan ikon FAQ lama dalam `marketing-refinement.css` dihapus karena sebelumnya berlaku ke setiap span dan menyembunyikan teks pertanyaan komponen baru.

## Isi dan pengelolaan

Delapan topik: preview desain, akun dan verifikasi email, perbedaan Kenangan/Kisah/Warisan, pembayaran, edit setelah terbit, masa aktif, satu akun/satu undangan dan pemilihan paket, serta berbagi undangan/RSVP.

FAQ fallback diperbarui di `config/rimba.php`; terjemahan baru ditambahkan di `lang/en.json`. Controller yang sudah ada tetap menyesuaikan petunjuk transfer manual dan menyembunyikan pertanyaan pembayaran ketika pembayaran dinonaktifkan.

FAQ pada pengaturan homepage lokal yang tersimpan juga diperbarui menjadi delapan pertanyaan. Hanya nilai `homepage.faq` yang diubah, dengan pemeriksaan perubahan bersamaan dan transaksi. Salinan FAQ lama disimpan di `storage/framework/testing/homepage-faq-before.json`. Penyuntingan berikutnya tetap melalui menu FAQ admin; Blade meng-escape teks pertanyaan dan jawaban.

## Verifikasi

- Empat tes integrasi FAQ baru memeriksa struktur disclosure tanpa JS, isi Rimba, mode pembayaran, teks admin yang aman, serta bahasa Inggris.
- Pemeriksaan luas menjalankan 60 tes. Dua assertion katalog yang sebelumnya melarang `details` di seluruh halaman disesuaikan agar khusus memeriksa section paket; persyaratan bahwa manfaat paket selalu terlihat tetap diuji. Semua 35 tes katalog dan FAQ kemudian lolos; 25 tes homepage/paket/admin lainnya sudah lolos pada pemeriksaan luas.
- Sebelas tes JavaScript untuk accordion dan animasi section homepage lolos.
- Build Vite dan Pint pada file PHP yang dikerjakan lolos.
- Browser Edge Chromium terisolasi diuji pada lebar 320, 390, dan 1440 px: keterbacaan teks pertanyaan, overflow, satu panel terbuka, keyboard, klik cepat, reduced motion, dokumen baru tanpa JavaScript, dan konten Inggris. Ketujuh tangkapan layar dan hasil tersimpan di `storage/screenshots/watermelon-faq/`.

Fixture browser memakai HTML dari respons integrasi dan aset aplikasi saat ini. Foto/video di luar section FAQ tidak dimuat agar pemeriksaan berfokus pada komponen. Tidak ada dependency baru atau perubahan pada tema undangan dalam pekerjaan ini.
