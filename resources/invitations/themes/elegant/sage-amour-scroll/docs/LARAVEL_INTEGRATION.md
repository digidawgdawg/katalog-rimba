# Integrasi Laravel Sage Amour

Laravel 13.39.0/PHP 8.4.15/MySQL existing menangani data pelanggan. Master ID `sage-amour-scroll`, version 1.0.0, schema 1 memakai registry `WorkspaceThemeCatalog`, allowlist `BundledInvitationRenderer`, `Theme::description` dan build registry. Pendaftaran aktual hanya ID baru, tanpa `--restore`; desain lama yang dihapus admin tidak dipulihkan.

| Alur | Integrasi |
| --- | --- |
| Katalog/demo | `/katalog`, `/preview/{theme:slug}` |
| Admin | `/admin/themes`, route edit/preview existing |
| Ganti master | `PUT /invitations/{invitation}/template` |
| Editor | `GET /invitations/{invitation}/edit` |
| Preview langsung/tersimpan | `POST` / `GET /invitations/{invitation}/preview` |
| Simpan/terbit | `PUT /invitations/{invitation}`, route publish existing |
| Publik/API | `/u/{slug}`, `/api/v1/invitations/{slug}` |
| Renderer/media | `/renderers/sage-amour-scroll`, bundle lokal dan route media pelanggan existing |
| RSVP | Endpoint terotorisasi yang dikirim `ReactInvitationRenderer.rsvpEndpoint` |

Tidak ada model/database atau aplikasi Laravel kedua. `reception_map_url` dan `guest_notes` disimpan dalam JSON detail yang sudah ada. `UpdateInvitationRequest` memvalidasi panjang/jenis/hak paket serta host HTTPS peta. `InvitationPresentation` membuang data premium yang tidak diizinkan, termasuk data legacy, lalu `InvitationThemeConfig` membentuk konfigurasi master. Editor membuka bagian Acara & Lokasi ketika tautan resepsi gagal validasi.

Hak berasal dari `order.plan_snapshot.limits`, tidak dari query `?plan=warisan`, JSON demo atau pilihan warna browser. Harga, pembayaran dan aturan satu undangan per akun tidak berubah. Media pribadi, ownership, masa aktif, draft/publik dan pembatasan foto tetap memakai policy/services platform.

Bridge bersama memeriksa origin, source, channel, payload maksimum 1 MiB, sesi 8 jam dan validator schema. Teks dirender aman oleh React; link/media disaring. Tidak memasukkan nama/foto/rekening/transport demo ke undangan pelanggan. Shared scroll kini mendukung prefix `sg` selain `iv` dan `ov`. Audio diekstrak ke `InvitationAudio`; Olive Vow mempertahankan kartu audionya melalui export kompatibilitas, Sage Amour memakai kontrol header.

Mode katalog/admin adalah simulasi Warisan; RSVP tidak dikirim/disimpan. Mode private menonaktifkan pengiriman; mode public menunggu respons server dan menampilkan kegagalan secara jujur. Pengingat tanggal RSVP tidak menutup akses formulir. Tidak menambahkan seat quota, WhatsApp Blast/provider, reminder terjadwal, feed ucapan publik termoderasi, domain/TLS atau version pinning yang belum disediakan platform.
