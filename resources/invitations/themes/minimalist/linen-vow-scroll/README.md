# Linen Vow — master minimalis Rimba

ID `linen-vow-scroll`, versi `1.0.0`. Preview lokal: <http://127.0.0.1:8000/preview/linen-vow-scroll>.

Acuan visual pengguna: `C:/Users/Acer/Documents/Rimba/Minimalist 2.jpg`. Panduan kualitas dan integrasi: `RIMBA_PROMPT_CODEX_MASTER_TEMPLATE_DARI_WARM_NARRATIVE.md`. Identitas visual baru berupa stationery linen ivory, pita cocoa, benang tipis, nama pasangan besar dan foto editorial. Font lokal Playfair Display SC dan Mazzard. Foto pasangan merupakan ilustrasi AI, bukan pelanggan atau testimoni nyata.

Scroll vertikal native mengikuti keputusan pengguna terbaru. Tombol **Buka Undangan** memakai opening minimalis bersama milik platform, kemudian menampilkan cover isi sebelum salam/mempelai. Preview katalog/admin berada dalam frame HP yang sudah ada; browser mobile mengikuti wrapper platform. Tidak menambahkan server Next.js atau dependensi aplikasi baru.

## Menjalankan

Jalankan dari akar `katalog_rimba`, memakai dependensi renderer yang sudah terpasang:

```powershell
node resources/invitations/themes/minimalist/linen-vow-scroll/build-assets.mjs
node resources/invitations/themes/minimalist/linen-vow-scroll/typecheck.mjs
node resources/js/build/build-renderers.mjs linen-vow-scroll
php artisan rimba:themes-sync --theme=linen-vow-scroll --no-interaction
php artisan test --compact tests/Feature/LinenVowIntegrationTest.php
node --test tests/linen-vow-renderer.test.mjs tests/invitation-brand-footer.test.mjs
```

`package.json` menyediakan `build` dan `typecheck`; tidak ada script lint terpisah. Jangan menjalankan sinkronisasi semua tema pada database pengguna untuk menambahkan satu master; penghapusan admin harus dihormati.

Source berada di folder ini; aset produksi dan bundle berada di `public/assets/renderers/linen-vow-scroll`. Semua berkas yang diperlukan saat hosting berada di proyek katalog, tanpa folder `digitalrimba` atau CDN template lama. PNG sumber dan prompt disimpan untuk penelusuran aset; hanya WebP/media teroptimasi disalin ke public.

## Dokumen

- [Desain, konfigurasi, dan motion](./docs/linen-vow-scroll.md)
- [Aset dan asal-usul](./docs/ASSET_MANIFEST.md), [manifest beserta prompt/hash](./assets.manifest.json)
- [Integrasi Laravel](./docs/LARAVEL_INTEGRATION.md)
- [Catatan implementasi dan keterbatasan](./docs/IMPLEMENTATION_NOTES.md)

Data contoh ada pada `invitation.config.json`; kontrak pada `invitation.schema.json`, manifest section pada `template.manifest.json`. Data pelanggan datang melalui bridge Laravel dan tidak digabung dengan foto, musik, video, atau identitas demo yang kosong.
