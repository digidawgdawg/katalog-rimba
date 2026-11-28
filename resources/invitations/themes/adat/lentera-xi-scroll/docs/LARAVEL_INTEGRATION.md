# Integrasi Laravel Lentera Xi

Laravel 13.39.0/PHP 8.4.15/MySQL existing menjadi sumber data. Master `lentera-xi-scroll@1.0.0`, schema 1 didaftarkan pada WorkspaceThemeCatalog, BundledInvitationRenderer, Theme::description dan registry build. Sync aktual memakai hanya `--theme=lentera-xi-scroll`, tanpa `--restore`; desain yang dihapus admin tidak dipulihkan.

| Alur | Integrasi aktual |
| --- | --- |
| Katalog/demo | `/katalog`, `/preview/{theme:slug}` |
| Admin | `/admin/themes`, route edit/preview existing |
| Pilih master | `PUT /invitations/{invitation}/template` |
| Editor/simpan | `GET /invitations/{invitation}/edit`, `PUT /invitations/{invitation}` |
| Preview | `POST` / `GET /invitations/{invitation}/preview` |
| Publik/API | `/u/{slug}`, `/api/v1/invitations/{slug}` |
| Renderer | `/renderers/lentera-xi-scroll` dan bundle lokal |
| Media/RSVP | Route media pelanggan dan endpoint RSVP yang diberikan bridge existing |

Tidak menambah model, migrasi, database atau deployment per pelanggan. `ceremony_label`, `reception_label` dan `share_message` disimpan dalam JSON details existing. Validasi label 100 karakter; pesan berbagi 1.000 karakter dengan guard custom_style. Label/peta resepsi mengikuti hak story. InvitationPresentation membuang data premium yang tidak berhak, termasuk legacy; InvitationThemeConfig memetakan konten dan memakai urutan section master.

Bridge useRimbaRenderer memeriksa origin/source/channel, validator config, maksimum payload 1 MiB dan sesi 8 jam. Teks dirender React tanpa raw HTML; URL peta memakai host HTTPS tepercaya. Media/nama/rekening demo tidak dimasukkan ke pelanggan. Galeri mengikuti batas snapshot pesanan dan ownership/expiry/draft policy tetap berlaku. Harga, pembayaran, batas satu undangan per akun tidak berubah.

Reader/audio shared digunakan ulang. Fungsi agenda dan penentuan contrast ink dipindah ke shared presentation helper; API ekspor Ivory Bloom/Olive Vow/Sage Amour tetap kompatibel dan bundle ketiganya dibangun ulang.

Katalog/admin memakai data Warisan ilustratif dan simulasi RSVP tanpa endpoint server. Preview private menonaktifkan pengiriman dan link berbagi. Public RSVP menunggu respons backend; gagal tidak ditulis sukses. WhatsApp share adalah URL `wa.me` dengan pesan terenkode dan tautan undangan; tidak mengirim otomatis dan tidak memerlukan API blast. Kenangan/Kisah memakai pesan standar; Warisan dapat mengganti pesannya.

Belum ditambahkan oleh master: WhatsApp Blast/reminder terjadwal/provider, QR berbagi dinamis, file ICS langsung, feed ucapan publik termoderasi, domain/TLS atau version pinning. Kalender Google, salin/native share dan pencatatan RSVP/ucapan backend sudah berfungsi. Tidak menampilkan email/meal/allergy/seat assignment sebagai input yang seolah-olah disimpan bila platform belum mendukungnya.
