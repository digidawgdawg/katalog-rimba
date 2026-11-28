# Amour Lace — master undangan kategori Elegan

ID `amour-lace-scroll`, versi `1.0.0`. Preview lokal: <http://127.0.0.1:8000/preview/amour-lace-scroll>.

Acuan visual pengguna: `C:/Users/Acer/Documents/Rimba/elegant 1.jpg`. Panduan integrasi/kualitas: `RIMBA_PROMPT_CODEX_MASTER_TEMPLATE_DARI_WARM_NARRATIVE.md`. Kertas ivory dengan renda halus, foto editorial, sketsa manor, garis hati wine, dresscode pita, kalender pekan pernikahan dan RSVP espresso. Font lokal **Playfair Display SC** dan **Mazzard** dipertahankan.

Preview katalog/admin membuka fitur undangan Warisan; editor dan undangan pelanggan mengikuti snapshot paket pesanan. Scroll vertikal native dan animasi section lambat mengikuti instruksi pengguna terbaru, menggantikan arah slideshow horizontal dari panduan lama. Cover platform Buka Undangan diteruskan ke cover isi, bukan melompati salam/mempelai. Tidak ada panel Tampilan contoh atau kontrol play mengambang. Preview desktop menggunakan frame HP existing; mobile memakai wrapper responsif platform.

## Perintah dari akar katalog_rimba

```powershell
node resources/invitations/themes/elegant/amour-lace-scroll/build-assets.mjs
node resources/invitations/themes/elegant/amour-lace-scroll/typecheck.mjs
node resources/js/build/build-renderers.mjs amour-lace-scroll
php artisan rimba:themes-sync --theme=amour-lace-scroll --no-interaction
php artisan test --compact tests/Feature/AmourLaceIntegrationTest.php
node --test tests/amour-lace-renderer.test.mjs tests/linen-vow-motion.test.mjs
```

Tema memakai compiler, React dan tool build yang sudah terpasang pada runtime renderer proyek. `package.json` menyediakan build/typecheck tanpa penambahan dependensi atau server Next.js baru. Saat hosting, bundle dan media di `public/assets/renderers/amour-lace-scroll` dilayani Laravel. Tidak membutuhkan folder `digitalrimba` atau CDN aset template.

`invitation.config.json` berisi data contoh, `invitation.schema.json` kontrak versi 1, dan `template.manifest.json` urutan 14 section. Media/identitas pelanggan yang kosong tidak diganti dengan demo. Nama Alya/Raka, foto, venue dan rekening pada preview adalah data ilustratif; RSVP katalog merupakan simulasi tanpa penulisan database.

## Dokumen

- [Desain, section dan motion](./docs/amour-lace-scroll.md)
- [Asal-usul aset](./docs/ASSET_MANIFEST.md), [prompt/hash lengkap](./assets.manifest.json)
- [Integrasi Laravel dan editor](./docs/LARAVEL_INTEGRATION.md)
- [Pemeriksaan dan batas verifikasi](./docs/IMPLEMENTATION_NOTES.md)
