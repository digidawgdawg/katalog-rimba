# Noir Vow

## Pembaruan sinematik — 7 November 2026

Noir Vow memakai video detail pernikahan (cincin/tangan) sebagai bidang pembuka, potret tegak bersudut tegas, bab kisah dengan foto lebar, album geser dengan perbesaran foto, informasi acara langsung, dan swatch dresscode berlabel. Monogram berulang, cincin foto dan garis dekoratif dihilangkan dari tampilan aktif. Palet monokrom, font tema, nama tamu, editor per section, peta/kalender, salin rekening dan pembatasan paket tetap memakai integrasi Rimba. Penutup ditempatkan setelah seluruh section tambahan.

Video yang diberikan pengguna disalin tanpa perubahan ke `public/images/couple-film.mp4` (871.828 byte; SHA-256 `817b36619cdafe75b78c5c115598c0035d2677776317f4e34405179bf0788ef2`). `coverVideo` dan `demoVideo` menunjuk ke aset Noir Vow sendiri, sehingga preview Warisan tidak lagi memakai video contoh Minimalis Burgundy. Durasi video 15.065 detik dan isinya detail cincin/tangan, bukan potret wajah. Aset ambient asli tetap disimpan. Video pelanggan yang diteruskan bridge melalui `videoUrl` diprioritaskan untuk latar desktop/mobile; foto cover/galeri menjadi cadangan. Tidak ada perubahan hak paket pada server.

Video latar senyap, berulang dan memakai `playsInline`; pemutaran dimulai setelah gerbang pembuka terbuka, dijeda saat panel/tab tidak terlihat, serta mengikuti pilihan animasi dan Reduced Motion. Tombol jeda tersedia pada pembuka. Jika autoplay atau video gagal, foto tetap terlihat. Entrance berjalan sekali per elemen: cover 560ms, salam 460ms, potret 600ms dengan translateY 18px/scale .985, foto/copy kisah dan album 520ms, kelompok informasi 460ms, serta penutup 560ms. Stagger 60/120/180ms dibatasi per kelompok dan memakai --noir-ease; .section-shell tidak ikut bergerak sehingga tidak ada entrance bertumpuk. Heading RSVP dan umpan balik hanya fade 180ms; field tetap diam. Fokus langsung membuka target/leluhur serta membatalkan gerak yang sedang berjalan, tanpa transisi atau jeda. Reduced Motion langsung terbaca tanpa translate/scale/stagger, sedangkan opt-in full tetap eksplisit. Observer mengabaikan pembaruan teks countdown dan dibersihkan saat renderer dilepas.

Arah komposisi mengacu pada [Cassandra & Damiean](https://cassandradamiean.katsudoto.id/843472), menggunakan video yang diberikan pengguna dan aset yang tersedia di proyek, tanpa mengambil foto dari situs acuan. Inspeksi browser pascabuild dilakukan langsung; hasilnya dicatat di bawah.

Verifikasi pembaruan: **366 tes JavaScript aplikasi, 37 tes kontrak/render Noir Vow, 6 tes integrasi PHP SQLite / 66 assertion**, serta typecheck 46 file tanpa error lulus. Dua belas tes sinematik mencakup media/gate, peran tiap section, target tanpa nesting, sekali masuk, mutasi countdown, penambahan/penghapusan DOM, fokus saat transisi, Reduced Motion, cleanup, pemulihan mat foto dan checksum aset preset. Bundle produksi terbangun dan terparse (JS 366.634 byte; CSS 55.070 byte); thumbnail tetap 1080 x 1350. Kedua foto lokal cocok byte demi byte dengan sumber yang disetujui, dan video asli memiliki checksum yang sama. Inspeksi Chrome nyata melalui CDP pada mobile 390x844, viewport sempit 320x780 dan desktop 1440x900 menunjukkan seluruh 14 section preview terbaca, target tanpa nesting, tidak ada overflow horizontal, foto rusak atau exception JavaScript. Shell desktop tiga kolom dipertahankan dengan iframe 498x832. Transisi terlihat berjalan lalu menetap; klik foto saat album masih bergerak membatalkan dua transisi segera, membuka dialog, dan Escape mengembalikan fokus. Album tetap dapat digeser secara native. Input demo berfont 16px, tinggi sekitar 54.8px, dapat diketik tanpa animasi field. Reduced Motion menghasilkan nol target pending/transform dan video latar dijeda/disembunyikan. Google Fonts dan Maps diblokir ERR_NETWORK_ACCESS_DENIED oleh lingkungan pemeriksaan; pembatasan tidak dilewati. Perangkat ponsel fisik belum diuji. Bukti runtime dan screenshot tersimpan di storage/screenshots/noir-motion-review/after-mobile-runtime.json, after-desktop-narrow-runtime.json serta after-*.png.

## Footer dan transisi penutup — 9 November 2026

Logo Rimba pada footer putih kini memakai monogram lokal yang sama, berukuran 48 × 48 px, dengan filter `brightness(0)`. Filter inversi sebelumnya mengubahnya menjadi putih di atas bidang putih. Teks "Dibuat oleh" memakai ukuran 14 px dan bobot normal; bidang merek mengikuti ukuran isi dan menyisakan ruang bawah untuk kontrol musik. Footer tetap berada dalam alur dokumen.

Jika Turut Mengundang langsung mendahului penutup, latarnya memudar dari lapisan baca 97% ke lapisan film 78%; penutup mulai pada lapisan 78% yang sama lalu kembali ke lapisan baca. Semua warna mengikuti token palet. Ketika Turut Mengundang dinonaktifkan atau dipindah, penutup memiliki gradasi mandiri tanpa mengandalkan section tersebut. Video, data pelanggan, font dan animasi dipertahankan.

Validasi: 49 tes Noir/kontrak tema lulus; build Noir, parsing JS/CSS dan HTTP stylesheet/logo lulus. Bundle CSS 56.232 byte dan JS 366.634 byte. Screenshot pengguna ditinjau untuk diagnosis. Pemeriksaan screenshot terbaru pada browser otomatis belum berhasil: `Page.enable` timeout akibat proses GPU Chrome yang gagal; tampilan desktop/mobile terbaru belum diklaim terverifikasi secara visual.

## Integrasi Rimba

**Cara penyajian saat ini:** Laravel menyajikan bundle produksi pada
`/renderers/noir-vow`; preview tidak memerlukan Node atau port 3105. Bangun ulang
dari root `katalog_rimba` dengan `node resources/js/build/build-noir-renderer.mjs`
setelah mengubah sumber. Hasil JS/CSS/aset pada `public/assets/renderers/noir-vow`
harus ikut diunggah bersama aplikasi Laravel. Build menggunakan paket yang sudah
terpasang, mempertahankan semua 31 aset, dan memakai bridge asal/parent/channel
yang sama. Font Google dimuat tanpa memblokir pembukaan undangan. Konfigurasi
`RIMBA_BUNDLED_NOIR_VOW=false` mengaktifkan kembali mode Next.js terpisah untuk
pengembangan khusus; langkah port 3105 di bawah merupakan jalur legacy tersebut.

Riwayat pemulihan 4 November 2026: lulus 338 tes PHP, 101 tes JS aplikasi, 37 tes template, typecheck,
serta build bundle. HTTP preview/aset berhasil saat Node 3105 mati. Inspeksi visual
browser baru belum tersedia pada sesi pemulihan; tangkapan lama tetap merupakan
bukti tahap integrasi sebelumnya.

Identitas tetap `noir-vow`; nama di katalog/admin/editor adalah **Noir Vow**.
Master `template.manifest.json` versi **1.0.0** mempertahankan alur scroll,
amplop, monokrom, video, font dan aset asli. `/rimba` memakai bridge Laravel
dengan pemeriksaan origin, parent, channel dan ID template. Laravel menyimpan
konten, membatasi akses pemilik/hak paket dan menerima RSVP undangan terbit.

```powershell
# Jalankan dari root katalog_rimba
.\Start-OriginalTheme.ps1 -Theme noir-vow -Integrated -PrepareOnly -Port 3105
.\Start-Rimba.ps1
```

Preview katalog: `http://127.0.0.1:8000/preview/noir-vow`. Pelanggan dapat memilih
Noir Vow di editor, mengedit data lalu menyimpan/publikasi seperti template lain.
Preview privat melewati amplop pembuka. RSVP katalog/privat tidak menulis data;
konfirmasi undangan terbit diteruskan melalui bridge ke Laravel dengan CSRF.
Tampilan awal tetap memakai palet/font asli; kustomisasi warna/font/animasi dan
video/cerita/susunan acara/turut mengundang mengikuti paket dari Laravel.

`RIMBA_NOIR_VOW_RENDERER_URL` menentukan origin (default lokal port 3105).
Produksi memerlukan origin HTTPS dan `NEXT_PUBLIC_STUDIO_ORIGINS` yang sesuai.
Mode Next.js terpisah memakai Webpack dalam pengembangan; bundle produksi Laravel
dibangun melalui perintah di atas. Google Fonts, musik CDN, peta dan foto pelanggan eksternal tetap
memerlukan akses jaringan asli. Foto preset utama kini lokal; mat cerita yang gagal dimuat dilipat tanpa menghilangkan teks, dan sumber foto baru dapat pulih.
Font kustom Playfair/Mazzard pada runtime disalin launcher dari font aplikasi;
sertakan file font tersebut di `/fonts` renderer ketika menyiapkan hosting.

Pengujian: 37 tes kontrak/render template, typecheck, 336 tes PHP serta 100 tes
JavaScript aplikasi lulus. Seluruh 31 file `public` asli sama dengan snapshot
sebelum integrasi. Preview katalog/desktop/mobile diperiksa di Chrome terisolasi;
font asli/foto/musik eksternal belum seluruhnya tersedia di lingkungan pengujian.

## Catatan sumber

> **Kategori Minimalist · Noir Editorial**
> Konsep: palet monokrom, tipografi Bodoni Moda/Jost/Imperial Script dan video
> latar asli. Aset bawaan dipertahankan; fitur undangan mengikuti paket pelanggan.

Undangan Next.js mandiri sekaligus master terintegrasi Laravel Rimba. Dokumen
`DESIGN_SPEC.md` dan `ASSET_PROMPTS.md` merupakan catatan sumber, termasuk teks
warisan dari template awal; identitas aktif template tetap **Noir Vow**.

> **Menyalin tema ini?** Baca `TEMPLATE.md` — daftar apa yang wajib diganti dan
> apa yang haram disentuh. Kontraknya dijaga `bun run test`.

---

## Menjalankan

```bash
bun install
bun dev
# → http://localhost:3000
```

Coba nama tamu personal: `http://localhost:3000/?to=Nama%20Tamu`

---

## Aset gambar

Ornamen wildflower `.webp` transparan. Sumbernya diatur di `src/lib/assets.ts`:

- **Dev lokal:** otomatis ambil dari `public/images/` (env CDN tidak diset) —
  `bun dev` langsung tampil tanpa akses jaringan ke R2.
- **Produksi:** set `NEXT_PUBLIC_THEMES_CDN` saat build → aset diambil dari R2
  (`<CDN>/minimalist/kenangan/noir-vow/<file>`).

Aset yang dipakai: `SudutBunga`, `BungaJatuh1–3`, `PembatasBunga`, `BingkaiFoto`,
`TangkaiKuncup`, `WreathInisial`. Background wash = CSS `radial-gradient`
(`.soft-wash`), bukan gambar.

---

## Sections (13 — tier kenangan)

`cover` · `greeting` · `couple` · `lovestory` · `akad` · `resepsi` · `dresscode` · `gallery` · `rsvp` · `gift` · `rundown` · `turut` · `closing`

Atur urutan & aktif/nonaktif di `invitation.config.json` → `sections`.

---

## Konten

Semua teks/data undangan ada di `invitation.config.json` (pasangan, acara, galeri,
rekening, palet warna, font). Tidak perlu sentuh komponen untuk ganti isi.


## Media preset lokal - 7 November 2026

Foto pasangan preset memakai salinan byte-identik demo-couple.webp milik demo Minimalis Burgundy yang sudah tampil sebagai fallback katalog sebelumnya. Salinan berada di public/images milik Noir, sehingga preset tidak bergantung pada URL tema lain. demo-film-still.webp adalah frame 1280 x 720 dari video lokal couple-film.mp4 pada detik 5.764, diekspor melalui canvas saat inspeksi browser. Video berisi detail cincin/tangan; frame tersebut dipakai untuk cerita kedua dan foto galeri kedua, bukan sebagai potret orang. Potret preset dan cerita pertama/ketiga memakai foto pasangan. Berkas media asli dipertahankan; konfigurasi pelanggan tidak diubah.

Referensi foto eksternal preset sebelum lokalisasi:

| Bidang preset | Referensi sebelumnya |
| --- | --- |
| groom | https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80 |
| bride | https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80 |
| gallery 1 | https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1200&q=80 |
| gallery 2 | https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80 |
| gallery 3 | https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=600&q=80 |
| gallery 4 | https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=600&q=80 |
| gallery 5 | https://images.unsplash.com/photo-1532712938310-34cb3982ef74?auto=format&fit=crop&w=600&q=80 |
| gallery 6 | https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1200&q=80 |
| story 1 | https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=400&q=80 |
| story 2 | https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=80 |
| story 3 | https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=400&q=80 |
