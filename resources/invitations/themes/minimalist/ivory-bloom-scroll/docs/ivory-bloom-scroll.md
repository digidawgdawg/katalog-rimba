# Desain dan interaksi Ivory Bloom

ID `ivory-bloom-scroll`, nama Ivory Bloom, versi 1.0.0, schema v1. Referensi visual primer adalah gambar minimalis kedua dari pengguna: kertas pearl/ivory, taupe, huruf serif renggang, vas bunga putih, foto editorial monokrom dan susunan vertikal. Kolase referensi diterjemahkan menjadi satu halaman, bukan tiga kolom konten bersamaan.

## Keputusan visual

Nama pasangan menjadi pusat selembar undangan. Fotografi vas menutup cover dan still life kertas menjadi pembatas menuju RSVP. Ornamen bunga garis hanya mendampingi identitas, agenda dan penutup. Lokasi memakai sketsa arsitektur dekoratif orisinal, **bukan foto atau klaim tentang gedung pelanggan**. Data tempat dan tautan peta tetap berasal dari editor.

Warna dasar: ivory `#F8F5F0`, paper `#FFFDFA`, ink `#403A34`, muted `#6D655D`, taupe `#756550`. Judul/nama memakai Playfair Display SC dan teks memakai Mazzard dari aset lokal platform. Signature memakai fallback sistem Palatino/Georgia italic. Palet dan font judul dapat diganti menurut hak Warisan; tidak sekadar mengganti warna teks.

Taste-skill memakai arah `name-as-monument` dengan nama sebagai fokus. Blueprint marketing/scene yang tidak sesuai isi undangan tidak dipakai. Garis tipis, tekstur, photo fade dan bayangan pada kertas dipilih berdasarkan objek fisik dalam referensi. Tidak memakai efek sakura, scene painterly atau aset musik Warm Narrative. Tidak memakai Insang Kencana sebagai referensi.

## Perbedaan dari Warm Narrative

Pola wadah scroll dan kontrak renderer Warm diperiksa, tetapi komposisi dibuat baru: warna netral, fotografi still life, reader vertikal tanpa snap paksa dan menu jangkar. Tidak ada perpindahan slide Next/Prev. Shared bridge dan layanan Laravel dipakai ulang; master bukan aplikasi/database/deployment terpisah per pelanggan.

## Susunan

`cover → greeting → akad → resepsi → extras → location → lovestory → gallery → dresscode → gift → video → rsvp → closing`.

Salam mencakup profil mempelai dan potret jika tersedia. Countdown berada pada detail acara utama. Agenda/turut mengundang berada dalam extras. Bagian premium/kosong disaring sesuai data serta entitlement server. Galeri kosong memiliki empty state; tidak menampilkan foto contoh pengganti.

Reader menjaga state komponen saat data preview berubah. Jangkar memakai ID stabil `#iv-rsvp` dan daftar yang diizinkan manifest. Klik menu memindahkan fokus ke bagian tujuan; scroll biasa tidak memaksa fokus. Reveal memakai observer threshold nol sehingga bagian galeri yang sangat panjang tidak tertahan tersembunyi. Tanpa observer atau pada reduced motion, isi tetap terlihat. Mode editor menonaktifkan reveal supaya proses mengetik dapat diprediksi.

Musik tidak autoplay saat mount; mulai melalui gesture dan dapat dijeda. Musik dijeda ketika video dimainkan atau tab tersembunyi. Video tidak autoplay dan dijeda ketika keluar dari viewport. Galeri memakai dialog native, Escape, tombol, swipe gambar dan fokus browser; gerakan galeri tidak memindahkan halaman ke section lain.

Desktop memakai panel undangan maksimum 460 px di tengah bidang taupe, dengan nama/dekorasi di margin lebar. Mobile memakai lebar penuh, header sticky, safe area, tinggi dinamis dan form 16 px agar pengisian nyaman. Pemeriksaan screenshot/perangkat nyata masih menjadi batas lingkungan, sebagaimana dicatat dalam implementation notes.
