# Kontrak dan integrasi

## Jalur yang bekerja

Registry `WorkspaceThemeCatalog` membaca source master, `BundledInvitationRenderer` menyajikan bundle pada origin Laravel, dan `ReactInvitationRenderer` menyiapkan iframe/channel/config/mode. Katalog dan admin memakai contoh Warisan yang sama. Editor pribadi dan undangan publik memakai data undangan milik pelanggan melalui `InvitationPresentation` dan `InvitationThemeConfig`.

| Route | Perilaku |
| --- | --- |
| `/preview/minimalis-burgundy` | Katalog Warisan ilustratif, tanpa pembelian, RSVP simulasi lokal |
| `/admin/themes/{id}/preview` | Contoh sama melalui autentikasi admin |
| `/invitations/{id}/edit` | Editor dengan isian sesuai hak pesanan |
| GET/POST `/invitations/{id}/preview` | Draft pemilik; perubahan visual tanpa penerbitan |
| PUT `/invitations/{id}` | Validasi, otorisasi, batas media, penyimpanan Laravel |
| `/u/{slug}` | Undangan terbit yang masih layak digunakan |
| POST `/u/{slug}/rsvp` | Respons publik dengan validasi, CSRF dan rate limit existing |
| GET `/api/v1/invitations/{slug}` | Payload presentasi terbit; bukan endpoint draft atau data akun |
| POST `/api/v1/invitations/{slug}/rsvp` | API respons existing, divalidasi/dibatasi server |

Draft, belum berhak terbit, dan undangan kedaluwarsa tetap ditolak. Tidak pernah menggantinya dengan pengantin atau foto contoh.

## Adaptasi kontrak prompt ke aplikasi

Prompt memperbolehkan kontrak menyesuaikan backend yang nyata. Aplikasi memakai `schemaVersion: 1` integer, `templateVersion: "1.0.0"`, `couple.bride.name`, `events.akad/resepsi`, `gallery[].src`, `music`, `bankAccounts`, `giftShipping` dan `sections.order/enabled`, bukan membuat kontrak kedua dengan `shortName`, `event.sessions` dan `schemaVersion:"1.0"`. Tipe lengkap ada di `config-types.ts`; JSON schema dan validator runtime disertakan.

Konfigurasi pelanggan tidak di-merge dengan contoh. Renderer menerima `entitlements` dari Laravel: `photos`, `story`, `video`, `customMusic`, `customStyle`, `shipping`. Backend menyaring konten/media sebelum dikirim; guard renderer hanya lapisan presentasi tambahan.

| Fitur / field editor | Hak server |
| --- | --- |
| Galeri `photos`, profil dan dua potret | Kuota `limits.photos`; potret terpisah dari galeri |
| `story`, `reception_*`, `dresscode`, `dresscode_colors[*][hex/name]`, loading personal | `limits.story` |
| Unggah `music`, katalog `music_track_id` | Custom sesuai `limits.custom_music`; katalog mengikuti platform |
| Unggah `video` | `limits.video` |
| `theme_palette`, `font_style`, `animation`, `rundown`, `inviting` | `limits.custom_style` |
| `gift_recipient`, `gift_address`, `gift_notes` | `limits.custom_style` yang saat ini merupakan hak Warisan |
| Rekening `bank_name/number/holder`, RSVP dan ucapan | Fitur dasar existing |

Alamat kado adalah data terpisah dari rekening. Disimpan di JSON `details` existing dengan batas panjang; tidak membutuhkan tabel/migrasi baru. Field tidak berhak ditolak saat update dan dibuang saat presentasi data legacy. Dresscode menerima maksimum enam swatch berformat hex dan label; editor menyediakan tiga pilihan awal yang dapat diganti. Error payload tidak boleh membuat editor menjadi HTTP 500.

Mode katalog menggunakan semua capability Warisan hanya untuk data contoh. Query seperti `?plan=warisan&demo=1` tidak membuka fitur pelanggan. Harga paket admin, snapshot pembelian, pembayaran dan ketentuan akun tidak diubah.

## Bridge dan keamanan

Event tetap kompatibel: `RIMBA_RENDERER_READY`, `RIMBA_RENDERER_CONFIG`, `RIMBA_RENDERER_RENDERED`, `RIMBA_RSVP_SUBMIT`, `RIMBA_RSVP_RESULT`. Origin eksplisit, `event.source` parent, channel acak 40 karakter, batas payload UTF-8 1 MiB, bentuk/versi data dan usia sesi delapan jam diperiksa. Tidak memakai wildcard untuk payload sensitif. Setelah sesi berakhir, muat ulang halaman.

Payload respons hanya nama, kehadiran, jumlah tamu 1–10 dan pesan maksimum 1000 karakter. Public RSVP menunggu acknowledgement Laravel dan mencegah submit ganda. Mode katalog melakukan simulasi di state komponen, tanpa fetch, tanpa localStorage, tanpa menambah database. Private mode tidak mengirim respons.

Teks pelanggan dirender oleh React/Blade yang melakukan escaping. URL media/Maps/Instagram dibatasi ke skema aman; HTTP media hanya untuk origin loopback lokal yang sesuai. Palette/font disaring dan hanya diterapkan sesuai hak. Tautan share publik berasal dari named route Laravel, bukan URL iframe internal; katalog membagikan link preview sendiri.

Shared engine sekarang menghormati posisi video dalam order dan `enabled.video:false`; master lama tanpa posisi video tetap memakai perilaku default yang kompatibel. Input/form/video/lightbox/galeri bersarang tidak mengambil alih swipe deck.

## Batas platform yang tetap nyata

- Ucapan disimpan ke dashboard pasangan. Belum tersedia feed ucapan publik termoderasi; master tidak mengekspos daftar tamu/pesan.
- Reminder RSVP, WhatsApp Blast, pengiriman WhatsApp otomatis, DNS/TLS dan mapping custom domain membutuhkan integrasi platform/provider. Master tidak berpura-pura menjalankan layanan tersebut.
- Nomor telepon wajib dan pertanyaan RSVP tambahan belum memiliki kontrak penyimpanan backend di aplikasi ini. Karena opsional dalam prompt, field tersebut tidak ditampilkan sebagai fitur yang seolah sudah tersimpan.
- Waktu acara dipetakan ke Asia/Jakarta sesuai editor platform. UI ID/EN diterjemahkan; teks pribadi tetap sesuai input, dan zona waktu multiwilayah belum ditambahkan sebagai isian editor.
- Builder memakai toolchain lokal existing; proses CI dari checkout bersih masih perlu provisioning dependensi. Bundle produksi yang sudah dibuat tidak memerlukan Node runtime untuk dilayani.
