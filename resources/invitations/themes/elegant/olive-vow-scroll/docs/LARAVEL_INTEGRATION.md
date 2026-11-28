# Integrasi Laravel

Integrasi aktual memakai Laravel 13.39.0, PHP 8.4.15, MySQL existing dan bundle React 19.2.4. Tidak ada database atau model baru. Tiga isian informasi tamu disimpan dalam JSON `invitations.details` bersama isian lain. Template terikat pada Theme existing melalui `template_package.theme_id=olive-vow-scroll`.

| Alur | Endpoint atau komponen |
| --- | --- |
| Katalog | `GET /katalog`, `GET /preview/{theme:slug}` |
| Admin | `GET /admin/themes`, edit/preview desain melalui route admin existing |
| Ganti template | `PUT /invitations/{invitation}/template` |
| Edit/simpan | `GET /invitations/{invitation}/edit`, `PUT /invitations/{invitation}` |
| Preview tersimpan/langsung | `GET` / `POST /invitations/{invitation}/preview` |
| Undangan publik | `GET /u/{slug}`, `GET /api/v1/invitations/{slug}` |
| Media | Route media undangan existing, milik pelanggan yang bersangkutan |
| Renderer | `GET /renderers/olive-vow-scroll`, bundle lokal di `/assets/renderers/olive-vow-scroll` |
| RSVP | Endpoint dari `ReactInvitationRenderer.rsvpEndpoint`, hanya pada undangan publik yang memenuhi syarat |

Registry `WorkspaceThemeCatalog`, allowlist `BundledInvitationRenderer`, build registry dan `Theme::description` mengenali master baru. Sinkronisasi hanya ID baru, tanpa `--restore`. Desain yang sebelumnya dihapus/dinonaktifkan/diubah slug oleh admin tidak dipulihkan otomatis.

`InvitationPresentation` menyaring data menurut `order.plan_snapshot.limits`; `InvitationThemeConfig` memetakannya menjadi schema 1. `UpdateInvitationRequest` menolak kiriman transport/akomodasi/deadline dan preferensi premium tanpa `custom_style`. Story/video/galeri tetap memakai aturan existing. Snapshot pembelian, harga, pembayaran dan batas satu undangan per akun tidak diubah.

Bridge bersama `useRimbaRenderer` memeriksa origin/source/channel, ukuran payload 1 MiB, umur sesi maksimum 8 jam dan validator konfigurasi. React merender teks tanpa raw HTML; link/media lewat safeUrl, Instagram dinormalisasi platform. Config pelanggan tidak digabung dengan demo: nama, rekening, media, rundown dan transportasi demo tidak bocor ke pelanggan.

Mode `catalog` menjalankan simulasi RSVP lokal berlabel. Mode `private` tidak mengirim RSVP. Mode `public` menunggu pengakuan server; kegagalan tidak ditulis sebagai sukses. Galeri mendukung 15/25/unlimited menurut data yang dilewatkan server, tidak hanya lima foto. Public/private/publish/expiration/ownership memakai route, middleware dan policy existing.

**Sudah terhubung:** katalog, daftar/edit/preview admin, pergantian master pelanggan, editor dan preview langsung, simpan, publikasi, data API, media serta penerimaan RSVP/ucapan di backend. **Belum ditambahkan oleh master:** reminder terjadwal, WhatsApp Blast/provider, domain/TLS, feed ucapan publik yang telah dimoderasi, serta penguncian renderer release per versi. Tidak ada adapter palsu yang mengaku menyelesaikan layanan tersebut. Ketersediaan infrastruktur itu tetap mengikuti platform.
