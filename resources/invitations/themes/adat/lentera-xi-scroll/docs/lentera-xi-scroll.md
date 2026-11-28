# Desain Lentera Xi

Lentera dan dua keluarga menjadi gagasan utama: header merah memuat nama pasangan, foto gerbang bulan membuka perayaan, dan lembar ivory melanjutkan kisah hingga penutup merah. Warna default vermilion `#8B1619`, ivory `#FFF5E9`, antique gold `#CDA963`, tinta `#3A211D`. Font tetap Playfair Display SC/Mazzard lokal. Ornamen segel berpasangan berupa SVG geometris orisinal, bukan font CJK yang perlu diunduh.

Referensi pengguna berupa poster promosi dengan tiga contoh layar. Master mengambil komposisi undangannya, tanpa menyalin logo AreOne, judul iklan, nama pasangan, ayat, venue, gambar atau QR dari poster. Visual mengikuti nuansa pernikahan Tionghoa pada referensi; tidak disamakan dengan motif adat daerah Indonesia yang berbeda. Warm Narrative menjadi referensi kualitas/kontrak teknis, bukan sumber scene/aset. Tidak memakai Insang Kencana sebagai referensi.

## Struktur baca

Cover merah dan foto → salam/profil mempelai → upacara utama → resepsi → agenda bertanda diamond → busana → cerita → galeri → video → hadiah → RSVP → informasi tamu → berbagi/foto/penutup merah. Urutan sumber juga dipakai adapter pelanggan agar komposisi tidak berubah ketika template dipilih lalu disimpan. Section kosong/tidak diizinkan paket disaring.

- Cover: judul, nama, tanggal, sapaan tamu, tombol buka dan foto pertama galeri. Tanpa foto pelanggan, tampil motif segel, bukan pasangan demo.
- Profil: dua nama lengkap, orang tua, potret mempelai terpisah dari galeri, Instagram.
- Acara: nama upacara **dapat diedit**, bukan selalu Akad Nikah. Masing-masing acara mempunyai waktu, lokasi/peta; countdown dan kalender Google tersedia. Label resepsi mengikuti hak acara kedua existing.
- Agenda: waktu dan judul yang ditulis pelanggan dipertahankan; tidak menambah ritual yang tidak dimasukkan pemilik.
- Galeri: semua data yang diizinkan snapshot 15/25/unlimited; lightbox terpisah. Foto terakhir menjadi penutup. Cerita/video/busana sesuai paket.
- RSVP: nama, pilihan hadir/tidak, jumlah tamu dan ucapan, sesuai kolom yang benar-benar disimpan. Tidak menampilkan field email, pilihan makanan atau kuota kursi palsu dari referensi.
- Hadiah: rekening dan alamat pengiriman opsional; demo berlabel larangan transfer. Tidak menyalin QRIS pada gambar.
- Berbagi: salin tautan, native share dan tautan WhatsApp menggunakan alamat undangan sebenarnya. Warisan dapat mengedit `share_message`; URL ditambahkan otomatis. Pengiriman tetap dilakukan pengguna di WhatsApp.

## Editor dan kontrak

`invitation.config.json` hanya demo. Manifest memuat identitas, capability, section dan target cover 390×844. Schema memetakan konten produksi ke editor. `ceremony_label` maksimal 100 karakter tersedia untuk semua paket pada template ini; `reception_label` maksimal 100 mengikuti hak `story` existing. Nilai kosong memakai default Upacara Pernikahan/Resepsi Keluarga. Teks pribadi tidak diterjemahkan otomatis ketika label ID/EN diganti.

Transportasi, penginapan, catatan tamu, deadline dan pesan berbagi merupakan isian opsional Warisan. Deadline hanya pengingat, tidak menutup formulir. Tidak mengarang layanan antar jemput, tempat penginapan, ritual atau aturan tamu ketika data kosong.

## Interaksi/responsif

Reader scroll shared memakai prefix `lx`, progress jarak baca dan dialog navigasi. Tidak mengambil alih wheel/keyboard sebagai slideshow. Foto bergerak pelan, section masuk bertahap, reduced motion/preview editor mematikan gerakan. Audio shared menunggu klik buka/play dan berhenti saat video atau tab tersembunyi. Input RSVP tetap tersimpan ketika membaca bagian lain.

Panel desktop 460 px, mobile lebar penuh, safe area, dialog yang dapat digulir, target kontrol 44 px dan input 16 px tersedia pada source. Cover statis 390×844 memuat komposisi lengkap tanpa script/audio. Nama panjang dan perangkat nyata masih perlu pemeriksaan visual.

## taste-skill

Direction sheet `.taste-skill/lentera-xi/direction.json` memilih “The name as a monument”; nama pasangan menjadi pusat cover merah. Geometri lampion/plum/agenda mengikuti referensi eksplisit pengguna, menggantikan blueprint rail/marquee serta fotografi gurun dari undian yang tidak sesuai undangan ini. Motif lattice dan border emas dipertahankan sebagai stationery, bukan kartu fitur pemasaran. Lint: 0 FAIL/7 WARN—enam outline kontrol/frame lokasi dan satu zero-padding countdown. Tidak mengklaim lolos inspeksi visual browser yang belum berhasil.
