# Integrasi Laravel

## Alur yang benar-benar digunakan

1. `WorkspaceThemeCatalog` membaca manifest/config master dari `resources/invitations/themes/minimalist/modern-editorial-slideshow`.
2. `rimba:themes-sync --theme=modern-editorial-slideshow` mendaftarkan satu desain tanpa memulihkan desain lain yang dihapus admin.
3. `BundledInvitationRenderer` menyajikan bundle produksi melalui route `/renderers/modern-editorial-slideshow` pada origin Laravel yang sama.
4. `ReactInvitationRenderer` menyiapkan mode, channel acak 40 karakter, draft/published config dan URL RSVP. Iframe menerima konfigurasi melalui handshake yang sudah dipakai Rimba.
5. `InvitationPresentation` menyaring media/fitur berdasarkan `order.plan_snapshot.limits`. `InvitationThemeConfig` memetakan data terotorisasi ke schema master.
6. Editor generik tetap menyimpan konten/media ke model undangan yang sama. Salam/penutup kini tersedia juga untuk Modern Editorial. Tidak ada tabel/database/proyek per pelanggan baru.

Label metadata sumber legacy `digitalrimba` pada database tetap kompatibel; label itu bukan lokasi file. Master dan bundle tidak membaca folder lama tersebut.

## Route

| Route | Pengguna dan batas |
| --- | --- |
| GET /katalog | Thumbnail cover asli statis, tanpa JS/audio/form tersimpan |
| GET /preview/modern-editorial-slideshow | Contoh deterministik; bukan data pelanggan |
| GET /admin/themes/{id}/preview | Preview contoh yang sama, autentikasi admin terpisah |
| GET/POST /invitations/{id}/preview | Pemilik saja; draft/private, tidak menerbitkan undangan |
| PUT /invitations/{id} | Validasi editor, kepemilikan, hak paket dan penyimpanan Laravel |
| POST /invitations/{id}/publish | Jalur publikasi existing; tidak di-bypass master |
| GET /u/{slug} | Hanya undangan publik yang masih dapat digunakan |
| POST /u/{slug}/rsvp | Jalur browser dengan CSRF dan rate limit existing |
| GET /api/v1/invitations/{slug} | Kontrak published-only v1; tidak mengungkap order/email pengguna |
| POST /api/v1/invitations/{slug}/rsvp | Jalur API existing, validasi dan throttle server |

Renderer terintegrasi menggunakan bridge; tidak mengambil tenant sendiri dari Host dan tidak melakukan fetch ke endpoint yang dikirim tamu. API v1 tetap tersedia untuk integrasi platform yang sah. Draft/kedaluwarsa/belum layak publik menghasilkan 404, bukan demo pasangan lain.

## Kontrak

`invitation.schema.json` menjabarkan kontrak. Field utama: `schemaVersion:1`, `templateId`, `templateVersion:"1.0.0"`, `locale`, `couple`, `events`, `gallery`, `music`, `sections`, `greeting`, `closing`. `theme` ada pada contoh katalog; undangan nyata memakai warna default bundle dan `style` yang disaring server. Tidak melakukan deep merge data contoh ke data pelanggan.

Envelope pesan kompatibel:

```json
{
  "type": "RIMBA_RENDERER_CONFIG",
  "channel": "40-character-random-channel-from-Laravel",
  "mode": "private",
  "config": { "templateId": "modern-editorial-slideshow", "schemaVersion": 1 },
  "style": { "palette": null, "fontFamily": null, "animation": null },
  "videoUrl": null
}
```

Contoh di atas hanya envelope; `config` wajib lengkap sesuai schema. Tipe TypeScript ada di `src/lib/config-types.ts`, validasi runtime pada `validate-config.ts`.

Event tetap `RIMBA_RENDERER_READY`, `RIMBA_RENDERER_CONFIG`, `RIMBA_RENDERER_RENDERED`, `RIMBA_RSVP_SUBMIT`, `RIMBA_RSVP_RESULT`. Origin eksplisit berasal dari iframe/referrer yang sesuai konfigurasi, `event.source` wajib parent yang benar, dan channel harus cocok. Kebijakan master ini membatasi pesan 1 MiB UTF-8, bentuk config, versi dan usia sesi 8 jam. Setelah kedaluwarsa, muat ulang halaman. Tidak memakai origin wildcard untuk pesan sensitif.

Payload RSVP hanya `name`, `attendance`, `guests`, `message`; bridge Laravel memilih endpoint yang telah disiapkan server, bukan endpoint dari iframe. Sukses ditampilkan setelah acknowledgement; timeout/gagal tidak ditampilkan sebagai sukses. Pada catalog/private, UI dan hook menolak penulisan.

## Hak paket

Snapshot pesanan adalah sumber otorisasi. Nama folder master bukan hak paket. Gallery menerima hasil pembatasan backend (15/25/unlimited menurut snapshot) tanpa slice lima foto. Love story/resepsi/dresscode mengikuti `story`; extras, palet, font dan animasi mengikuti `custom_style`; unggahan musik mengikuti `custom_music`; video mengikuti `video`. Backend tetap memeriksa update meskipun payload browser dimanipulasi. Warna mengubah permukaan, amplop, aksen dan tulisan; tidak sekadar mengganti warna teks.

Harga, masa aktif, aturan satu undangan/akun, larangan upgrade, pembayaran dan webhook tidak diubah. Template tidak memiliki Midtrans/QRIS sendiri.

## Integrasi yang belum tersedia

- Ucapan disimpan sebagai `GuestResponse.message` dan dapat dibaca pelanggan pada dashboard. Backend belum memiliki feed ucapan publik termoderasi; slide Wishes mengarahkan ke RSVP, tidak mempublikasikan daftar tamu/pesan secara otomatis.
- Belum ada host mapping database untuk subdomain/custom domain di master ini. Gunakan `/u/{slug}`. DNS, HTTPS, mapping whitelist host dan hak custom domain harus disiapkan sebagai pekerjaan platform.
- WhatsApp bantuan tetap tautan bantuan existing. Blast/reminder otomatis tidak diimplementasikan dan tidak diiklankan sebagai kemampuan master ini.
- Editor existing memiliki satu acara utama + resepsi, satu rekening, satu teks cerita, rundown/turut berupa teks. Renderer mendukung array pada schema, tetapi master ini tidak menambahkan editor multi-acara atau multi-rekening baru.
