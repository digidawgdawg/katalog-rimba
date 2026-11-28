# Desain Sage Amour

Monogram pasangan menjadi pusat lembar undangan, sedangkan eucalyptus menghubungkan bagian foto, surat keluarga dan agenda. Ivory `#F5F1E6`, sage pucat dan tinta olive `#303B2A` mengikuti referensi ketiga pengguna. Font tetap Playfair Display SC/Mazzard lokal; italic Palatino memakai fallback sistem yang sudah digunakan platform. Font/warna website utama tidak diubah.

Referensi dua kolom stationery disusun menjadi satu alur scroll: cover quote/monogram/tanggal/foto, sapaan tamu, surat dan profil mempelai, akad, resepsi, agenda bersapuan sage, cerita, galeri, dresscode, hadiah, video, RSVP, informasi tamu dan penutup foto bertepi sobek. Section kosong/premium disaring. Lokasi langsung tersedia pada masing-masing acara sehingga tidak ditambah section lokasi yang berulang.

Berbeda dari Warm Narrative, master ini memakai fotografi taman dan lembar ivory kontinu; tidak memakai scene painterly atau sakura. Berbeda dari Olive Vow, tidak ada bidang olive panjang atau kartu audio di atas foto: monogram lebih dominan, agenda pucat, foto lurus dengan sobekan, kontrol musik kecil pada header. Reuse reader/audio/bridge tidak menyalin identitas visual template lama.

## Konten yang dapat diedit

`invitation.config.json` hanya untuk demo. `invitation.schema.json` memetakan konten produksi ke editor existing: nama lengkap/panggilan, orang tua, foto tiap mempelai, Instagram, quote, judul/salam/penutup, jadwal, lokasi dan peta, cerita, galeri, busana, rekening/alamat hadiah, musik/video, rundown, turut mengundang, bahasa dan preferensi Warisan.

- Foto pertama galeri menjadi cover; terakhir menjadi penutup. Foto mempelai terpisah dari galeri. Media/nama pelanggan tidak diganti dengan demo.
- `reception_map_url` menyediakan peta resepsi terpisah, divalidasi dengan host peta tepercaya dan hak `story` existing (Kisah/Warisan).
- `guest_transport`, `guest_accommodation`, `guest_notes` dan `rsvp_deadline` bersifat opsional pada editor Warisan. Catatan maksimum 1.000 karakter. Deadline memakai YYYY-MM-DD, tidak melewati tanggal acara; hanya pengingat, bukan penutupan formulir otomatis.
- Tidak membuat kuota kursi per tamu atau aturan adults-only bawaan dari gambar. Pelanggan dapat menulis catatan acara yang sesuai; sistem tidak mengklaim memiliki seat assignment.
- Galeri mengikuti 15/25/unlimited dari snapshot server, tanpa pemotongan lima foto. Tidak menerjemahkan paksa teks pribadi saat label ID/EN diganti.

## Interaksi dan responsif

Shared `ScrollExperience` memakai prefix `sg`, jangkar section, progress berbasis jarak scroll dan dialog navigasi. Tidak mengubah wheel/swipe vertikal menjadi perpindahan slide. Galeri memiliki lightbox tersendiri; menu dan formulir tetap dapat digulir. Reader 460 px pada desktop, lebar penuh pada mobile, safe area, focus dan kontrol 44 px tersedia dalam source. Thumbnail statis 390×844 tidak memuat script/audio.

Shared `InvitationAudio` menyediakan satu elemen audio untuk header. Tidak autoplay ketika halaman dimuat; klik buka/play memulai musik. Audio berhenti ketika video dimainkan atau tab disembunyikan. Reveal threshold nol menjaga section galeri panjang dapat muncul; isi tetap terlihat jika observer tidak tersedia. Motion berupa masuk bertahap dan gerakan foto sangat lambat; reduced motion dan preview editor mematikannya.

## taste-skill

Direction sheet `.taste-skill/sage-amour/direction.json` memilih “The name as a monument”; monogram menerapkan gagasan tersebut. Geometri daun, kertas dan itinerary mengikuti **referensi eksplisit pengguna**, menggantikan blueprint hero tipografi besar/section email dari hasil undian yang tidak cocok untuk undangan. Outline menu/form/swatch merupakan kontrol fungsional; garis monogram dan timeline berasal dari stationery referensi. Lint memperoleh 0 FAIL dan 6 WARN: lima outline kontrol serta zero-padding countdown. Verifikasi gambar aset tidak disamakan dengan screenshot antarmuka.
