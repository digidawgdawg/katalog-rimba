# Pustaka master undangan Rimba

Sumber template berada di aplikasi Laravel ini. Folder proyek lama `digitalrimba` bukan sumber katalog atau build produksi.

```text
resources/invitations/
├── _shared/                     Komponen, logika dan style lintas template
│   ├── components/
│   ├── lib/
│   └── styles/
├── themes/
│   ├── adat/<id-template>/
│   ├── elegant/<id-template>/
│   ├── floral/<id-template>/
│   └── minimalist/<id-template>/
└── library-history/             Catatan kategori/paket dan ZIP sumber lama
```

Setiap folder template memiliki `invitation.config.json`, `template.manifest.json`, kode `src/`, dan aset tayang `public/`. Berkas kontrak `TEMPLATE.md` tetap di akar template bila tersedia. Folder opsional `assets/source/` menyimpan gambar sumber dan lembar ilustrasi; `assets/generated/` menyimpan bahan render yang sudah digunakan oleh alat build. Catatan desain tambahan berada di `docs/source/`. Skrip pengolah aset tetap berada di lokasi tooling masing-masing template.

Nama paket tidak digunakan sebagai tingkat folder. Satu master mengikuti hak fitur Kenangan, Kisah, atau Warisan melalui konfigurasi aplikasi. ID, slug, URL preview dan URL aset tetap dipertahankan. Twilight Castle berada di kategori `elegant`; nama folder Dayak dan Melayu memakai ID kecil `dayak` dan `melayu`.

Ada 43 master terdaftar (termasuk Cherie Rouge) dan satu draft `minimalist/lumiere-note-scroll` yang dipertahankan tanpa didaftarkan otomatis. Draft tersebut belum memiliki entry build atau tes renderer lengkap. Penambahan folder tidak otomatis menerbitkannya. Registry aktif ada di `app/Services/WorkspaceThemeCatalog.php` dan definisi build ada di `resources/js/build/build-renderers.mjs`.

Hasil build yang dihosting berada di `public/assets/renderers/<id-template>/`, bukan tempat mengedit sumber. Pasang alat build dengan `npm ci --ignore-scripts --prefix resources/js/build`; versi compiler, React, Motion, dan pengolah gambar dikunci di `resources/js/build/package-lock.json`. Builder tidak memakai dependensi dari snapshot privat. Jalankan `node resources/js/build/build-renderers.mjs <id-template> --runtime-only` untuk membangun kode template tertentu, atau `npm run build:renderers` untuk seluruh registry tanpa mengganti thumbnail. Hilangkan `--runtime-only` hanya bila sengaja membuat ulang artwork katalog. `npm run build` membangun antarmuka katalog/dashboard serta worker autentikasi privat.

Alat build berada di `resources/js/build/`, adapter integrasi renderer di `resources/js/renderer/`, dan pengelola preview/server lokal di `resources/js/runtime/`. Pemisahan ini tidak memindahkan sumber master atau mengubah URL aset hasil build. Tetap gunakan `Start-Rimba.ps1` dan `Start-OriginalTheme.ps1` dari akar aplikasi sebagai launcher pengembangan.

Snapshot asli dan dependensi preview pengembangan mandiri berada di `storage/app/private/theme-previews/`. Struktur historis `invitation/themes/<kategori>/<paket>/<id>` pada snapshot dan runtime privat sengaja tetap dipertahankan. Helper preview memetakan ID historis ke sumber baru dan menyediakan komponen bersama pada kedua kedalaman impor. Arsip ini dipakai launcher preview pengembangan lama; build produksi, typecheck, alat aset, dan tes renderer memakai paket build proyek di `resources/js/build/`.

Penataan tanggal 18 November 2026 menyimpan daftar pemindahan, salinan teks sebelum perubahan, dan hash aset di `storage/app/private/reorganization-backups/2026-11-18/`. Skrip satu kali ada di `tasks/organize-invitation-library.mjs`; mode bawaan hanya membaca dan melaporkan rencana. Bila tidak ada lagi folder paket lama, skrip tidak memindahkan apa pun.

Folder checkout lama `digitalrimba/` masih berada di akar aplikasi karena Windows menolak pemindahan direktorinya ke arsip. Folder itu tidak digunakan oleh registry, sumber master aktif, atau builder Laravel. Jangan menyamakan isinya dengan pustaka ini.
