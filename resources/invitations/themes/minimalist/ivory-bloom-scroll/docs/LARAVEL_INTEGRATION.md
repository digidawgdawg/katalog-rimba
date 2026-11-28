# Integrasi Laravel dan kontrak

Registry `WorkspaceThemeCatalog`, `BundledInvitationRenderer` dan builder Rimba mengenali `ivory-bloom-scroll`. Source berada di resources dan bundle berada di `public/assets/renderers/ivory-bloom-scroll`. Metadata sumber legacy `digitalrimba` pada database adalah label format, bukan lokasi filesystem.

## Mode dan route

| Route | Perilaku |
| --- | --- |
| `/katalog` | Cover statis dari komponen cover asli, tanpa runtime/form aktif dalam thumbnail |
| `/preview/ivory-bloom-scroll` | Contoh Warisan ilustratif; RSVP simulasi lokal |
| `/admin/themes/{id}/preview` | Data contoh sama, melalui autentikasi admin |
| `/invitations/{id}/edit` | Editor pelanggan yang sudah ada |
| GET/POST `/invitations/{id}/preview` | Draft pemilik, tanpa publikasi atau RSVP sungguhan |
| PUT `/invitations/{id}` | Validasi, otorisasi dan penyimpanan existing |
| `/u/{slug}` | Undangan terbit yang masih layak digunakan |
| POST `/u/{slug}/rsvp` | RSVP publik dengan CSRF dan rate limit existing |
| `/api/v1/invitations/{slug}` | Presentasi publik versi 1, tanpa data akun/order privat |

## Kontrak

Schema memakai format aplikasi v1: `templateId`, `templateVersion`, `schemaVersion:1`, `locale`, `couple`, `events`, `gallery`, `music`, `sections`, `entitlements`, `giftShipping`, `shareUrl`. Typed contract dan validator runtime disertakan. Manifest memakai `renderer:continuous-scroll`, `navigation.kind:scroll`, dan daftar `sections`; tidak membuat salinan manifest kedua yang dapat berbeda isinya.

`InvitationPresentation` menyaring media/data menurut snapshot pesanan. `InvitationThemeConfig` menyiapkan order reader dan memetakan profil ke greeting, countdown ke akad serta agenda ke extras. Tidak melakukan deep merge contoh ke undangan nyata. Istilah folder `kenangan` tidak menentukan akses paket.

Story/resepsi/busana mengikuti `limits.story`; video mengikuti `limits.video`; lagu unggahan mengikuti `limits.custom_music`; palet/font/animasi/rundown/turut mengundang/pengiriman kado mengikuti `limits.custom_style`. Gallery berasal dari pembatasan server 15/25/unlimited; renderer tidak memotong daftar itu. Swatch warna tetap tampil ketika pelanggan hanya memilih warna tanpa deskripsi opsional. Data legacy swatch dibatasi bentuk/hex yang aman sebelum dikirim.

Semua isian memakai editor yang sama: `bride/groom`, nama lengkap, orang tua, potret, Instagram, greeting/closing, tanggal/waktu/tempat/Maps, `story`, `dresscode`, `dresscode_colors`, rekening, `gift_recipient/address/notes`, media, `rundown`, `inviting`, bahasa, palet/font. Permintaan mengubah data tetap diotorisasi Laravel; query demo tidak membuka hak pelanggan. Harga, pembayaran, masa aktif, satu undangan per akun dan larangan upgrade tidak berubah.

## Preview dan penyimpanan

Bridge tetap memakai `RIMBA_RENDERER_READY`, `RIMBA_RENDERER_CONFIG`, `RIMBA_RENDERER_RENDERED`, `RIMBA_RSVP_SUBMIT`, `RIMBA_RSVP_RESULT`. Origin eksplisit, parent window, channel acak 40 karakter, payload UTF-8 maksimum 1 MiB, bentuk/versi data dan sesi maksimum delapan jam diperiksa. Muat ulang setelah sesi berakhir. Tidak memakai target origin wildcard untuk data sensitif.

Katalog menyimulasikan respons hanya dalam state browser, tanpa fetch/localStorage/database. Private preview menolak submit. Public mode mengirim nama/kehadiran/jumlah/pesan ke endpoint Laravel yang ditentukan host dan menunggu acknowledgement; kegagalan tidak dianggap sukses. Ucapan muncul di dashboard pasangan, bukan feed publik tanpa moderasi.

Semua teks di-escape React/Blade. URL, media, Instagram dan Maps memakai normalisasi/pembatasan skema. Tautan berbagi publik berasal dari named route Laravel; preview membagikan URL katalog sendiri, bukan URL iframe ber-channel. Media privat tetap melewati route dan otorisasi platform.

## Batas platform

Reminder/WhatsApp otomatis, mapping DNS/custom domain dan feed ucapan publik termoderasi belum diimplementasikan oleh master. Editor masih memakai acara utama + resepsi, satu rekening dan cerita/rundown berupa teks; tidak ditambahkan editor multi-acara atau pertanyaan RSVP/nomor telepon yang backend-nya belum tersedia. Zona waktu mengikuti Asia/Jakarta pada editor platform. Data contoh tidak mengubah hak paket atau mengklaim layanan yang belum terhubung.
