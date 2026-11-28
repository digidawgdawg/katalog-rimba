# Integrasi Amour Lace

## Registry dan hosting

`WorkspaceThemeCatalog` memetakan `amour-lace-scroll` ke `elegant/kenangan/amour-lace-scroll`, kategori Elegan dan nama Amour Lace. BundledInvitationRenderer, builder React, deskripsi Theme, opening kategori Elegan, metadata section dan foto editor mengenali ID baru. Sinkronisasi aktual hanya `--theme=amour-lace-scroll`, tanpa restore tema yang dihapus admin.

Source, config/schema/manifest dan PNG ada di `resources/invitations`; output produksi ada di `public/assets/renderers/amour-lace-scroll`. Tidak menambah aplikasi Laravel, database, dependency, port Next.js, atau deployment per pelanggan. Runtime production cukup Laravel serta bundle/media yang sudah dibuild.

## Jalur existing yang digunakan

| Jalur | Fungsi |
|---|---|
| `/katalog?kategori=Elegan` | Listing tema aktif |
| `/preview/amour-lace-scroll` | Demo Warisan dengan phone frame dan opening Elegan |
| `/admin/themes/{id}/preview` | Preview admin dengan config Warisan yang sama |
| `PUT /invitations/{id}/template` | Ganti tema pelanggan melalui policy existing |
| `/invitations/{id}/edit` | Editor per section, termasuk foto sampul/cerita/penutup/poster |
| `POST /invitations/{id}/preview` | Preview draft tanpa menyimpan |
| `PUT /invitations/{id}` | Simpan details/media sesuai order snapshot |
| `/invitations/{id}/preview` | Preview privat tanpa RSVP write endpoint |
| `POST /invitations/{id}/publish` | Publikasi melalui controller existing |
| `/u/{slug}` | Undangan publik dan endpoint RSVP dari Laravel |
| `/renderers/amour-lace-scroll` | Dokumen iframe; memerlukan konfigurasi bridge host |

## Editor dan hak paket

Warisan membuka foto unlimited, story, video, custom music, warna/font/animasi, rundown/turut mengundang dan pengiriman kado. Editor baru juga menampilkan deadline RSVP opsional serta pesan berbagi WhatsApp di penutup. Metadata `rsvpDeadline` mengikuti customStyle. Tanggal deadline hanya pengingat di tampilan, tidak otomatis menutup formulir atau mengirim pesan. Label animasi editor menyebut scroll lembut, bukan efek bunga yang tidak ada pada tema ini.

`InvitationThemeConfig` memetakan data pelanggan ke 14 section. `InvitationTemplateContent` menyediakan default teks dan field foto. Backend memakai snapshot pesanan; caller/query `?plan=warisan` tidak mengubah hak. Filter frontend menambah pertahanan presentasi. Data foto, video, musik dan identitas demo tidak digabung ke undangan pelanggan yang kosong. JSON konfigurasi contoh bukan database pelanggan.

Form katalog merupakan simulasi; editor tidak dapat menulis RSVP. Undangan publik menunggu acknowledgment server sebelum sukses, memakai lock double-submit dan mempertahankan input jika gagal. Endpoint RSVP berasal dari `rsvpEndpoint` host, bukan URL yang ditebak di React. Akses pemilik lain tetap 404. Reminder scheduler, WhatsApp blast dan domain khusus tidak ditambahkan oleh master ini; fitur berbagi memakai alur WhatsApp existing.

## Bridge dan keamanan

`useRimbaRenderer` existing memvalidasi parent/source, origin, channel 40 karakter, templateId, maksimal payload 1 MiB dan sesi 8 jam. Validator memeriksa struktur nested presentation v1. React meng-escape teks; safeUrl/instagramUrl menolak skema aktif dan credentials URL. Media kosong tidak menghasilkan src kosong. Opening menunggu renderer siap, lalu masuk cover isi. Footer memakai logo-only RimbaLogo bersama. Palet/font asli dapat diganti melalui editor sesuai paket; tidak ada menu konfigurasi demo yang menutupi preview.
