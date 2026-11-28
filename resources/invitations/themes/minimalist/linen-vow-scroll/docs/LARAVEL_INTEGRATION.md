# Integrasi Laravel Linen Vow

## Registrasi dan build

`WorkspaceThemeCatalog` memetakan `linen-vow-scroll` ke `minimalist/kenangan/linen-vow-scroll`, kategori **Minimalis**, nama **Linen Vow**. `BundledInvitationRenderer` dan `resources/js/build/build-renderers.mjs` mengenali ID tersebut. `Theme::description()` mempunyai deskripsi khusus. Sinkronisasi hanya tema ini, tanpa restore tema lain atau perubahan paket/harga.

Bundle React/CSS dan seluruh media tersimpan di `public/assets/renderers/linen-vow-scroll`; Laravel melayaninya saat hosting. Tidak ada port development tambahan. Runtime build memakai dependensi renderer yang sudah terpasang; instalasi server baru mengikuti README utama proyek.

## Alur yang terhubung

| Jalur | Fungsi |
|---|---|
| `GET /katalog?kategori=Minimalis` | Koleksi termasuk Linen Vow jika aktif menurut admin |
| `GET /preview/linen-vow-scroll` | Preview katalog Warisan, opening dan frame HP bersama |
| `GET /admin/themes/{id}/preview` | Preview admin terautentikasi dengan profil Warisan yang sama |
| `PUT /invitations/{id}/template` | Memilih tema melalui policy pelanggan existing |
| `GET /invitations/{id}/edit` | Editor mengikuti section master, termasuk foto sampul/cerita/penutup/poster video |
| `POST /invitations/{id}/preview` | Preview draft tanpa menyimpan |
| `PUT /invitations/{id}` | Simpan detail/media sesuai snapshot paket |
| `GET /invitations/{id}/preview` | Preview privat; tanpa endpoint tulis RSVP |
| `POST /invitations/{id}/publish` | Publikasi melalui controller existing |
| `GET /u/{slug}` | Undangan publik dan endpoint RSVP resmi |
| `GET /renderers/linen-vow-scroll` | Dokumen iframe; memerlukan konfigurasi bridge host |

Endpoint RSVP mengikuti nilai `rsvpEndpoint` yang dihasilkan Laravel. Jangan menebak URL berbeda atau melakukan penulisan database dari renderer. Route autentikasi, batas unggah dan fitur pembayaran tidak diubah.

## Data dan keamanan

`InvitationThemeConfig` memetakan 14 section ke data pelanggan, `InvitationTemplateContent` memetakan field editor dan menyediakan default teks. Warisan: foto unlimited, story, video, custom music/style, alamat hadiah, rundown dan turut mengundang. Kenangan/Kisah tetap mengikuti batas backend masing-masing. Query `?plan=warisan` pada preview pelanggan tidak memberi hak baru.

`useRimbaRenderer` existing memvalidasi parent window, origin host, channel acak 40 karakter, templateId, payload maksimal 1 MiB dan sesi maksimal 8 jam. Validator tema memeriksa struktur nested sesuai versi schema. Tidak ada fallback konfigurasi demo pada pelanggan. `visibleConfig` dan `visibleSections` menambah filter presentasi setelah otorisasi backend. URL media/tombol divalidasi helper bersama; React melakukan escaping teks. Media kosong tidak menghasilkan `src=""`.

RSVP katalog secara eksplisit simulasi dan tidak dikirim. Preview editor menonaktifkan submit. Undangan publik menunggu Promise acknowledgment dari bridge/server sebelum menampilkan sukses; error mempertahankan isian untuk mencoba lagi. Double-submit dikunci. Akses undangan pengguna lain tetap 404 berdasarkan policy existing.

Logo-only footer memakai komponen bersama `RimbaLogo`; opening minimalis memakai komponen platform yang sama seperti Noir Vow. Cover isi tetap ada sesudah opening. Harga dan kebijakan satu undangan per akun tetap milik aplikasi utama.
