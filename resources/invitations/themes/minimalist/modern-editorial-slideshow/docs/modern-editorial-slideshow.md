# Ide dan pengalaman Modern Editorial

ID `modern-editorial-slideshow`, versi `1.0.0`, schema `1`. Manifest kanonis menggunakan nama `template.manifest.json` agar sesuai registry master Rimba yang sudah ada; tidak dibuat salinan `manifest.json` yang dapat berbeda isinya.

## Arah visual

Gambar brief pengguna menentukan burgundy `#570E28`, ivory `#F8F5F0`, segel keemasan, amplop, kartu nama oval dan foto cetak. Warna ini menggantikan default hijau dalam prompt khusus untuk master baru. Identitas hijau, Playfair Display SC dan Mazzard pada website katalog tetap berlaku.

Konsep: nama kedua mempelai menjadi tulisan utama di kartu yang muncul dari amplop pribadi; tamu membukanya lalu membaca isi sebagai rangkaian lembar undangan. Foto berfungsi sebagai cetakan yang dapat diperbesar. Segel memakai inisial dari data pasangan, bukan nama yang ditanam di gambar.

Taste-skill menghasilkan arah `name-as-monument`; skala nama dan ruang tenang diadopsi. Komposisi city-at-night, email/contact dan footer pemasaran dari hasil draw tidak sesuai isi undangan; brief gambar pengguna menjadi acuan komposisi. Ornamen, garis bingkai, bentuk oval dan bayangan dipakai untuk benda stationery yang memang diminta dalam referensi, bukan hiasan kartu fitur marketing. Foto pasangan demo diberi keterangan ilustratif.

## Perbedaan dari Warm Narrative

Warm Narrative memakai pengalaman gulir dan scene sakura. Modern Editorial memakai deck horizontal, amplop geometri, kartu kertas, serif italic, bidang burgundy dan susunan foto cetak. Tidak menyalin susunan CSS, ornamen, lagu, scene atau gambar Warm. Data konten, otorisasi Laravel dan kontrak preview tetap kompatibel.

Desktop membagi foto atmosfer di kiri dan undangan selebar maksimum 480 px di kanan. Mobile sampai 767 px menampilkan undangan saja. Slide isi boleh digulir vertikal tanpa memindahkan deck. Pada layar pendek, cover dipadatkan; area isi tetap dapat digulir dan kontrol navigasi tetap tersedia.

## Slide dan bukti kontennya

| ID stabil | Isi dan syarat tampil |
| --- | --- |
| cover | Judul, tanggal, nama pasangan, inisial dan nama tamu; tombol buka nyata |
| greeting | Salam dan kutipan dari editor |
| couple | Dua profil, orang tua, potret terpisah dan Instagram |
| akad | Waktu/lokasi, peta, countdown dan kalender dari tanggal nyata |
| lovestory | Cerita jika hak `story` dan kontennya tersedia |
| resepsi | Resepsi jika hak `story` dan lokasi terisi |
| dresscode | Busana jika hak `story` dan konten terisi |
| gallery | Seluruh foto terotorisasi; pesan tenang jika kosong |
| video | Hanya jika backend mengirim URL video yang diizinkan |
| rsvp | Nama, kehadiran, jumlah tamu dan ucapan; simpan hanya mode public |
| wishes | Ajakan mengirim ucapan melalui RSVP; bukan feed testimoni palsu |
| gift | Rekening pelanggan jika terisi; tidak ada rekening contoh saat katalog |
| extras | Rundown/turut mengundang jika hak `custom_style` dan konten tersedia |
| closing | Pesan penutup, nama pasangan dan sumber/kutipan opsional |

Konfigurasi contoh menyediakan 13 ID dalam order; video ditambahkan engine ketika ada URL terotorisasi. Pada katalog, adapter menonaktifkan gift tanpa rekening. Pada undangan pelanggan, delapan slide core tetap tersedia meskipun media kosong. Tidak ada pengantin/foto demo pengganti untuk media pelanggan yang kosong.

## Interaksi dan gerak

- Membuka amplop: 700 ms, segel lepas dan lipatan bergerak; audio diminta di dalam gesture klik yang sama. Reduced motion atau animasi mati langsung membuka isi.
- Navigasi: swipe horizontal minimal 48 px, next/previous, pemilih bagian, progress dan Arrow/Home/End/PageUp/PageDown. Input, peta, video, tautan dan dialog tidak direbut gesture deck.
- Transisi arah 520 ms; salam/penutup memakai dissolve. Animasi tidak mengunci membaca. Preferensi reduced motion mematikan transisi/blur di tema ini.
- Galeri: semua foto dari backend, lazy loading, dialog native, tombol minimal 44 px, Escape, keyboard kiri/kanan, swipe foto dan zoom browser. Focus modal menggunakan perilaku native browser.
- RSVP: pending, sukses setelah acknowledgement Laravel, gagal yang dapat dicoba ulang, pencegahan klik kirim ganda. Mode demo/private menjelaskan bahwa penyimpanan tidak aktif.
- Musik: tetap mounted ketika slide berubah, tanpa lagu default, tidak autoplay saat mount; putar/jeda dapat dipakai setelah izin gesture browser.
- Label antarmuka tersedia ID/EN. Teks pribadi pelanggan tidak diterjemahkan otomatis. Bahasa tersimpan berasal dari editor; toggle tamu hanya mengubah sesi tampilan.

Font default memakai Georgia, Arial dan Palatino Linotype melalui sistem perangkat, dengan fallback serif/sans-serif. Pilihan font Warisan tetap memakai registry font platform yang sudah tersedia; master ini tidak mendistribusikan berkas font baru.
