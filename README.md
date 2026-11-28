# Rimba — Platform Undangan Digital

## Eksekusi audit lanjutan (28 November 2026)

Ketiga temuan audit lanjutan diterapkan tanpa mengubah tampilan, motion, atau thumbnail katalog:

- `MidtransGateway::synchronize()` menolak respons `pending` yang datang setelah status tersimpan menjadi `expired` atau `failed`, termasuk perubahan status yang terjadi saat permintaan provider masih berjalan. Konfirmasi pelunasan dan refund yang sah tetap diproses. Validasi referensi, nominal, jenis pembayaran, serta identitas transaksi tetap dilakukan sebelum perubahan status. Penanganan respons terlambat mengikuti [panduan notifikasi Midtrans](https://docs.midtrans.com/reference/handle-notifications).
- `BundledInvitationRenderer` memakai `WorkspaceThemeCatalog::contains()` untuk pengenalan ID pada pemeriksaan renderer, metadata, dan aset. Daftar 43 ID yang disalin di kelas renderer dihapus. Pembatasan jalur file dan dua preview sumber tetap berlaku. Tes registri memakai ID master baru serta ID yang tidak terdaftar untuk memeriksa pengenalan dinamis dan penolakan akses.
- Tes proses server nyata dipindahkan utuh ke `tests/runtime-supervisor.integration.mjs`. `npm test` menjalankan `*.test.mjs` dengan maksimal empat proses, kemudian menjalankan tahap `*.integration.mjs` secara serial. Seluruh assertion restart, pelepasan proses turunan, pemeriksaan port, batas kesiapan 10 detik, dan timeout keseluruhan 30 detik dipertahankan.

```powershell
# Dari folder katalog_rimba: seluruh tes JavaScript, lalu integrasi proses secara serial.
npm test
# Hanya tahap integrasi proses server nyata.
npm run test:runtime
```

Verifikasi eksekusi: tes regresi baru mereproduksi dua kemunduran status pembayaran dan penolakan master dari registri sebelum perbaikan. Setelah perbaikan, **184 tes PHP terkait lulus dengan 2.677 assertion**. `npm test` lulus dalam dua tahap: **1.471 tes utama dan 1 tes integrasi proses Windows**, tanpa kegagalan atau tes yang dilewati. Tes integrasi mempertahankan kode, assertion, serta batas waktu aslinya. Pint lulus untuk seluruh file PHP yang diubah. Pengujian pembayaran memakai respons provider simulasi dan database pengujian; transaksi Midtrans sungguhan serta hosting produksi belum diuji.

## Perbaikan audit kode (28 November 2026)

Sinkronisasi identitas Better Auth menggunakan transaksi SQLite `BEGIN IMMEDIATE` yang singkat sebelum pemeriksaan kata sandi. Login pertama yang datang bersamaan tidak lagi berebut membuat akun/kredensial yang sama; tiap login tetap mendapat sesi sendiri. Tes regresi mereproduksi kegagalan sebelum perbaikan dan memeriksa enam login paralel, satu identitas, satu kredensial, serta versi kata sandi pada setiap sesi.

Pembayaran Midtrans gagal/kedaluwarsa memiliki tombol **Buat Pembayaran Baru**. Sistem memeriksa kembali status provider terlebih dahulu, mengunci data pelanggan dan pesanan, lalu mengaitkan undangan yang sama ke pesanan pengganti dengan referensi baru. Konten, foto, slug, tema, harga, dan snapshot paket dipertahankan; pembayaran lama tetap tercatat. Klik ulang memakai pesanan pengganti yang sudah ada. Pembayaran aktif, lunas, refund, transfer manual, dan simulasi tidak melewati alur ini. Dashboard menampilkan pesanan yang masih terhubung ke undangan. Kegagalan provider tidak membuat pesanan baru.

Label `RSVP reminder` dan `WhatsApp blast` dihapus dari seed dan paket aktif melalui migrasi khusus, serta disaring pada tampilan paket dan penyimpanan admin. Harga, fitur lain, dan snapshot pesanan sebelumnya tidak ditulis ulang. Ini pembersihan klaim layanan yang belum tersedia, bukan penambahan pengiriman WhatsApp otomatis.

Alat build, tes renderer, typecheck, dan skrip aset memakai paket mandiri `resources/js/build/package.json` beserta lockfile, bukan dependensi snapshot privat. Next.js tidak diperlukan oleh builder; Webpack dan Terser dipakai langsung. Dependensi gambar/CSS dan dependensi transitif terkait diperbarui mengikuti temuan audit npm. Arsip preview mandiri lama tetap terpisah dari build produksi. Untuk menyiapkan mesin build baru:

```powershell
npm ci --ignore-scripts
npm ci --ignore-scripts --prefix="resources/js/build"
npm run build
npm run build:renderers
```

`build:renderers` memakai `--runtime-only` agar thumbnail tidak dibuat ulang. Kalender pernikahan yang sebelumnya identik pada sepuluh tema dipusatkan di `resources/invitations/_shared/lib/wedding-calendar.mjs`. Permintaan font Instrument Sans yang tidak digunakan dihapus dari Vite; font Rimba tetap Mazzard dan Playfair Display SC. Instalasi dependency tidak memakai `npm audit fix --force` dan tidak menjalankan lifecycle script paket.

Instalasi build yang diperbarui memakai Webpack 5.113.0, Terser 5.51.4, PostCSS 8.5.34, dan Sharp 0.35.5. Next.js tidak lagi ada pada lockfile maupun instalasi workspace build. Hasil `npm audit` yang dijalankan pengguna untuk workspace ini menunjukkan **0 kerentanan**; ini bukan hasil audit seluruh dependensi PHP atau arsip preview lama. `npm ci --dry-run --offline --ignore-scripts` berhasil memverifikasi kecocokan manifest dan lockfile. Jika npm menampilkan `prefix=true`, opsi `--prefix` telah diberikan tanpa lokasi. Alternatifnya, masuk dahulu ke `resources/js/build`, lalu jalankan `npm install --ignore-scripts` dan `npm audit` tanpa opsi tersebut.

Build seluruh renderer berhasil dengan compiler langsung. Pemeriksaan SHA-256 pada 200 file artwork katalog sebelum dan sesudah build menunjukkan tidak ada perubahan. Tes lama disesuaikan dengan kontrak yang sudah berlaku: admin terverifikasi tanpa MFA, satu CTA hero ke katalog, penghapusan desain melalui editor, folder sumber aset Melayu, serta cover khusus setiap tema. Tes autentikasi dan izin akses tetap memeriksa penolakan pengguna yang tidak berhak; tes renderer menyediakan konteks navigasi browser yang terisolasi tanpa menginstal server Next.js.

Verifikasi akhir: **1.266 tes PHP lulus, 33.126 assertion**. Seluruh **33 pemeriksaan TypeScript** lulus setelah prefix `ln` milik Lumiere Note ditambahkan ke tipe komponen scroll dan motion bersama. Koreksi tipe ini menghasilkan JavaScript yang identik. Setelah build ulang 43 master dan dua preview sumber, 24 tes integrasi/freshness renderer juga lulus (301 assertion). Pengujian JavaScript gabungan mencatat **1.471 dari 1.472 tes lulus**; satu tes integrasi startup/pemulihan server Windows melewati batas waktu saat suite berjalan bersamaan, lalu lulus pada pemeriksaan terpisah (35 tes termasuk galeri). Batas waktu dan assertion tes tersebut tidak dilonggarkan. Build Vite dan worker Better Auth berhasil; format PHP serta pemeriksaan whitespace Git lulus. Pengujian browser perangkat nyata dan transaksi Midtrans sungguhan belum dilakukan dalam perbaikan ini.

## Petunjuk pengisian form pelanggan (27 November 2026)

Form pengisian undangan menggunakan petunjuk tetap yang menjelaskan tujuan isian, contoh atau format yang sesuai, serta penggunaan teks asli jika relevan. `InvitationEditorHelp` menyediakan panduan untuk data pasangan, sampul, salam, acara, cerita per bab, dress code, hadiah, RSVP, informasi tamu, penutup, pesan berbagi, dan nama tamu. Petunjuk khusus yang sudah ada, termasuk video YouTube dan foto transparan Chérie Rouge, tetap didahulukan.

Kontrol bahasa, pemilihan template, warna, musik, font, animasi, status section, galeri, bab cerita, tautan undangan, dan penanda tamu spesial dihubungkan ke petunjuk melalui `aria-describedby`. Kontrol yang sekelompok serta editor teks template menggunakan petunjuk bersama agar penjelasan tidak berulang pada setiap pilihan. Form ulasan menyediakan petunjuk nama tampil, jumlah bintang, isi ulasan, dan persetujuan publikasi. Label tetap tampil; petunjuk tidak hanya disimpan dalam placeholder. Nama field, aturan wajib, validasi server, batas paket, dan perilaku penyimpanan tidak diubah.

Verifikasi mencakup seluruh kontrol editor pada Warm Narrative, Chérie Rouge, dan Olive Vow: setiap referensi petunjuk harus terhubung ke teks yang tersedia, termasuk keadaan belum ada error dan kontrol yang awalnya nonaktif. Pengujian susunan acara memastikan baris yang ditambahkan mempunyai ID petunjuk unik dan referensi yang tetap cocok. Sebanyak 41 tes PHP (3.303 assertion) dan 4 tes JavaScript lulus. Pemeriksaan screenshot browser belum tersedia pada sesi ini.

## Foto sampul transparan Chérie Rouge (27 November 2026)

Sampul pelanggan Chérie Rouge memakai dua unggahan khusus: foto pengantin wanita dan pria yang sudah dihapus latarnya, dalam PNG atau WebP. Editor menyediakan petunjuk foto satu orang dengan tubuh utuh, pratinjau `contain`, dan pemisahan dari foto profil serta galeri. Foto tunggal lama yang sudah diunggah tetap tersedia melalui pengaturan `Foto sampul sebelumnya`; dipakai hanya ketika kedua foto transparan belum tersedia. Sampul kosong menampilkan inisial pasangan dan tidak mengambil foto profil, galeri, atau model demo secara otomatis.

Slot `cover_bride_photo`/`cover_groom_photo` dipetakan ke `sectionPhotos.cover_bride`/`cover_groom`. Renderer pelanggan memakai komposisi dua figur yang sama dengan master, tanpa bingkai foto tunggal dan tanpa memotong tubuh. Unggahan disimpan serta disajikan dalam berkas asli agar alpha/transparansi tetap utuh. Format PNG/WebP, dimensi, ukuran maksimal 20 MB per foto, dan kuota paket divalidasi di server. Foto harus sudah tanpa latar sebelum diunggah; fitur ini tidak melakukan penghapusan latar otomatis. Pratinjau katalog tetap memakai aset master, sedangkan mode pelanggan memakai foto milik undangannya.

Verifikasi: 32 tes PHP dan 23 tes JavaScript lulus. Cakupan meliputi pemilihan Chérie Rouge, penyimpanan foto byte-identik, editor/pratinjau/publikasi, pergantian ke Linen Vow tanpa membawa slot foto yang tidak didukung, kompatibilitas Pavilion Romance, pemisahan galeri/profil, format, kuota, dan perlindungan konten undangan saat mengganti template. Pemeriksaan tambahan hasil publik setelah pergantian template juga lulus. Pint dan typecheck 24 sumber TypeScript lulus tanpa error. Build `node resources/js/build/build-renderers.mjs cherie-rouge-scroll --runtime-only` selesai untuk Chérie Rouge saja, tanpa membuat ulang thumbnail katalog. Verifikasi screenshot browser belum tersedia pada sesi ini.

## Sakelar section dan pilihan dress code pelanggan (27 November 2026)

Sakelar tampil/nonaktif setiap section tersedia langsung di atas isian, termasuk saat form dibuka dalam pop-up dashboard. Saat nonaktif, isian serta pengubahan teks template disembunyikan, sementara sakelar tetap terlihat. Akad/Pemberkatan dan resepsi mengikuti sakelar masing-masing. Nilai dan file tetap berada pada form dan ikut disimpan; status visibilitas hanya mengatur tampilan undangan. Field tersembunyi menjadi `inert`, dengan validasi browser ditangguhkan sementara agar tidak mencoba memfokuskan isian yang tidak terlihat. Saat diaktifkan kembali, aturan wajib dan status readonly semula dipulihkan. Validasi dan batas paket di server tetap berlaku.

Dress code menyediakan pilihan jumlah warna 0–6 dengan baris swatch dan nama yang ringkas. Hanya jumlah warna yang dipilih dikirim; pilihan tanpa warna tetap kosong setelah editor dibuka kembali. Opsi `Hindari warna pengantin` mempunyai sakelar tersendiri. Saat dimatikan, form anjuran disembunyikan dan anjuran tidak ditampilkan kepada tamu, sedangkan teksnya tetap tersimpan untuk digunakan kembali. Flag `dresscode_avoid_enabled` tersimpan pada JSON detail undangan, divalidasi sebagai boolean dan mengikuti hak paket fitur cerita/dress code. Undangan lama yang belum mempunyai flag mempertahankan perilakunya.

Perubahan memakai komponen editor yang sama pada dashboard dan rute editor langsung, `editor-section-options.js`, serta gaya `editor-workspace.css`. Tes pemeriksaan sakelar membedakan visibilitas section dari sakelar warna tampilan. Verifikasi akhir: 53 tes PHP (1.949 assertion) dan 27 tes JavaScript lulus, termasuk penyimpanan ketika section nonaktif, isolasi akun, validasi paket, pemulihan form, pilihan tanpa warna, dan status sakelar yang bertingkat. Pemeriksaan visual browser otomatis belum tersedia pada sesi ini.

## Arahan pemesanan katalog (27 November 2026)

Pembuka katalog kini hanya menampilkan judul dan indikator tiga langkah. Kalimat penjelasan `Lihat contoh undangan, lalu tekan Pilih desain untuk melanjutkan ke pilihan paket.` serta tautan `Pertama kali di Rimba? Lihat cara memesan` dihapus dalam semua bahasa, karena panduan tetap tersedia melalui navbar dan indikator alur. Jarak judul mengikuti spacing halaman yang sudah ada; kartu, filter, dan tautan pada navbar tetap sama.

Penghapusan pengantar diverifikasi melalui dua tes (29 assertion) untuk tampilan Indonesia/Inggris, pemilihan desain, dan akses panduan navbar. Pint serta pemeriksaan diff lulus.

Indikator tiga langkah pada katalog memakai nomor serif 01–03 tanpa lingkaran dan garis progres tipis per langkah. `Pilih desain` ditandai sebagai langkah aktif melalui teks yang lebih tegas, garis hijau, dan `aria-current="step"`. Desktop menempatkan nomor serta label berdampingan pada jalur maksimal 800 px; mobile menumpuk nomor di atas label dengan ruang pembungkus yang cukup. Label, urutan pemesanan, warna dan font Rimba dipertahankan. Indikator tetap berupa ordered list yang informatif, tanpa tombol atau navigasi tambahan. Perubahan dibatasi pada markup indikator di `catalog.blade.php` dan selector terkait dalam `customer-guidance.css`; kartu, filter, dan tata letak halaman tidak diubah.

Verifikasi: 12 tes panduan pelanggan (112 assertion), Pint, serta pemeriksaan diff lulus. Evaluasi visual awal memakai screenshot katalog dari pemilik; screenshot otomatis tampilan baru belum tersedia.

## Perapihan kartu katalog (26 November 2026)

Sesuai batas perubahan yang diminta pemilik, referensi visual produk diterapkan pada kartu di `/katalog` saja. Judul terpusat, panduan pemesanan, indikator alur, filter kategori, lebar halaman, susunan grid, dan pagination kembali mengikuti tampilan sebelumnya. Navigasi kategori bergambar, sidebar, toolbar hitungan, query agregat, serta skrip responsif yang sempat ditambahkan telah dilepas beserta terjemahan dan pengujian khusus fitur tersebut.

Kartu menggunakan garis tepi tipis, sudut 4 px, serta jarak nama/kategori dan tombol yang konsisten. Thumbnail admin tetap memakai sumber asli, rasio 1080 × 1350, dan `object-fit: contain`. Tombol `Pilih desain` dibuat lebih ringan dengan outline hijau, label terpusat tanpa panah tambahan, dan latar hijau saat hover mouse. Tautan `Lihat Undangan` memakai underline halus serta ikon tab baru. Target sentuh minimal 44 px, fokus keyboard, dan reduced motion dipertahankan. Font serta palet Rimba tetap digunakan.

Perubahan gaya dimuat melalui `public/assets/catalog-cards.css` dan hanya menargetkan elemen kartu. Alur `Pilih desain` menuju paket dan preview pada tab baru tetap sama. Fixture pengujian delapan desain asli tersedia di `storage/framework/testing/catalog-cards/catalog.html`.

Verifikasi: 50 tes PHP (918 assertion), 18 tes JavaScript, Pint, serta pemindaian layout Impeccable lulus. Verifikasi visual otomatis masih terhambat proses grafis browser Windows pada sesi ini. Tidak ada screenshot perubahan kartu yang diklaim berhasil.

## Penyelarasan tombol hero dan katalog (26 November 2026)

Hero hanya menampilkan tombol `Mulai buat undangan`, sedangkan tautan `Cara memesan` tersedia di navbar. Tombol utama berada di kanan pada desktop mulai 1024 px, sejajar dengan deskripsi di kiri. Ukuran tombol diperjelas menjadi tinggi 64 px (60 px pada mobile), teks 16 px, serta panah tanpa kotak latar yang mengikuti warna teks tombol. Saat hover menggunakan mouse, latar tombol menjadi transparan; teks, panah, dan tepi tetap ivory. Tablet dan mobile mempertahankan susunan vertikal. Tombol hero dan `Pilih desain` katalog berbagi sudut 4 px, panah SVG, warna ivory/hijau Rimba, indikator fokus keyboard, dan respons hover singkat yang menghormati reduced motion. Tombol pilihan katalog memenuhi lebar kartu agar mudah ditekan pada susunan dua kolom mobile. Tujuan tautan, thumbnail admin, font, serta alur pemesanan dipertahankan.

Verifikasi: 31 tes fitur katalog (760 assertion), 21 tes JavaScript navigasi/motion, serta Pint lulus. Beranda lokal merespons HTTP 200. Pemeriksaan visual otomatis desktop/mobile belum selesai karena browser terisolasi mengalami `CDP timeout: Page.enable`; sandbox browser tetap aktif.

Setelah penyederhanaan CTA hero dan perubahan hover transparan, 12 tes panduan pelanggan (112 assertion) serta Pint lulus. Pemeriksaan HTTP terbaru melewati batas waktu 8 detik, sehingga tampilan live perubahan ini belum terverifikasi.

## Pop-up form edit di dashboard pelanggan (26 November 2026)

Pada tampilan mobile hingga lebar 767 px, tombol `Lihat pratinjau` disembunyikan dari header seluruh pop-up form agar judul dan tombol X memiliki ruang yang cukup. Pratinjau desktop tetap tersedia. Jika layar diperkecil ketika pratinjau sudah terbuka, tombol `Kembali mengisi` tetap tersedia agar pengguna dapat kembali ke form.

Pilihan seperti `Data Pasangan`, `Galeri Foto`, atau `Nama Tamu & Bagikan` kini membuka form dalam dialog modal di atas dashboard. Menu tetap tampil di belakang backdrop, tanpa form yang memanjang di bawahnya. Dialog memakai judul section aktif, tombol X, Escape bawaan browser, penguncian fokus native, dan area scroll sendiri. Menutup pop-up mengembalikan fokus ke tombol pemicu dan mempertahankan node form serta pilihan unggahan. Sidebar dan panduan panjang disembunyikan dalam pop-up agar pengguna fokus pada isian section yang dipilih. Preview langsung tetap dapat dibuka melalui tombol pratinjau. Font, warna, penanda wajib, teks asli, batas paket, dan fitur tamu tetap memakai komponen editor yang sama dengan rute editor lama.

Pengambilan data editor dan tujuan setelah mutasi disatukan pada `InvitationEditorWorkspace`. Penyimpanan, penggantian template, publikasi, penghapusan media/RSVP, serta penambahan/penghapusan tamu dari dashboard kembali ke `/dashboard#<section>`. Metadata navigasi `_editor_return` dan `_editor_section` tidak disimpan sebagai isi undangan. Kesalahan validasi membuka kembali bagian terkait, sedangkan pagination RSVP memakai `responses_page` agar tidak mengubah halaman daftar pesanan. Hanya pemilik terverifikasi dengan akses undangan aktif menerima editor inline; policy dan middleware pada semua endpoint tetap berlaku. Rute editor lama tetap tersedia untuk tautan langsung.

Regresi alur dashboard mencakup penyimpanan foto/data, penggantian template, nama tamu, validasi sampai form tampil kembali, isolasi akun, verifikasi email, registry teks master, pagination RSVP, serta pembukaan dan penutupan dialog tanpa mengganti node form. Pemeriksaan visual melalui browser otomatis masih memiliki kendala CDP lokal yang dicatat di bawah.

Verifikasi pop-up: 22 tes PHP terkait dengan 179 assertion serta 46 tes JavaScript lulus; tes editor modal diulang setelah format PHP dan tetap lulus. Pint lulus. Lint desain sumber tidak menemukan FAIL; satu WARN bayangan dipertahankan karena bayangan hanya digunakan pada dialog modal sebagai overlay di atas dashboard, bukan pada kartu yang diam. Tidak ada aturan audit yang dinonaktifkan.

## Dashboard dan editor pelanggan per section (26 November 2026)

Dashboard menyediakan menu edit bagian undangan dalam empat kolom desktop dan dua kolom ponsel, mengikuti acuan Inviee dengan identitas warna serta font Rimba. Editor menampilkan satu section saat dipilih, highlight navigasi aktif, pilihan section ringkas pada ponsel, dan preview terpisah. Perpindahan section mempertahankan teks yang belum disimpan serta pilihan unggahan. Label `Wajib diisi` dipakai untuk judul dan nama panggilan pasangan; tanggal serta lokasi ditandai `Wajib sebelum terbit`, sehingga draf tetap bisa disimpan. Nama form acara diperbarui menjadi `Akad/Pemberkatan`.

Teks dan label master terdaftar dalam `resources/invitations/themes/<kategori>/<tema>/editor-copy.json`. Registry dihasilkan dari JSX, konstanta copy, dan kamus bahasa sumber; field dikelompokkan per section serta bahasa. Bagian `Teks & label` dan `Teks Lainnya` menyediakan teks asli serta tombol pemulihan. Pilihan disimpan pada `details.template_text.<theme_id>`, divalidasi terhadap registry tema aktif, dan dipertahankan saat mengganti template. Nilai kosong mengikuti teks asli. Runtime React mengganti string tampilan, termasuk label komponen motion, tanpa mengganti URL, CSS, atau menyisipkan HTML. Cover pembuka Laravel menerima pilihan teks yang sama. Build runtime tanpa mengganti thumbnail katalog: `node resources/js/build/build-renderers.mjs --runtime-only`.

Menu `Nama Tamu & Bagikan` menyimpan maksimal 500 nama biasa atau spesial pada kolom privat `invitations.guest_list`. Tautan tiap tamu memakai parameter `to`, tersedia pilihan berbagi perangkat, WhatsApp, serta salin tautan setelah undangan diterbitkan. Penanda spesial mengelompokkan tamu dan membedakan pesan berbagi; tidak mengubah izin akses atau jumlah kursi. Tidak ada pesan yang dikirim otomatis. Akses daftar melalui policy pemilik, validasi input, pembatasan request, CSRF, dan transaksi dengan penguncian baris. Daftar tidak ikut serialisasi model atau konfigurasi undangan publik. Perubahan undangan yang belum disimpan harus disimpan dahulu sebelum menambah/menghapus tamu, agar tidak hilang saat halaman dimuat ulang.

Migrasi tambahan: `php artisan migrate --path=database/migrations/2026_11_26_084617_add_guest_list_to_invitations_table.php`, sudah diterapkan pada database lokal. Regresi mencakup navigasi, persistensi, isolasi akun, escaping nama tamu, batas paket, preview, dan pemulihan teks. Hasil akhir: 43 tes PHP dengan 868 assertion serta 35 tes JavaScript lulus, Pint dan lint desain sumber lulus. Build 43 renderer terintegrasi dan dua source demo selesai; 44 folder sumber mempunyai registry teks, termasuk sumber arsip yang belum menjadi renderer aktif.

Arah visual menggunakan Accent ladder, seed `1085166618`, dengan palet dan font Rimba dipertahankan. Dashboard menjawab langkah edit berikutnya melalui thumbnail undangan dan menu bagian; editor menjawab bagian mana yang sedang diisi melalui highlight pilihan dan satu panel aktif. Data contoh hanya ada pada fixture pengujian terisolasi, bukan akun pelanggan nyata. Fixture browser dapat dibuat melalui `RIMBA_VISUAL_FIXTURES=1` saat menjalankan `CustomerEditorUsabilityTest`, lalu `node tests/editor-usability.browser.mjs`. Verifikasi visual otomatis belum selesai: Chrome dan Edge dengan profil terisolasi mengalami `CDP timeout: Page.enable`. Tidak ada penonaktifan sandbox browser atau penggunaan profil browser pribadi untuk melewati kendala ini.

## Perbaikan login dan pendaftaran pelanggan di Windows (25 November 2026)

Permintaan web sempat menghasilkan `Login sementara belum tersedia` karena subprocess Node berhenti dengan kode 134 pada inisialisasi `ncrypto::CSPRNG`. Kondisi ini direproduksi dari HTTP lokal dan melalui pengujian yang membatasi `$_SERVER` pada PATH serta konteks request. Pemilihan environment bawaan Symfony dapat menghilangkan variabel Windows seperti `SystemRoot` dalam kondisi tersebut, sementara pemeriksaan dari CLI tetap berhasil.

`BetterAuthService` kini meneruskan kembali variabel sistem Windows yang diperlukan (`SystemRoot`, `WINDIR`, `ComSpec`, `PATH`, `PATHEXT`, `TEMP`, `TMP`) dari environment proses OS. Filter konteks HTTP/CGI bawaan tetap berlaku; tidak ada fallback yang melewati pemeriksaan kata sandi atau sesi Better Auth. Log kegagalan hanya menyimpan kategori terkontrol dan exit code, tanpa stderr mentah, kata sandi atau token. Diagnostik sementara telah dilepas dari kode.

Regresi mencakup login serta pendaftaran di environment web yang semula gagal, pembuatan akun yang benar-benar tersimpan, email verifikasi, dan login berikutnya. Sebanyak 60 pengujian PHP terkait lulus, termasuk pemeriksaan sesi, batas login, isolasi admin/pelanggan, dan privasi pendaftaran. Pemeriksaan HTTP lokal setelah perbaikan menolak kredensial uji dengan pesan yang sesuai, tanpa error runtime; proses Node keluar normal dengan kode 0. Pendaftaran yang sebelumnya dibatalkan karena runtime gagal dapat dicoba ulang.

## Login admin tanpa autentikator (25 November 2026)

Sesuai permintaan pemilik, login admin memakai email dan kata sandi lalu langsung menuju `/admin`. Halaman OTP, kode pemulihan, rute dan perintah provisioning MFA, serta implementasi OTP PHP/Node telah dilepas. Akun admin lama yang pernah menyiapkan autentikator juga dapat memakai alur ini. Pembatasan percobaan login, verifikasi status email admin, pemeriksaan role, pergantian sesi, penolakan sesi usang, serta batas waktu tidak aktif tetap berlaku. Login pelanggan tetap memakai Better Auth yang terpisah.

Data dan migrasi kolom MFA lama dipertahankan untuk kompatibilitas database; field sensitifnya tetap terenkripsi dan tidak diserialisasi. Sisa tantangan MFA di sesi dibersihkan saat masuk/keluar. Tidak ada penghapusan akun atau perubahan kata sandi. Tes khusus fitur OTP yang sudah dihentikan digantikan dengan regresi login langsung, kompatibilitas akun lama, dan penolakan rute/perintah OTP. Sebanyak 42 tes PHP terkait serta 4 tes Node autentikasi pelanggan lulus; worker privat pelanggan berhasil dibangun ulang.

## Perbaikan audit keamanan (25 November 2026)

Pendaftaran memberikan respons yang sama untuk email baru dan email yang sudah terdaftar, tanpa menerbitkan sesi pelanggan. Akun baru tetap dibuat melalui Better Auth dan menerima email verifikasi; pelanggan masuk memakai kata sandinya untuk melanjutkan. Kegagalan pengiriman email tidak menghapus akun, dan pelanggan dapat mengirim ulang verifikasi setelah masuk. Login admin memiliki batas percobaan per akun lintas IP, selain batas per IP.

Webhook Midtrans menggunakan `MIDTRANS_SIGNATURE_SECRET_KEY`, sedangkan permintaan API tetap memakai `MIDTRANS_SERVER_KEY`. Untuk integrasi lama yang kedua kuncinya masih sama, fallback Server Key tetap tersedia melalui `MIDTRANS_ALLOW_LEGACY_SIGNATURE=true`. Setelah mengisi kunci webhook terpisah, setel opsi tersebut menjadi `false` dan perbarui cache konfigurasi saat deployment. Kunci API tidak diterima sebagai signature ketika kunci webhook terpisah sudah dikonfigurasi. Helper profil Instagram lima template memakai implementasi bersama dengan jalur impor tema tetap tersedia.

Rincian penerapan mengikuti nomor laporan audit. Jalur ECC di bawah relatif terhadap `../ECC`, sedangkan jalur Rimba relatif terhadap folder aplikasi ini.

| Butir | Lokasi sumber utama | Perubahan |
| --- | --- | --- |
| 1 | `app/Http/Controllers/PaymentController.php`, `config/services.php`, `.env.example` | Secret webhook terpisah, fallback legacy terkendali, pemeriksaan provider tetap berlaku. |
| 2 | `app/Http/Controllers/AuthController.php`, `app/Auth/BetterAuthService.php` | Respons pendaftaran seragam, tanpa login otomatis, tiket SDK sementara dicabut dan kegagalan penyimpanan ditangani. |
| 3 | `app/Providers/AppServiceProvider.php` | Pembatasan login admin per akun lintas IP dengan identitas kunci yang di-hash. |
| 4 | `resources/invitations/themes/*/*/src/lib/instagram-profile.ts` | Lima tema mengekspor helper profil dari `_shared/lib/instagram-profile.ts`. |
| 5 | ECC: `scripts/lib/{loopback-guard.js,control-pane/server.js,plan-canvas/server.js}` | Server lokal menolak binding di luar loopback. |
| 6 | ECC: `skills/continuous-learning-v2/scripts/instinct-cli.py` | Validasi DNS, koneksi ke IP tervalidasi dengan TLS hostname asli, redirect ditolak. |
| 7 | ECC: `scripts/dashboard-web.js` | Escaping metadata HTML/atribut dan nama rute pada handler. |
| 8 | ECC: `scripts/lib/plan-canvas/server.js` | Request URL rusak menghasilkan HTTP 400, proses tetap hidup. |
| 9 | ECC: `scripts/lib/grok-source-identity.js` | Ekstraksi memakai direktori kerja untuk kompatibilitas tar Windows. |
| 10 | ECC: `src/llm/providers/{claude,anthropic_compat,minimax}.py` | Riwayat tool memakai format native Anthropic dan mempertahankan blok thinking. |
| 11 | ECC: `skills/taste-application/scripts/tasteforge/export.py` | Judul tidak dapat keluar folder output; pembuatan eksklusif mencegah overwrite maupun penggunaan symlink berkas. |
| 12 | ECC: `integrations/aura/adapter.py` | Respons yang menyebut DID berbeda ditolak sebelum keputusan kepercayaan. |
| 13 | ECC: `src/llm/tools/executor.py` | Tool sinkron pada entrypoint async memakai worker dengan antrean dan penanganan pembatalan; tersedia opsi inline untuk kebutuhan thread affinity. |
| 14 | ECC: `skills/continuous-learning-v2/scripts/instinct-cli.py` | Validasi direktori sistem menyesuaikan komponen path dan OS. |
| 15 | ECC: `skills/skill-comply/scripts/runner.py` | Backslash path Windows dipertahankan dalam parsing perintah. |
| 16 | ECC: `skills/skill-comply/scripts/runner.py` | Penghapusan fixture read-only dibatasi pada pohon yang sudah diotorisasi. |
| 17 | ECC: `skills/skill-comply/scripts/runner.py` | Launcher simulasi `gh.cmd` untuk Windows, tanpa akses GitHub sungguhan. |
| 18 | ECC: `skills/ecc-contribution-review/tests/record_security_evidence.py` | Normalisasi path inventory, penolakan path ambigu, dan pembaruan bukti Bandit dari scan nyata. |
| 19 | ECC: `package.json`, `scripts/ci/lint-markdown.js` | Lint memakai argv lintas platform dan menolak inventaris kosong. |
| 20 | ECC: `src/llm/providers/{openai_compat,atlas,astraflow,minimax}.py` | Parser argumen bersama dengan fallback kompatibilitas dipertahankan. |

Pengujian Rimba menggunakan database terisolasi: 84 pengujian PHP terkait dan 20 pengujian Node terkait lulus melalui beberapa jalur terfokus. Pengujian tambahan mempertahankan pemeriksaan cookie, keunikan akun, kegagalan runtime/penyimpanan sesi, pembatasan IP, secret webhook, dan status pembayaran otoritatif. Pint dan pemeriksaan whitespace lulus. Padding pendaftaran mengurangi perbedaan waktu respons normal; minimum dua detik tidak menjamin waktu konstan ketika worker atau SMTP terlambat.

Pengujian Node ECC terkait: 206 lulus, 10 skip kemampuan Windows, tanpa kegagalan; lint Markdown nyata lulus dan ESLint file terkait menghasilkan 0 error serta 4 warning. Pengujian Python terfokus mencakup impor Instinct (146 lulus), timeline (15 lulus), runner/fixture (152 lulus), provider/parser (76 lulus), worker async (37 lulus), dan AURA (35 lulus). Sembilan kasus unzip yang awalnya tidak menemukan executable sudah diverifikasi terpisah dengan PATH Git yang benar. Scan Bandit 1.9.4 berhasil terhadap dua berkas sumber inventory contribution review, bukan seluruh ECC.

Pemeriksaan Ruff pada kode SDK yang berubah dan mypy terhadap 25 berkas sumber SDK lulus. Tiga kelompok provider/parser, worker, dan AURA mencakup 146 kasus berbeda, termasuk 19 regresi baru; dua kasus Claude dipakai dalam dua kelompok sehingga tidak dijumlahkan dua kali. Perbaikan mempertahankan eksekusi sinkron inline; entrypoint async memakai worker secara default dan menyediakan `sync_execution="inline"` untuk tool yang memerlukan thread event loop. Pembatalan tidak menghentikan thread yang sudah mulai, tetapi antrean dan hasil terlambat ditangani.

Audit dependensi terbaru masih memerlukan akses ke registry npm/Packagist. Satu tes contribution review ECC tetap gagal karena Windows menolak pembuatan symlink; beberapa tes lain memerlukan symlink atau fitur POSIX dan tetap dicatat sebagai skip. Browser Chrome dengan profil pengujian terpisah gagal memulai proses GPU, sehingga pemeriksaan DOM browser nyata belum selesai. Full suite dan coverage ECC tidak dijalankan ulang pada penerapan ini. Tidak ada pembaruan dependensi atau perubahan kredensial pada penerapan ini.

## Better Auth pelanggan

Login, pendaftaran, dan penerbitan sesi pelanggan memakai Better Auth 1.7.27 melalui worker Node privat. Akun bisnis Laravel, pesanan, undangan, guard admin, CSRF, dan alur email tetap terhubung. Build server disertakan dalam `npm run build`; jalankan `php artisan rimba:auth-install` dan `php artisan rimba:auth-check` pada lingkungan baru. Panduan runtime, sesi, Google, dan backup ada di [docs/better-auth.md](docs/better-auth.md). Sesi pelanggan lama memerlukan login ulang.

## Tampilan dashboard admin

Dashboard mengadaptasi visual Watermelon Library Dashboard/shadcn yang tersedia di folder `../Rimba`, dengan identitas hijau Rimba. Sidebar berikon, pencarian pesanan, kartu total, antrean kerja, status undangan, dan pesanan terbaru memakai data serta rute aplikasi yang sudah ada. Acuan dan keputusan UI tercatat di [panduan dashboard admin](docs/admin-dashboard.md).

## Login pelanggan melalui Google

Login Google tersedia pada formulir masuk dan daftar setelah OAuth Client dikonfigurasi. Ikuti [panduan aktivasi dan pengujian](docs/google-login.md) untuk mengisi kredensial server dan callback Google Cloud. Integrasi mengikuti akun pelanggan Laravel yang sudah ada; login admin tetap terpisah.

## Penataan kode build, renderer dan runtime (24 November 2026)

Panduan `../audit kodingan.md` berisi prosedur audit, bukan kode aplikasi. Pemeriksaan struktur menemukan kode browser, alat build dan pengelola server lokal bercampur pada satu tingkat `resources/js`. **20 file** kini dikelompokkan sesuai tanggung jawabnya; `app.js` tetap menjadi entrypoint Vite.

```text
resources/js/
  app.js                         Entry antarmuka Laravel
  build/                         6 alat build renderer, thumbnail, ikon dan frame
  renderer/                      11 adapter dan entrypoint renderer undangan
  runtime/                       3 modul preview asli dan pengelola proses lokal

resources/invitations/
  themes/<kategori>/<id>/         Sumber master undangan yang diedit
  _shared/                       Komponen, logika dan style lintas master
  library-history/               Catatan dan sumber historis

public/assets/renderers/<id>/     Hasil build untuk hosting
```

| No | File/lokasi | Kategori | Tingkat | Temuan | Solusi |
| --- | --- | --- | --- | --- | --- |
| 1 | `resources/js/` sebelum penataan | Kerapian | Sedang | Kode untuk tiga lingkungan berbeda bercampur dengan entry browser. | Pindahkan 6 alat build, 11 adapter renderer dan 3 modul runtime ke subfolder masing-masing. |
| 2 | Launcher, tes dan panduan build | Kerapian | Rendah | Lokasi alat disebut langsung di banyak tempat; pemindahan saja akan memutus referensi. | Perbarui launcher, impor, alias bundler, tes dan dokumentasi; periksa kesetaraan target 20 impor relatif serta 9 URL akar proyek. |
| 3 | Fixture proses HTTP pada `tests/runtime-supervisor.test.mjs` | Bug | Rendah | Bootstrap server turunan bergantung pada event EOF stdin yang tidak diperlukan untuk tujuan pengujian. | Mulai fixture langsung, tambahkan diagnostik kegagalan, dan pertahankan seluruh assertion, timeout, pengujian restart serta pelepasan proses turunannya. |

Validasi struktur memeriksa **20 impor relatif dan 9 URL akar proyek**, dengan target sebelum/sesudah yang sama dan tanpa referensi lama pada file terkait. Pengujian gabungan menghasilkan **101 dari 102 tes JavaScript lulus**. Satu smoke test proses Windows masih bersifat intermiten: fixture kadang belum `ready` pada tenggat 10 detik. Kegagalan yang sama tercatat sebelum pemindahan modul runtime; uji terisolasi juga pernah lulus **13/13**. Penyederhanaan bootstrap tidak dianggap menyelesaikan seluruh masalah timing itu. Tidak ada timeout yang diperpanjang, assertion yang dikurangi atau tes yang dinonaktifkan. Log gabungan ada di `storage/framework/testing/source-structure/node-tests.log`.

Tes integrasi `WorkspaceThemeIntegrationTest` dan `RuntimeConfigTest` lulus **22/22 dengan 252 assertion**, dan `npm run build` berhasil. Parser PowerShell tidak menemukan kesalahan sintaks launcher. Pemeriksaan checksum memastikan **51 salinan pemulihan utuh** dan perubahan pada **20 file yang dipindahkan terbatas pada impor/referensi jalur**; hasilnya disimpan pada `verification.json` di direktori backup. `.env` tidak terlacak Git. Koneksi database default juga berhasil diperiksa dengan `php artisan migrate:status --no-interaction --quiet` pada 24 November; tidak ada perubahan kredensial atau migrasi yang dijalankan dalam penataan ini.

Seluruh pemindahan didahului salinan pemulihan **49 file proyek** dan **2 panduan workspace**, lengkap dengan SHA-256 dan peta lokasi, di `storage/app/private/reorganization-backups/2026-11-24/source-tooling/`. Snapshot menyimpan isi sebelum perubahan, termasuk perubahan pengguna yang belum di-commit. Tidak dilakukan reset Git, penghapusan dependency, pemindahan database atau pemulihan template yang telah dihapus admin.

Registry master, ID template, URL katalog/preview dan lokasi aset tayang tetap sama. Perhitungan akar proyek diperbarui mengikuti kedalaman folder baru. Launcher `Start-Rimba.ps1`, `Start-OriginalTheme.ps1`, tes dan panduan template menggunakan lokasi baru. Contoh perintah saat ini:

```powershell
# Build master tertentu, atau hilangkan ID untuk seluruh registry.
node resources/js/build/build-renderers.mjs warm-narrative
node resources/js/build/build-catalog-thumbnail.mjs warm-narrative
# Antarmuka Laravel tetap memakai entrypoint Vite yang sama.
npm run build
# Status runtime, tanpa memulai atau menghentikan server yang sudah berjalan.
.\Start-Rimba.ps1 -Status
```

Template diedit di `resources/invitations/themes`, adapter integrasinya di `resources/js/renderer`, dan bundlenya dihasilkan ke `public/assets/renderers`. Dependency serta snapshot preview privat tetap berada di `storage/app/private/theme-previews`; folder lama `digitalrimba` tidak menjadi sumber build aktif. Instruksi `../ACUAN_UNDANGAN_DIGITAL_DAN_MOTION.md` dan `../template_undangan_digital_rimba.md` sudah mengikuti jalur alat build baru.

## Review dengan komposisi Watermelon Testimonials 4 (23 November 2026)

Section Review mengadaptasi sumber lokal `../Rimba/components/ui/testimonials-4.tsx` dari [Watermelon Testimonials 4](https://registry.watermelon.sh/r/testimonials-4.json). Judul dan pengantar berada di kiri pada desktop, dengan aliran kartu vertikal di kanan; di mobile pengantar tampil sebelum kartu. Kartu memakai token sudut Rimba **8 px**, avatar inisial, nama pasangan, bintang sesuai rating asli, konteks desain dan kutipan lengkap. Warna tetap hijau–cream, dengan Playfair Display SC dan Mazzard. Tepian aliran memudar mengikuti referensi, tanpa tombol panah, nomor slide atau tombol jeda tambahan.

Polesan kartu memperjelas batas dengan outline hijau berkontras **3,13:1** terhadap latar cream dan bayangan ber-offset yang ringan. Avatar hijau gelap menjadi penanda identitas; nama memakai Mazzard 18 px/600, diikuti rating emas yang lebih gelap dan konteks desain. Garis pemisah serta jarak 20 px membedakan identitas dari isi ulasan. Jeda antarkartu menjadi 20 px. Fade tepi dipersempit menjadi 16 px dan padding/tinggi viewport disesuaikan agar kartu pertama terbaca penuh pada desktop maupun mobile. Data ulasan, susunan section dan mekanisme autoplay tetap mengikuti implementasi yang sama.

Polesan diverifikasi ulang melalui **2 tes PHP / 17 assertion** untuk data/kondisi ulasan serta **8 skenario browser** yang sama. Pemeriksaan kartu kini memastikan kontras batas minimal 3:1 dan hierarki nama yang lebih kuat dari teks ulasan, selain fungsi scroll, pause, loop, aksesibilitas dan responsive. Screenshot desktop dan mobile dibandingkan dengan hasil sebelumnya; tidak ada dependency, migrasi atau perubahan data pelanggan pada polesan ini.

Data tetap berasal dari ulasan pelanggan yang memenuhi syarat dan sudah disetujui admin. Nama, rating dan isi tidak diganti dengan testimoni contoh dari registry; tidak ada foto avatar atau ulasan fiktif yang ditambahkan ke database. Rating kosong tetap tidak diberi bintang buatan. Kondisi kosong menampilkan pesan serta tautan ke dashboard; satu ulasan tampil statis tanpa digandakan.

Komponen Blade berada di `resources/views/components/review-stream.blade.php`, dengan CSS dan JavaScript khusus `public/assets/review-stream.*` yang memakai versi berdasarkan isi file. Carousel lama pada JavaScript bersama sudah diganti. Dua atau lebih ulasan bergulir native ke kartu berikutnya setelah **3,5 detik**, dengan loop yang diselaraskan berdasarkan tinggi kartu aktual. Salinan visual ditandai `aria-hidden` dan `inert`, sehingga ulasan asli hanya dibaca sekali oleh pembaca layar. Perubahan ukuran/font mengukur ulang tinggi dan posisi.

Gerak otomatis berhenti saat pointer berada di atas ulasan, layar disentuh, region mendapat fokus, tab tersembunyi atau komponen keluar viewport. Gerakan yang sedang berlangsung juga dihentikan ketika pelanggan mulai membaca atau menyentuhnya. Scroll sentuh dan keyboard tetap native, tanpa `preventDefault` atau handler drag. Reduced Motion dan mode tanpa JavaScript menampilkan seluruh ulasan sebagai daftar yang bisa dibaca penuh, tanpa loop atau pemotongan teks.

Validasi: **49 tes PHP / 286 assertion**, **5 tes motion JavaScript**, Pint pada file tes terkait, pemeriksaan sintaks dan build Vite lulus. **8 skenario browser** mencakup 1440, 768, 390 dan 320 px, Reduced Motion, tanpa JavaScript, satu ulasan dan keadaan kosong. Pengujian memeriksa autoplay, sambungan loop, pause hover/fokus/di luar layar, scroll sentuh native, urutan nama–bintang–ulasan, font, kontras, salinan tersembunyi serta tidak adanya overflow. Bukti dan fixture pengujian tersimpan di `storage/framework/testing/review-stream/`; fixture tidak menulis ulasan ke database aplikasi. Pengujian memakai browser desktop dengan emulasi viewport dan sentuhan, bukan HP fisik. Tidak ada dependency atau migrasi baru.

```powershell
php artisan test --compact tests/Feature/MarketingRefinementTest.php tests/Feature/CustomerReviewTest.php
$env:RIMBA_VISUAL_FIXTURES='1'
php artisan test --compact tests/Feature/MarketingRefinementTest.php --filter=review_stream
Remove-Item Env:RIMBA_VISUAL_FIXTURES
# Jalankan server lokal port 8013, atau atur RIMBA_MARKETING_ORIGIN.
node tests/review-stream.browser.mjs
```

## Benefit dengan komposisi Watermelon Stats 2 (23 November 2026)

Section Benefit beranda mengadaptasi [Watermelon Stats 2](https://registry.watermelon.sh/r/stats-2.json), dengan sumber komponen yang sudah tersedia di `../Rimba/components/ui/stats-2.tsx`. Implementasi tetap memakai Blade dan CSS: tiga kartu cream dengan sudut 2 px, label berikon, penekanan besar, garis pendek dan aksen vertikal. Susunan tiga kolom dipakai mulai 768 px; di mobile kartu ditumpuk agar semua manfaat langsung terbaca tanpa klik atau swipe tambahan. Playfair Display SC, Mazzard, judul di tengah dan latar hijau Rimba dipertahankan.

Penekanan **Mandiri**, **1 tautan**, dan **RSVP** menyatakan kemampuan produk, menggantikan angka engineering contoh dari registry. Judul section, deskripsi dan seluruh judul/penjelasan tiga manfaat tetap menggunakan konten beranda yang disimpan admin. Teks di-escape oleh Blade; label struktural memiliki terjemahan Inggris. Tidak ada angka pelanggan, uptime atau klaim peningkatan yang dibuat-buat.

Komponen berada di `resources/views/components/benefit-stats.blade.php`, dengan stylesheet khusus `public/assets/benefit-stats.css` yang memakai versi berdasarkan isi file. Entrance mengikuti urutan motion beranda yang sudah ada. Pada pointer dengan hover, aksen samping memanjang memakai `transform`, ikon bergerak ringan dan tint kartu berubah lembut; tidak ada loop dekoratif atau animasi ukuran layout. Reduced Motion meniadakan gerak hover, dan seluruh isi tetap terlihat tanpa JavaScript. Thumbnail, hero, FAQ dan template undangan tidak diubah oleh pembaruan Benefit ini.

Validasi: **6 tes PHP / 40 assertion**, **5 tes motion JavaScript**, Pint pada file tes terkait, serta **7 skenario browser** lulus. Browser mencakup lebar 1440, 768, 390 dan 320 px, Inggris, Reduced Motion dan tanpa JavaScript, termasuk hover, konten penuh, font lokal dan tidak adanya overflow. Kontras teks penjelasan terukur **6,97:1**, dengan label terendah **4,66:1**. Screenshot desktop, tablet dan mobile diperiksa; pengujian memakai browser desktop dengan emulasi viewport, bukan HP fisik. Detector Impeccable pada komponen/CSS baru menghasilkan **0 temuan deterministik**, tanpa ignore baru. Tidak ada dependency atau migrasi; server pengujian terpisah dihentikan setelah verifikasi.

```powershell
php artisan test --compact tests/Feature/MarketingRefinementTest.php
node --test tests/home-section-motion.test.mjs
node tests/benefit-stats.browser.mjs
```

Tes browser memakai server lokal port 8013 secara default; atur `RIMBA_MARKETING_ORIGIN` bila memakai alamat lokal lain. Bukti visual dan hasil pemeriksaan disimpan di `storage/framework/testing/benefit-stats/`.

## Penyempurnaan beranda, katalog dan motion (23 November 2026)

Penyempurnaan mengikuti hasil review Impeccable dan audit `improve-animations`, dengan mempertahankan identitas Rimba: Playfair Display SC, Mazzard, hijau–ivory, fotografi hero, judul section di tengah dan nomor section. Hero mengikuti arah cinematic dari [Watermelon hero-35](https://ui.watermelon.sh/block/hero-35): satu gambar dominan, judul di area atas, serta penjelasan dan tombol **Jelajahi Katalog** yang diberi ruang terpisah di bagian bawah. Desktop meletakkan penjelasan dan tombol pada dua sisi; mobile menyusunnya secara vertikal di bawah foto. Judul dan gambar tetap dikelola melalui admin. Halaman preview Watermelon tidak dapat dimuat langsung dari lingkungan pengujian; adaptasi mengacu pada [deskripsi katalog resminya](https://registry.watermelon.sh/blocks/hero), bukan penyalinan kode React atau klaim kecocokan pixel. Tidak ada dependency shadcn/React baru untuk halaman Blade.

Section ulasan memiliki nomor **03**, ukuran kartu lebih sesuai isi dan konteks nama desain. Nama, rating, kutipan asli, persetujuan publikasi dan moderasi ulasan tetap mengikuti data pelanggan. Kurasi kutipan yang lebih spesifik masih membutuhkan konten autentik; snapshot critique tidak ditutup hanya karena perubahan visual selesai.

Fitur bersama dan **Guide Book** tetap berada di atas kartu paket, dengan jarak yang lebih ringkas. Semua keunggulan tetap terlihat tanpa accordion. Tombol pilihan paket desktop sejajar; mobile mempertahankan geser horizontal native serta menambahkan pilihan nama paket dan penanda posisi. Ketentuan satu akun/satu undangan dan tanpa upgrade tetap dijelaskan sebelum kartu, tanpa pengulangan yang sama di akhir FAQ. Katalog mempertahankan empat kolom desktop, dua kolom mobile, rasio thumbnail **1080 × 1350** dan preview pada tab terpisah. Tautan preview dibuat lebih tenang; filter Populer ditawarkan jika ada desain aktif yang sesuai, sedangkan URL filter lama tetap dapat dibuka dan dipulihkan.

Thumbnail katalog mengikuti pilihan admin. **40 thumbnail unggahan dikembalikan** setelah pengguna meminta agar pilihan gambarnya dipertahankan; semua file tetap pada path dan hash SHA-256 yang sama, tanpa crop atau kompresi ulang. Dua desain yang sebelumnya belum mempunyai unggahan tetap memakai fallback master. Admin masih dapat memilih **Cover asli template** atau **Gambar unggahan admin** melalui Edit Desain tanpa menghapus unggahan. Perintah cache, termasuk `--master-covers`, kini melewati pemilihan sumber master jika desain memiliki `thumbnail_path`, agar tidak mengganti pilihan thumbnail unggahan. Tes regresi untuk perlindungan tersebut gagal sebelum guard ditambahkan dan lulus setelahnya. Upload baru mengaktifkan sumber unggahan.

Pilihan disimpan pada metadata `template_package.catalog_image_source`, tanpa migrasi; template impor dan desain yang disembunyikan/dihapus tidak dipulihkan otomatis. Salinan statis hanya merupakan cache, terpisah dari file unggahan asli. Bleu Vow juga mempunyai thumbnail dari capture cover template yang sudah ada, dengan komposisi penuh agar teks tidak terpotong.

```powershell
# Memakai cover master hanya pada desain aktif tanpa thumbnail unggahan.
php artisan rimba:thumbnails-cache --master-covers
# Tanpa flag, hanya menyiapkan cache sesuai sumber yang sudah dipilih admin.
php artisan rimba:thumbnails-cache
```

Motion beranda dibedakan menurut isi: judul muncul melalui mask ringan, langkah proses bergerak dari samping, isi bergerak pendek dan ulasan menetap melalui skala yang halus. Urutan benefit, langkah proses dan kartu paket dihitung per kelompok, dengan jeda **55 ms** antaranggota dan **80 ms** antarkelompok, dibatasi **360 ms**. Hal ini mencegah seluruh elemen setelah batas stagger muncul bersamaan. Judul memakai **1100 ms**, isi section **980 ms**, proses **1160 ms**, ulasan **1200 ms**, serta kurva `cubic-bezier(.16,1,.3,1)`. Kontrol/FAQ tetap singkat **240 ms** tanpa perpindahan posisi. Foto hero menetap perlahan sekali selama delapan detik.

Animasi berjalan sekali saat elemen masuk viewport dan tidak menyembunyikan isi sebelum JavaScript siap. Klik/sentuhan tidak membatalkan animasi section lain. Fokus, navigasi keyboard, pemulihan halaman dan Reduced Motion tetap dapat melewati gerakan; carousel paket mempertahankan scroll native, tanpa mengunci scroll halaman atau menambahkan library animasi. CSS khusus halaman memakai versi berdasarkan isi file untuk menghindari cache usang. Perubahan ini terbatas pada beranda/katalog, tanpa mengubah motion atau aset master undangan.

Pembaruan interaksi memakai skill **animate-ui**, jalur C untuk markup Blade, pada tingkat **subtle** sesuai konsep Rimba. Kurva tween resmi dipakai sebagai fallback CSS/Web Animations API karena aplikasi publik bukan React/Vue; tidak ada migrasi framework atau dependency baru. Token tersentral di `marketing-refinement.css`: menu **220 ms**, fade/color **200 ms**, disclosure **350 ms**, swap/press **150 ms**, dengan `ease.soft` (`.215,.61,.355,1`) dan `ease.out` (`.23,1,.32,1`). Tombol merespons tekan pada skala **0,97**, kartu tautan **0,985**, tanpa pembesaran saat hover. Thumbnail asli tidak diproses atau diganti.

Menu mobile tumbuh dari posisi hamburger dan tetap terpasang selama animasi keluar, dengan tautan keluar dibuat `inert`. Latar menu muncul sebelum label agar teks hero tidak bertumpuk dengan navigasi; saat menutup, label hilang sebelum latarnya. Klik cepat menargetkan ulang pose yang sedang terlihat. Fokus yang masuk ke tautan segera menyelesaikan entrance agar label/ring tidak menunggu animasi. Resize, pemulihan history dan perubahan preferensi gerak membersihkan state menu. FAQ melanjutkan dari tinggi yang sedang terlihat saat arah animasi dibalik, dengan identitas animasi mencegah completion lama menutup panel yang baru dibuka. Ikon plus/minus bergerak mengikuti `aria-expanded`; ring fokus berada di dalam tombol dan ruang bawah jawaban ditempatkan pada isi agar collapse mencapai tinggi nol.

Indikator paket memakai satu garis yang meluncur ke label aktif, mengikuti pilihan tombol, keyboard dan swipe native; posisi diperbarui setelah resize/font selesai. Di Reduced Motion, menu dan FAQ tetap memberi feedback fade, tetapi ukuran, perpindahan dan skala tekan tidak dianimasikan. Hover hanya bergerak pada pointer yang mendukung hover. Tanpa stylesheet enhancement, handler tetap menyelesaikan state kontrol secara langsung. Perubahan tidak menyentuh data transaksi, konfigurasi thumbnail atau renderer master undangan.

Tekanan mouse, sentuhan dan keyboard memakai state visual terlokalisasi pada kontrol, karena `:active` tidak selalu aktif pada input sentuh browser. State dibersihkan pada release, cancel, kehilangan capture/fokus, perpindahan jari lebih dari 10 px, pergantian tab dan pagehide. Listener tidak memanggil `preventDefault`, tidak mengambil pointer capture dan tidak membatalkan entrance section; scroll/swipe native tetap berjalan. Reduced Motion tetap menunjukkan perubahan opacity tanpa skala.

Validasi interaksi Animate UI: pemeriksaan sintaks JavaScript sebelum/sesudah, **24 tes JavaScript**, build Vite dan **7 skenario browser** lulus. Pemeriksaan mencakup skala tekan/release dengan mouse dan sentuhan sintetis, swipe sentuh delapan langkah pada paket, indikator yang mengikuti label, keluar/reopen menu berulang, fokus pada label yang sedang masuk, pembalikan FAQ dari tinggi parsial, Enter, serta Reduced Motion yang hanya memakai fade. Start time latar dan label menu disamakan pada timeline dokumen agar interupsi cepat tidak meninggalkan animasi menunggu frame pertama. Screenshot pertengahan menu dan FAQ terbuka diperiksa pada desktop/mobile. Detector Impeccable pada dua file UI terkait menghasilkan **0 temuan deterministik**, tanpa ignore baru. Bukti berada di `storage/framework/testing/marketing-refinement/ui-motion-*.log`, `ui-motion-audit.json`, `menu-mid-*.jpg` dan `faq-*.jpg`. Ini pengujian browser desktop dengan viewport/sentuhan sintetis, bukan HP fisik; tidak ada PHP/aturan pembelian atau data pelanggan yang diubah pada pembaruan interaksi ini.

Kunjungan baru dimulai dalam bahasa Indonesia. Pemilihan Inggris yang eksplisit atau tersimpan tetap dihormati. Terjemahan konten bawaan/admin yang dikenal diperbaiki dengan normalisasi newline CRLF, termasuk hero dan footer; teks admin baru yang belum memiliki entri terjemahan tetap perlu dilengkapi di `lang/en.json`.

Validasi pembaruan hero/thumbnail: **82 tes PHP / 1173 assertion**, **20 tes JavaScript**, Pint pada file terkait dan build Vite lulus. **Tujuh skenario browser akhir lulus**, meliputi lebar **1440, 768, 390 dan 320 px**, Reduced Motion, tanpa JavaScript dan bahasa Inggris, serta font lokal, jarak judul/CTA, urutan langkah proses, tombol paket sejajar, swipe/keyboard/menu, preview terpisah, thumbnail unggahan dan tanpa overflow. Lapisan kontras hero tidak ikut tergeser oleh animasi garis pemisah. Pada viewport 390 × 844, blok fitur bersama turun dari sekitar 404 px saat audit menjadi 282 px; harga paket pertama terlihat saat section dibuka. Semua fitur tetap terbuka pada layar 320 px, dengan scroll vertikal biasa.

Bukti dan screenshot berada di `storage/framework/testing/marketing-refinement/`; pengujian memakai browser desktop dengan emulasi viewport/gesture, bukan HP fisik. Pemeriksaan akhir memakai server pengujian terpisah port 8013 setelah beberapa pemuatan aset melalui port 8000 tertahan secara intermiten. Server utama tetap dipertahankan; server pengujian dihentikan setelah verifikasi. Tidak ada dependency atau migrasi baru.

```powershell
php artisan test --compact tests/Feature/MarketingRefinementTest.php tests/Feature/HomepageHeroImageTest.php tests/Feature/ThemeThumbnailTest.php tests/Feature/CatalogThumbnailDeliveryTest.php tests/Feature/CatalogTest.php
node --test tests/home-section-motion.test.mjs tests/catalog-motion.test.mjs tests/customer-editor.test.mjs tests/admin-interface.test.mjs
$env:RIMBA_MARKETING_ORIGIN='http://192.168.18.90:8000'
node tests/marketing-refinement.browser.mjs
Remove-Item Env:RIMBA_MARKETING_ORIGIN
```

## Foto Kenangan Kami Pavilion Romance melalui Wi-Fi (23 November 2026)

Galeri undangan terbit Pavilion Romance sebelumnya memfilter seluruh foto ketika situs dibuka melalui alamat HTTP jaringan lokal seperti `192.168.x.x:8000`. File dan konfigurasi galeri masih tersimpan, tetapi pemeriksaan media di `invitation-presentation.mjs` hanya mengenali hostname loopback, sehingga alamat IP Wi-Fi dari server yang sama ikut ditolak. Tes regresi sebelum perbaikan menghasilkan **0 dari 3 foto**.

Pemeriksaan browser kini menerima URL HTTP dengan **origin yang sama persis** dengan halaman renderer, termasuk skema, host dan port. HTTP dari origin lain, URL berisi kredensial, skema aktif dan URL protocol-relative tetap ditolak. Pemeriksaan server tanpa browser mempertahankan pembatasan loopback sebelumnya. Tidak ada perubahan otorisasi route foto, penyimpanan privat, pembatasan paket, isi pelanggan, desain atau motion. Bundle **Pavilion Romance integrated dan source demo** sudah dibangun ulang; undangan yang sudah terbit mengikuti pembaruan saat dimuat ulang tanpa penerbitan ulang.

Verifikasi terkait: **69 tes JavaScript** dan **29 tes PHP / 348 assertion** lulus, termasuk galeri floral, photo privacy dan integrasi publish pelanggan. Tes regresi memeriksa alamat IPv4 Wi-Fi, hostname lokal dan IPv6 dengan penolakan origin/port lain. Pemeriksaan baca-saja pada undangan terbit melalui alamat Wi-Fi pelanggan, dengan viewport **390 dan 1440 px**, mengonfirmasi ketiga foto selesai dimuat, galeri tidak kosong, pembesaran foto menampilkan sumber yang benar dan tidak ada overflow. Screenshot telah diperiksa. Beberapa permintaan font/dekorasi CDN diblokir oleh lingkungan browser pengujian; hal tersebut terpisah dari foto pelanggan yang berhasil dimuat. Bukti pemeriksaan browser dan screenshot lokal berada di `storage/framework/testing/pavilion-gallery/`. Tidak ada dependency, migrasi atau perubahan data pelanggan untuk perbaikan ini.

## Pemilihan template di editor pelanggan (21 November 2026)

Bagian **Tampilan → Template Undangan** kini memakai kartu pilihan bergambar, menggantikan dropdown dan daftar tautan preview yang sebelumnya terpisah. Template yang sedang digunakan ditandai **Digunakan**, sedangkan pilihan baru baru berlaku setelah tombol **Terapkan** ditekan. **Lihat undangan** membuka contoh di tab baru tanpa memilih atau mengganti desain. Thumbnail tetap mengikuti sumber katalog/admin dengan rasio 1080 × 1350, tanpa crop, gambar pengganti, atau kompresi ulang. Desain editor, warna hijau/ivory, Mazzard dan Playfair Display SC dipertahankan sesuai arah `framed-sheet` yang sudah tersimpan di `.taste-skill/editor/direction.json` (seed 169553130), tanpa redraw.

Pilihan memakai empat kolom pada desktop, tiga pada tablet dan dua pada HP, dengan 12 desain awal dan tombol **Tampilkan lebih banyak**. Pencarian nama, filter kategori, jumlah hasil, pembatalan pilihan dan pesan hasil kosong membantu pelanggan menemukan desain. Saat memilih template, area kerja memakai lebar penuh; preview kecil dari desain lama disembunyikan agar tidak membingungkan. Kontrol native radio tetap dapat dipakai tanpa JavaScript. Thumbnail gagal mempunyai pesan pengganti, dan template nonaktif tidak dapat dipilih ulang meskipun masih digunakan oleh undangan pelanggan.

Jika ada isian belum tersimpan, penerapan diblokir dengan pesan dan tombol **Simpan isian dahulu**. Form utama tetap berada di DOM saat berpindah bagian. Pilihan desain sementara disimpan dalam `sessionStorage` per halaman editor agar kembali setelah menyimpan isian; penyimpanan ini tidak mengubah database. Penerapan hanya mengubah `theme_id`, dengan otorisasi dan validasi desain aktif tetap di server. Isi, media tersimpan, tautan undangan, riwayat penerbitan dan snapshot paket dipertahankan. Input pilihan tidak valid ditangani dengan pesan yang dapat dipulihkan. Tidak ada data akun/pesanan asli, dependency atau migrasi yang diubah.

Verifikasi terkait: **48 tes PHP / 408 assertion**, **8 tes JavaScript**, empat alur browser pada lebar **1440, 768, 390 dan 320 px**, serta Pint lulus. Browser memeriksa filter, pencarian kosong/reset, pembatalan pilihan, preview terpisah, Enter pada pencarian, perlindungan isian, pilihan yang kembali setelah penyimpanan, dan pengiriman pilihan yang eksplisit. Tidak ada overflow atau error JavaScript pada alur tersebut. Pemeriksaan thumbnail, kepemilikan, paket dan penerbitan dilakukan melalui tes Laravel. Browser memakai halaman editor hasil render Laravel dengan data tes terisolasi dan server fixture yang menangkap POST, tanpa menulis data pelanggan asli; ini bukan pengujian HP fisik atau seluruh suite proyek.

CSS/JS pemilih memakai versi berdasarkan isi file. Bundle Vite produksi telah dibangun ulang untuk perubahan pengaman submit dan pemulihan tombol. Dua masalah yang ditemukan saat pengujian telah diperbaiki: pemulihan halaman yang mengaktifkan tombol tanpa pilihan baru, serta bilah penerapan yang menutupi kontrol pada HP sempit. Inspector taste-skill dalam mode aplikasi menghasilkan **0 temuan** pada lebar 1440, 768 dan 390 px; screenshot desktop/tablet/mobile telah diperiksa, tanpa ignore baru. Artefak dan screenshot berada di `storage/framework/testing/template-picker/`. Untuk mengulang fixture dan pemeriksaan browser di PowerShell:

```powershell
$env:RIMBA_PICKER_FIXTURES='1'
php artisan test --compact tests/Feature/CustomerTemplatePickerTest.php
Remove-Item Env:RIMBA_PICKER_FIXTURES
node tests/customer-template-picker.browser.mjs
```

## Penilaian pelanggan di dashboard (21 November 2026)

Dashboard kini menampilkan **Beri Penilaian** langsung di bagian atas setelah pelanggan mempunyai pesanan lunas non-demo dan undangan yang pernah diterbitkan. Tombol mengarah ke formulir ulasan dengan nilai 1–5 bintang, teks pengalaman dan persetujuan publikasi. Pelanggan yang sudah mengirim ulasan melihat **Lihat Penilaian**, termasuk status pemeriksaan serta pilihan mengubah ulasannya. Tautan lama di dalam accordion detail paket dihapus agar akses utama tidak tersembunyi.

Sebelumnya dashboard hanya memeriksa undangan pertama akun. Jika undangan tersebut berupa simulasi, draf, pesanan dikembalikan, atau mempunyai pemilik pesanan yang berbeda, undangan lunas lain ikut terlewat. Pemilihan sekarang mempertahankan undangan dari ulasan yang sudah ada jika masih memenuhi syarat, lalu mencari undangan pelanggan yang memenuhi syarat menurut riwayat publikasi dan pesanan. Pemeriksaan policy tetap dijalankan. Tombol dan formulir tetap tersedia ketika undangan berada pada halaman pagination lain, selesai acara, sudah dikembalikan ke draf, atau masa aktifnya berakhir. Pelanggan tidak harus menunggu tanggal pernikahan untuk memberi ulasan setelah penerbitan.

Akun dengan undangan simulasi saja melihat **Info Penilaian** dan penjelasan syaratnya, tanpa formulir kirim ulasan publik. Pembayaran, kepemilikan kedua record, verifikasi akun, pembatasan satu ulasan per akun, persetujuan pelanggan, moderasi admin, revisi dan notifikasi admin tetap mengikuti sistem yang ada. Data akun, transaksi dan ulasan asli tidak diubah untuk pengujian. Tombol serta penjelasan baru memiliki terjemahan Inggris.

Verifikasi terkait: **56 tes PHP / 391 assertion**, **12 skenario browser**, dan Pint lulus. Browser memeriksa pelanggan yang memenuhi syarat, ulasan lama, simulasi saja, serta undangan kedaluwarsa pada lebar 320, 390 dan 1440 px. Tombol terlihat pada layar awal, tinggi kontrol 47 px, navigasi Enter mencapai bagian penilaian, form/rating sesuai hak pelanggan, dan tidak ada overflow atau error JavaScript pada skenario tersebut. Screenshot desktop/mobile diperiksa. Pemeriksaan baca-saja pada akun lokal dengan undangan demo lebih dahulu juga mengonfirmasi dashboard kini memilih undangan lunas non-demo yang benar. Tidak ada dependency atau migrasi baru.

Artefak berada di `storage/framework/testing/customer-review/`. Untuk mengulang pengujian browser di PowerShell:

```powershell
$env:RIMBA_REVIEW_FIXTURES='1'
php artisan test --compact tests/Feature/CustomerReviewTest.php
Remove-Item Env:RIMBA_REVIEW_FIXTURES
node tests/customer-review.browser.mjs
```

## Pemuatan foto dan aset undangan terbit (21 November 2026)

Semua **43 master yang sudah dibuild** memakai `public/assets/invitation-media.js` melalui dokumen renderer bersama, termasuk varian master hasil impor ZIP. Sebelumnya foto pelanggan masih `lazy` ketika cover siap dan belum mulai diunduh. Scheduler kini menyiapkan maksimal tiga foto penting dari konfigurasi yang sudah divalidasi: foto cover jika tersedia, potret mempelai, foto section awal sesuai urutannya, atau foto galeri pertama sebagai cadangan. Potret dan foto section awal diprioritaskan sebelum cadangan galeri yang bisa lebih besar. Pemuatan serta decoding berlangsung saat tamu masih melihat cover, tanpa menunggu seluruh album atau mengunci tombol pembuka.

Gambar lazy pada section berikutnya disiapkan sekitar satu viewport sebelum masuk ke reader. Root pengamatan mengikuti scroller vertikal; strip galeri horizontal yang masih jauh tidak dianggap sebagai reader terlihat. Sumber, ukuran, crop, kualitas, warna dan seluruh motion tetap milik template. Tidak ada kompresi ulang, pengurangan ornamen, atau pemendekan animasi. Perubahan `src`/`srcset` diamati secara berkelompok, bukan dengan polling per frame. Prefetch foto dibatasi tiga pekerjaan aktif dan antrean terbatas; gambar yang dilepas dari DOM tidak ditahan observer. Referensi gambar prefetch dilepas setelah decoding, dan pengamat/timer dibersihkan saat halaman ditutup. Browser tanpa IntersectionObserver mempertahankan lazy loading aslinya.

Foto tetap dilayani melalui route berotorisasi dan salinan bebas metadata sensitif. Respons foto kini **private, no-cache, must-revalidate** dengan ETag berdasarkan isi file. Browser boleh menyimpan salinan tetapi harus meminta pemeriksaan server sebelum memakainya kembali. Server mengecek status publikasi, kedaluwarsa atau kepemilikan sebelum mengembalikan 304. Penggantian foto pada indeks yang sama menghasilkan ETag baru; hanya `If-Modified-Since` tidak dapat mengembalikan foto lama. Foto draf pengguna lain tetap 404, termasuk ketika membawa ETag lama. Respons gagal, halaman akun, editor, serta audio/video mempertahankan `no-store`. Pengecualian cache foto berupa atribut request internal yang tidak dapat diaktifkan melalui query pelanggan. Tidak ada media pelanggan yang disalin ke folder publik.

Verifikasi: **68 tes PHP terkait**, **98 tes JavaScript**, **10 skenario Chrome** dan Pint lulus. Kontrak pemasangan scheduler diperiksa pada semua 43 master; browser memakai HTML/config undangan pelanggan dari Laravel pada Warm Narrative, Noir Vow, Prada Melati, Jardin Reverie dan Sienna Tapestry. Dalam tiga pengulangan A/B Warm Narrative dengan cache dimatikan dan respons foto ditunda 120 ms, sebelum perbaikan **0 foto** selesai diunduh saat cover tampil; sesudah perbaikan **3 foto** sudah siap pada ketiga pengulangan. Galeri lengkap tetap ditunda. Screenshot section foto diperiksa, tanpa error JavaScript atau overflow pada skenario mobile yang diuji. Ini pengujian lokal dengan emulasi, bukan pengukuran hosting/HP fisik atau jaminan waktu unduh pada setiap koneksi.

Pemeriksaan tambahan pada route foto undangan terbit lokal menghasilkan **200 / 119.549 byte** untuk unduhan pertama dan **304 / 0 byte** dengan ETag yang sama. Pixel, profil warna serta orientasi tetap dilindungi oleh tes `PhotoPrivacyTest`. Percobaan awal memakai root strip horizontal dibatalkan karena menarik foto galeri yang masih jauh; implementasi akhir memakai reader vertikal. Bukti A/B, percobaan awal, dan screenshot berada di `storage/framework/testing/invitation-media/`.

Tidak ada dependency, migrasi, perubahan data pelanggan, atau rebuild 43 bundle. Dokumen renderer memuat runtime bersama dengan versi dari isi file, sehingga undangan terbit mengikuti pembaruan ketika dibuka kembali. Untuk mengulang pengujian browser di PowerShell:

```powershell
$env:RIMBA_MEDIA_FIXTURES='1'
php artisan test --compact tests/Feature/InvitationMediaTest.php
Remove-Item Env:RIMBA_MEDIA_FIXTURES
node tests/invitation-media.browser.mjs
```

Implementasi prioritas gambar dan validasi cache mengikuti [dokumentasi fetchPriority](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/fetchPriority) dan [Cache-Control](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).

## Cover dan warna Warm Narrative milik pelanggan (21 November 2026)

Konfigurasi Warm Narrative milik pelanggan sebelumnya belum membawa `entitlements.customStyle`, sehingga nilai warna tersimpan sudah dikirim tetapi ditolak oleh pengaman pewarnaan di frontend. `InvitationThemeConfig` kini menyertakan hak dari snapshot pesanan untuk master yang belum mempunyai metadata tersebut. Warna latar, bidang, teks, aksen, bunga dan bingkai mengikuti pilihan tersimpan pada preview serta undangan terbit. Pilihan lama langsung terbaca ketika halaman dibuka kembali, tanpa menyimpan ulang data pelanggan. Batas paket, validasi HEX, perlindungan foto/video/logo/QR, serta pemulihan warna asli ketika Off tetap berlaku.

**Buka versi tersimpan** untuk Warm Narrative kini menampilkan cover sebelum isi undangan. Preview kecil dalam editor dan POST preview perubahan langsung menampilkan isi agar pelanggan dapat mengedit tanpa membuka cover berulang. Keduanya tetap privat dan tidak dapat mengirim RSVP. Undangan publik memakai cover sesuai pengaturan section yang tersimpan; pilihan cover Off tetap dihormati. Perbedaan ini diperiksa pada kategori Floral maupun Adat.

Pesan konfigurasi renderer membawa penanda `hasOpening` dari halaman induk yang sudah divalidasi origin, sumber, dan channel-nya. Reader menunggu tombol pembuka jika cover tersedia, termasuk dalam preview privat lengkap. Reader tanpa cover langsung dilepas agar motion tidak terkunci. Perubahan konfigurasi sesudah cover dibuka tidak menutup atau memutar ulang pembuka. Bundle produksi Warm Narrative telah dibangun ulang; tidak ada migrasi, dependency baru, atau penerbitan akun pelanggan untuk pengujian.

Verifikasi: **36 tes PHP / 912 assertion**, **86 tes JavaScript**, **5 skenario browser pelanggan**, build Warm Narrative dan Pint lulus. Skenario browser memakai HTML serta konfigurasi dari alur update, preview dan publish Laravel dengan data tes terisolasi, bukan mengganti konfigurasi preview katalog. Pemeriksaan mencakup cover sebelum/sesudah dibuka, enam warna tersimpan, Off, preview privat, dan perubahan langsung tanpa reload reader. Screenshot cover dan isi diperiksa pada emulasi mobile. Tes regresi juga terbukti gagal ketika kebijakan cover Warm sengaja dinonaktifkan sementara, lalu kembali lulus setelah kode dipulihkan. Pengujian HP fisik belum dilakukan.

`tests/Feature/InvitationOpeningTest.php` masih mempunyai **5 kegagalan ekspektasi desain** di luar perbaikan ini: dua pemeriksaan pintu ornate Soft Bloom, satu pemeriksaan cover Floral Warm lama, jumlah master Adat yang mengharapkan 6 sementara registri berisi 11, dan helper `match` yang belum mengenali master baru. Ekspektasi tersebut tidak dihapus, dilewati, atau dibungkam; hasil di atas bukan klaim seluruh suite proyek lulus.

Artefak ada di `storage/framework/testing/invitation-colors/`, termasuk `customer-browser-results.json`. Untuk mengulang pengujian browser pelanggan di PowerShell:

```powershell
$env:RIMBA_COLOR_FIXTURES='1'
php artisan test --compact tests/Feature/InvitationColorsTest.php
Remove-Item Env:RIMBA_COLOR_FIXTURES
$env:RIMBA_COLOR_CUSTOMER_ONLY='1'
node tests/invitation-colors.browser.mjs
Remove-Item Env:RIMBA_COLOR_CUSTOMER_ONLY
```

## Motion undangan terbit mengikuti master (19 November 2026)

Undangan publik dan pratinjau memakai revisi isi JavaScript **dan** CSS master, termasuk bila deployment mempertahankan waktu file. Master hasil impor ZIP mengambil renderer terbaru yang sudah dibuild dan terdaftar, sehingga tautan yang sudah dibagikan mengikuti pembaruan motion saat dibuka kembali tanpa penerbitan ulang. File ZIP lama tetap menjadi cadangan jika build aktif sementara tidak tersedia. Data pelanggan, tanggal terbit, hak paket, pilihan animasi, palet khusus, dan media unggahan tidak ditulis ulang; aset motion/font baru yang belum ada dalam ZIP diambil dari build master.

Perubahan source master tetap perlu dibuild dengan `node resources/js/build/build-renderers.mjs <theme-id>` lalu build tersebut dipasang bersama aplikasi. Versi aset cover dan dokumen renderer berasal dari isi file, dokumen iframe tidak disimpan permanen, dan renderer impor memakai ETag agar isi yang tidak berubah mendapat respons 304. Tidak ada proses Node pada permintaan pengunjung atau polling untuk memuat ulang undangan yang sedang dibaca. Pengaturan animasi mati, pilihan perangkat, dan batas dekorasi paket tetap berlaku.

Verifikasi kontrak pembaruan dengan `php artisan test --compact tests/Feature/PublishedRendererFreshnessTest.php tests/Feature/PublishedInvitationMotionTest.php tests/Feature/MasterTemplateImportTest.php`.

## Pewarnaan gambar latar dan lapisan Warm Narrative (19 November 2026)

Warna kustom kini mencakup **gambar latar yang opak**, bukan hanya warna CSS di belakangnya. Warm Narrative menandai lapisan latar dan arsitektur pada `ParallaxScene`/`sceneFrame`; pustaka warna bersama mengenali gambar latar, tekstur kertas, kit Sakura, tirai/kain, dan bingkai. Latar memakai pemetaan luminansi tersendiri agar bidang kertas terang mengambil warna pilihan pelanggan sambil mempertahankan detail. Lapisan gradasi transparan serta bayangan krem ikut menyesuaikan. Background CSS pada elemen dekorasi kosong dapat diwarnai langsung; background pada panel berisi teks/foto memakai pewarnaan bidang tanpa memfilter isi panelnya.

Panel sampul, pintu, tombol, bingkai sampul, serta kartu dress code Warm Narrative juga terhubung ke pilihan warna. Nilai bawaan sampul dipertahankan melalui fallback CSS saat Off. Teks aksen yang sebelumnya berupa gradasi kini memakai warna solid sesuai aksen; temuan `gradient-text` telah diperbaiki, tanpa menambah ignore atau pengecualian. Tidak ada temuan dari perubahan ini yang ditunda. Pengaturan editor menjelaskan bahwa Latar undangan mencakup gambar dan tekstur, sedangkan Bidang, kartu & tirai mencakup panel dan kain dekoratif.

Hak Warisan, font, durasi/urutan motion, media pelanggan, serta data undangan tetap mengikuti sistem yang ada. Gambar asli tidak ditulis ulang. Bagian-bagian yang sudah menyatu dalam satu gambar mengikuti warna peran gambar tersebut; aset berlapis mempunyai kontrol perannya masing-masing. Master berikutnya dapat memakai `data-rimba-color-role="bg"`, `"surface"`, `"floral"`, `"frame"`, atau `"accent"`.

Verifikasi pembaruan: **22 tes PHP / 265 assertion**, **110 tes JavaScript**, **7 skenario browser**, dan build Warm Narrative lulus. Seluruh **14 lapisan latar section** mengikuti warna; sampul dan kartu dress code diperiksa, sampel warna busana tetap asli. Uji gambar latar krem → biru menghasilkan gambar berbeda; setelah Off, screenshot kembali identik dengan screenshot awal. Foto tetap asli, tidak ada overflow pada skenario desktop/mobile yang diuji. Screenshot dilihat langsung; bukti berada di `storage/framework/testing/invitation-colors/`. Pengujian mobile menggunakan emulasi. Renderer produksi Warm Narrative sudah dibangun ulang.

## Warna pribadi untuk undangan Warisan (19 November 2026)

Dashboard pelanggan → **Isi undangan → Tampilan → Tampilan & Animasi** menyediakan sakelar **Gunakan warna kustom**. On mengaktifkan enam pilihan: latar undangan, bidang/kartu, teks, aksen/tombol, bunga/ornamen, dan bingkai/garis. Palet Sage, Rose, Ivory, Forest dan Dusk menjadi titik awal yang tetap bisa disesuaikan. Off mengembalikan warna asli template tanpa menghapus pilihan yang sudah disimpan. Memilih Asli template juga mematikan pewarnaan. Font dan animasi tetap mempunyai pengaturan terpisah.

Data disimpan pada JSON `details.theme_colors_enabled` dan `details.theme_colors`; tidak ada migrasi atau perubahan akun pelanggan. Form request membatasi nama bidang serta nilai HEX enam digit. Hak berasal dari snapshot `custom_style` pesanan, sehingga paket lain tidak dapat mengaktifkan fitur lewat request manual; data premium lama juga disaring sebelum ditampilkan. Pilihan palet lama tanpa sakelar tetap kompatibel. Live preview, preview tersimpan dan undangan terbit menerima nilai yang sama.

`InvitationAppearance` menyusun palet dan warna turunan. `public/assets/invitation-colors.js` menerapkannya pada cover, panel desktop, renderer terintegrasi, dan fallback native. Aset latar, bunga, kain dan bingkai diberi rona melalui filter luminansi yang mempertahankan transparansi, highlight dan bayangan, tanpa menulis ulang file gambar. Foto pasangan, video, logo, QR dan referensi warna dress code dikecualikan. Gambar latar gabungan mengikuti warna Latar undangan sebagai satu gambar; pengubahan bagian di dalam gambar secara terpisah memerlukan layer tersendiri. Master baru dapat menandai peran aset sesuai panduan pembaruan di atas. Renderer pengembangan di origin berbeda tetap memakai palet native; pewarnaan aset bersama memakai renderer yang disajikan melalui origin Laravel.

Pewarnaan tidak mengubah transform, urutan entrance, atau durasi motion. Pengukuran style dikelompokkan sebelum penulisan; tidak ada loop pewarnaan per frame. Pengamatan hanya berjalan saat warna kustom aktif dan bereaksi terhadap penambahan elemen atau perubahan sumber gambar. Off membersihkan filter, style miliknya, serta observer, dengan tetap menghormati style terbaru dari renderer.

Verifikasi: **32 tes PHP / 324 assertion**, **88 tes JavaScript**, serta **6 skenario Chrome** lulus. Pemeriksaan browser mencakup kontrol editor pada lebar 320, 390 dan 1440 px; cover/isi Jardin Reverie, Warm Narrative dan Noir Vow; pemulihan warna dan border; serta foto yang tetap asli. Screenshot telah diperiksa. Pengujian mobile memakai emulasi, bukan HP fisik. Dua ekspektasi integrasi lama diperbarui agar mengikuti preview tanpa navbar, daftar sumber CSP tanpa bergantung urutan, serta katalog yang sudah memakai pagination; pemeriksaan keamanan tetap dijalankan. Bukti ada di `storage/framework/testing/invitation-colors/`. Ulangi fixture editor dengan `RIMBA_COLOR_FIXTURES=1 php artisan test --compact tests/Feature/InvitationColorsTest.php`, lalu `node tests/invitation-colors.browser.mjs` (atur variabel lingkungan sesuai shell).

## Optimasi thumbnail katalog tanpa perubahan kualitas (19 November 2026)

Thumbnail unggahan admin sebelumnya dimuat melalui Laravel satu per satu. Katalog kini memakai salinan statis melalui `<picture>`, dengan URL asli tetap tersedia sebagai fallback. Salinan dibuat **tanpa resize atau kompresi ulang**, diverifikasi dengan SHA-256, dan mempertahankan seluruh byte, dimensi, serta profil warna gambar asli. Empat kartu pertama dimuat segera, gambar pertama diberi prioritas tinggi, sisanya lazy dengan decoding asynchronous. Tata letak empat kolom desktop, dua kolom mobile, motion, filter, pagination, dan preview di tab baru dipertahankan.

`ThemeThumbnail` menyiapkan cache saat thumbnail diunggah, diganti, dipulihkan, atau desain diaktifkan. Thumbnail yang dihapus, desain yang disembunyikan, dan desain yang dihapus membersihkan salinan miliknya. Publikasi memakai file sementara dan pemeriksaan data terkini dalam transaksi agar proses lama tidak memulihkan thumbnail yang sudah disembunyikan atau menghapus cache terbaru. Kegagalan cache tetap memakai gambar asli. Hanya thumbnail katalog yang dipublikasikan; media undangan pelanggan tetap memakai penyimpanan serta otorisasi sebelumnya.

Salinan berada di `public/assets/catalog-thumbnails/` dan diabaikan Git; file asli tetap menjadi sumber utama. Setelah deployment atau pemulihan database/penyimpanan, jalankan `php artisan rimba:thumbnails-cache --no-interaction`; gunakan `--theme=slug-desain` untuk desain tertentu. GET katalog tidak membuat salinan. Tidak ada dependency baru atau kebutuhan GD/Imagick. Apache memakai header cache satu tahun dengan URL berversi; server PHP lokal tetap melayani file langsung. Saat verifikasi, **42 thumbnail aktif** tersedia: **40 salinan identik** dan **2 gambar master yang sudah statis**.

Pengukuran Chrome lokal dengan cache browser dinonaktifkan, viewport dan DPR yang sama sebelum/sesudah:

| Tampilan | Thumbnail terlihat siap sebelum | Sesudah |
| --- | ---: | ---: |
| Mobile 390 × 844, DPR 2 | 12,07 detik | 4,72 detik |
| Desktop 1440 × 1000, DPR 1 | 14,90 detik | 1,98 detik |

Waktu dihitung sejak navigasi, termasuk respons HTML. Sesudah HTML diterima, thumbnail terlihat selesai sekitar 0,62 detik di mobile dan 0,42 detik di desktop. Pengujian ini memakai emulasi lokal, bukan HP fisik atau hasil hosting. Semua thumbnail halaman pertama kini dimuat tanpa request gambar melalui PHP. Ukuran transfer gambar tetap sama; percobaan WebP lossless tidak diterapkan karena menghasilkan file lebih besar. Pengukuran sesudah yang berbarengan dengan audit HTTP dikecualikan; tabel memakai pengukuran terisolasi.

Verifikasi: **48 tes PHP / 423 assertion**, **21 tes JavaScript katalog**, Pint dan build Vite lulus. Cakupan meliputi kesamaan byte, upload/penggantian/penghapusan, aktivasi, thumbnail impor, kegagalan cache, pembatasan path, isolasi penyimpanan tes, dan model cache lama. Screenshot desktop/mobile diperiksa; tidak ada overflow horizontal atau error konsol pada skenario yang diuji. Bukti pengukuran dan integritas ada di `storage/framework/testing/catalog-performance/`.

## Penyempurnaan cover Cherie Rouge (19 November 2026)

Cover Cherie Rouge kini berawal dari **amplop tertutup**. Saat amplop atau label Buka Undangan ditekan, lipatan terbuka, surat terangkat keluar, lalu bidang kertas membesar dan menyatu dengan hero undangan. Total koreografi 3,1 detik. Penyempurnaan motion menghilangkan jeda antara tarikan dan pembesaran dengan dua gerakan yang tumpang tindih; kemiringan surat berangsur lurus, serta flap dan badan amplop mundur bersama. Hero mulai dianimasikan di belakang surat pada 1,05 detik dan dibaurkan lebih awal agar tidak ada jeda bidang putih. Input iframe tetap dikunci sampai transisi selesai. Satu tombol mendukung keyboard dan sentuhan; reduced motion, animasi mati, atau kegagalan helper memakai fade singkat 180 ms. Teks surat menghilang sebelum pembesaran penuh. Warna, font, hak paket, isi undangan, dan thumbnail dipertahankan. Source: `resources/views/components/cherie-opening-scene.blade.php` serta `resources/invitations/themes/elegant/cherie-rouge-scroll/public/opening.css` dan `opening.js`.

Verifikasi motion amplop tertutup: pemeriksaan terbaru **96 tes JavaScript** dan enam skenario browser lulus; pemeriksaan integrasi master sebelumnya **8 tes PHP / 220 assertion** lulus. Renderer produksi Cherie Rouge dibangun ulang; Pint lulus. Enam skenario Chrome pada 320, 375, 390, 768 dan 1440 px serta reduced motion lulus, termasuk keyboard, sentuhan pada amplop, nama panjang, tidak ada scroll horizontal, dan pembukaan menuju 14 section. Pemeriksaan timeline terpisah memastikan arah lipatan, ekstraksi surat, pembesaran bidang kertas, dan penghilangan tinta sebelum skala penuh. Screenshot dan pengukuran ada di `storage/framework/testing/cherie-rouge/envelope-motion/`; ulangi pemeriksaan cover dengan `RIMBA_COVER_ONLY=1 RIMBA_REVIEW_ORIGIN=http://127.0.0.1:8000 node tests/cherie-rouge.browser.mjs` (set variabel lingkungan sesuai shell). Pengujian mobile menggunakan emulasi, bukan HP fisik.

## Master Cherie Rouge (18 November 2026)

**Cherie Rouge** (`cherie-rouge-scroll`, Elegan) ditambahkan berdasarkan screenshot Behance pengguna dan `template_undangan_digital_rimba.md`. Arah visualnya surat burgundy/ivory/blush, vinyl, pita serta kolase pasangan. Cover pembuka surat, hero isi, dan thumbnail katalog dibuat terpisah. Preview menampilkan 14 section Warisan; editor pelanggan, admin, publikasi dan RSVP memakai alur Laravel yang sudah ada. Hanya tema baru yang didaftarkan, tanpa memulihkan tema yang telah dihapus.

Sumber: `resources/invitations/themes/elegant/cherie-rouge-scroll/`; preview: `/preview/cherie-rouge-scroll`. Tujuh aset raster baru dibuat dengan image_gen, disimpan lokal beserta prompt dan turunan WebP. Dua detail crop, musik sintetis asli dan film foto melengkapi preview. Semua asal, ukuran dan hash ada di `assets.manifest.json`; panduan teknis ada di `TEMPLATE.md`. Media demo tidak menjadi fallback undangan pelanggan. Galeri mengikuti wireframe Elegan dua baris, seluruh foto dapat dibuka, dan keyboard/pengembalian fokus beralih ke baris manual yang stabil. Palet dress code bersifat informasional; footer memakai logo R.

Entrance reader mengikuti resolver shared tanpa engine kedua. Cover mempunyai koreografi surat sendiri dan mendukung nama panjang serta palet/font pelanggan; pembaruan 19 November memakai amplop tertutup dengan durasi penuh 3.100 ms (180 ms reduced motion). Tampilan dekorasi/media mengikuti paket dan pilihan animasi; mode statis tetap lengkap. Regenerasi aset memakai PNG yang sudah ada di folder tema, sehingga tidak bergantung pada lokasi hasil generasi eksternal.

Verifikasi: **162 tes JavaScript**, **16 tes integrasi PHP / 428 assertion**, typecheck **24 berkas / 0 error**, Pint dan build terpilih lulus. Enam skenario browser pada lebar 320, 390, 768 dan 1440 px, layar pendek 375×640 dan reduced motion lulus; screenshot sudah dilihat. Bukti ada di `storage/framework/testing/cherie-rouge/`. Perangkat fisik belum diuji. Detail motion asli Behance tidak dapat diinspeksi melalui akses otomatis; koreografi dibuat dari screenshot dan panduan motion Rimba.

## Identitas tab browser (18 November 2026)

Judul tab beranda menjadi **Undangan Digital Rimba untuk Anda**, tanpa akhiran merek ganda; versi Inggris memakai **Rimba digital invitations for you**. Sesuai pembaruan yang diminta, favicon memakai monogram R asli berwarna cream `#FAF9F6` dengan latar transparan. PNG 64 px dan fallback `favicon.ico` 16/32/48 px dibuat dari sumber lokal `resources/invitations/_shared/rimba-mark.png` melalui `node resources/js/build/build-brand-icons.mjs`, tanpa mengubah bentuk logonya. URL ikon memakai versi 2 untuk memperbarui cache browser. Metadata judul mengikuti judul tab. Halaman lain mempertahankan judulnya masing-masing.

Verifikasi: 10 tes beranda / 77 assertion lulus. Respons HTTP beranda Indonesia dan Inggris memuat judul serta metadata yang tepat; PNG dan ICO berhasil dimuat dengan status 200, PNG berukuran 64×64. Ikon dilihat langsung. Percobaan otomasi browser penuh timeout pada navigasi; verifikasi ini memakai hasil render HTTP dan pemeriksaan aset, bukan klaim inspeksi tab browser secara visual.

## Galeri Jardin Reverie (18 November 2026)

Galeri Jardin Reverie kini memakai album foto besar berasio 4:5 dengan bingkai ivory dan komposisi mawar, peony, bunga menggantung serta kupu-kupu dari aset tema. Sebagian foto berikutnya terlihat sebagai petunjuk untuk menggeser. Strip thumbnail kecil dan tombol panah terpisah diganti dengan geser sentuh, drag mouse, dan keyboard. Menekan foto membuka lightbox dengan gambar utuh. Semua foto pelanggan tetap tersedia; foto gagal memiliki tombol coba lagi, dan album kosong menampilkan pesan yang jelas.

Gerak bunga dan kemunculan foto mengikuti pengendali motion tema, pengaturan pelanggan, hak paket dan reduced motion. Hiasan dipakai bersama untuk seluruh album, bukan diduplikasi pada setiap foto. Foto dimuat secara lazy dengan decoding asynchronous. Track memiliki petunjuk keyboard dan pengumuman posisi untuk pembaca layar. Font, warna, data undangan, fitur Warisan dan tampilan template lain dipertahankan; tidak ada aset baru yang diunduh atau dibuat.

Verifikasi terfokus: **35 tes JavaScript**, **9 tes integrasi PHP / 223 assertion**, serta typecheck **17 berkas / 0 error** lulus. Renderer produksi Jardin dibangun ulang. Pemeriksaan browser pada lebar 320, 390, 768 dan 1440 px, layar pendek 390 × 700, serta reduced motion lulus. Pemeriksaan mencakup swipe, drag tanpa membuka foto secara tidak sengaja, keyboard, lightbox dan pengembalian fokus, coba lagi gambar gagal, penggantian bahasa, album 53 foto, URL gambar tidak aman, satu foto dan album kosong. Screenshot dan hasil pengukuran tersedia di `storage/framework/testing/jardin-gallery/`; panduan perubahan di `tasks/jardin-gallery-design.md`.

## Editor pelanggan: galeri perangkat dan jam manual (19 November 2026)

Potret pasangan, foto section, serta galeri memakai pilihan **Pilih dari galeri** dengan input gambar perangkat tanpa memaksakan kamera. Menambah foto langsung meminta pemilih berkas; pemilihan beberapa foto tetap mengikuti sisa kuota paket. File JPG/PNG/WebP yang tidak membawa informasi MIME dari penyedia file HP dapat dipratinjau berdasarkan ekstensi; validasi isi, format, ukuran dan kepemilikan di backend tetap berlaku. Aplikasi pemilih foto ditentukan Android/iOS dan browser, sesuai mekanisme [input file HTML](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file).

Jam acara, resepsi dan rundown dapat diketik dalam format 24 jam, misalnya `09.00`, `09:00`, atau `9,30`. `UpdateInvitationRequest` menormalkan waktu yang valid menjadi `HH:mm` untuk penyimpanan dan preview. Nilai yang tidak valid tetap menghasilkan kesalahan pada field terkait; batas fitur paket tetap diberlakukan. Field editor dengan properti logis `type="time"` sengaja dirender sebagai teks dengan keyboard desimal, bukan pemilih jam browser.

Verifikasi: **33 tes PHP / 360 assertion** dan **32 tes JavaScript** lulus. Browser memeriksa HTML/aset editor asli dengan emulasi viewport/user-agent Android dan iPhone, termasuk permintaan pemilih foto, FileList terpilih, pratinjau, pilihan beberapa foto, jam manual dan lebar halaman. Dialog OS ditekan dalam otomasi; Safari serta galeri Android/iPhone fisik belum diuji. Artefak pemeriksaan ada di `storage/screenshots/customer-mobile-editor/`.

## Notifikasi dan aktivitas pelanggan di dashboard admin (19 November 2026)

Dashboard admin memiliki lonceng notifikasi di bar atas dan halaman **Riwayat notifikasi** di `/admin/notifications`. Pesanan baru, bukti pembayaran yang menunggu pemeriksaan, dan pembayaran berhasil menghasilkan notifikasi database untuk masing-masing admin terverifikasi. Aktivitas pelanggan juga dicatat: membuat undangan; menyimpan perubahan isi, media, template, atau tautan; menerbitkan atau mengembalikan undangan ke draf; mengirim/mengubah ulasan; dan menghapus respons tamu. Satu penyimpanan menghasilkan satu notifikasi perubahan, dengan ringkasan bagian yang berubah. Preview, penyimpanan tanpa perubahan, pembaruan tanggal kedaluwarsa, serta moderasi ulasan oleh admin tidak menghasilkan notifikasi aktivitas pelanggan baru.

Transaksi simulasi dan akses uji coba diberi label. Klik notifikasi untuk menandainya sudah dibaca dan membuka pesanan/undangan atau daftar ulasan yang sesuai; status baca terpisah antar-admin. Riwayat pesanan lama tetap terbaca dan tidak dibuat ulang. Aktivitas pelanggan dicatat mulai penerapan perubahan ini, tanpa menyalin ulang isi undangan, jalur file pribadi, atau teks ulasan ke payload notifikasi.

Saat dashboard terbuka dan tab terlihat, feed memeriksa pembaruan setiap 5 detik. Lonceng, ringkasan dan daftar pesanan diperbarui tanpa memuat ulang halaman. Filter dan halaman daftar tetap digunakan. Daftar tidak diganti selama ada formulir yang berubah, kontrol yang sedang difokuskan, atau detail pemeriksaan pembayaran yang terbuka. Formulir hasil pembaruan tetap memiliki pencegahan kirim ganda. Toast muncul singkat; riwayat tetap tersimpan. Tab tersembunyi/offline menjeda polling; koneksi gagal memakai backoff, satu permintaan aktif, dan timeout. Sesi kedaluwarsa menghentikan polling tanpa menavigasikan admin dari formulir.

Notifikasi memakai tabel Laravel `notifications`, indeks status baca, dan UUID v7. Observer order menyimpan notifikasi di dalam transaksi database yang sama, sehingga rollback ikut membatalkannya; pembaruan status yang sama tidak mengirim notifikasi pembayaran berulang. Pembayaran hanya disebut berhasil setelah status order benar-benar menjadi `paid`. Tidak ada layanan email, WebSocket, atau queue worker tambahan yang diperlukan.

`GET /admin/notifications/feed` memakai guard admin, respons privat `no-store`, dan limiter khusus per admin. Middleware `ReadOnlyAdminSession` memuat sesi tanpa menyimpan, memperpanjang cookie, atau menghabiskan flash. Feed yang kedaluwarsa tidak meregenerasi/menghapus sesi bersama; permintaan interaktif berikutnya tetap memakai pemeriksaan sesi biasa. Membuka notifikasi adalah POST dengan CSRF dan pengecekan kepemilikan.

Migrasi aditif `2026_11_18_100000_create_notifications_table.php` sudah diterapkan pada database lokal. Untuk deployment lain, jalankan migrasi sebelum melayani dashboard versi ini dan bangun ulang Vite (`npm run build`). Aset notifikasi mengikuti versi `filemtime` dari layout admin. Penambahan aktivitas pelanggan menggunakan tabel yang sama dan tidak memerlukan migrasi baru. Verifikasi 19 November: **76 tes PHP / 471 assertion** untuk aktivitas, notifikasi, ulasan, undangan, editor, template dan keamanan unggahan, serta **9 tes JavaScript** polling/formulir lulus; Pint lulus. Browser memeriksa Blade dan respons API hasil tes integrasi dengan aset aplikasi terkini pada lebar 320, 390 dan 1440 px, termasuk lonceng, toast aktivitas baru, riwayat, dan pencegahan toast berulang. Fixture aktivitas tersedia di `storage/framework/testing/admin-customer-activity/`; screenshot dan hasil pemeriksaan di `storage/screenshots/admin-customer-activity/`.

Regresi gabungan admin, notifikasi, sesi, transfer manual, Virtual Account, pembayaran gateway dan simulasi: **115 tes PHP / 848 assertion lulus**. Pemeriksaan sistem penuh menjalankan 1.043 kasus: 1.024 lulus, 18 gagal dan 1 error pada proses awal. Satu ekspektasi label tombol lama pada BankTransferPaymentTest diperbarui menjadi pemeriksaan tautan editor yang sebenarnya; uji ulang 20/20 dan gabungan 115/115 lulus. **18 kasus lain di luar fitur notifikasi masih belum lulus**, mencakup ekspektasi katalog/ulasan/tombol, cover/ornamen dan jumlah master Adat, referensi gambar sumber Melayu, preview/CSP renderer, serta impor WordPress. Area tersebut tidak diubah oleh fitur ini. Rincian proses penuh ada di `storage/logs/admin-notifications-php-tests.log`; fitur ini tidak menyatakan seluruh suite proyek telah hijau.

## Penataan folder master template (18 November 2026)

Seluruh 43 folder sumber kini tersusun sebagai `resources/invitations/themes/<kategori>/<id-template>/`, tanpa tingkat folder nama paket. Kategori sumber aktif adalah `adat`, `elegant`, `floral`, dan `minimalist`. Sebanyak 42 master tetap terdaftar; draft Lumiere Note dipertahankan tanpa didaftarkan otomatis. Twilight Castle mengikuti kategori katalog `elegant`; Dayak dan Melayu memakai nama folder kecil sesuai ID.

Gambar sumber yang sebelumnya berserakan di akar master dipindahkan ke `assets/source/`; bahan `raw-assets` ke `assets/source/imported/`; catatan desain tambahan ke `docs/source/`. ZIP dan catatan kelompok lama berada di `resources/invitations/library-history/`. Aset tayang di `public/`, ID template, URL preview, data pelanggan, hak paket dan motion dipertahankan. Registry Laravel, builder, impor bersama, alat pengolah aset serta tes mengikuti lokasi baru. Snapshot asli dan donor dependensi preview privat tetap memakai struktur historisnya; helper runtime menjembatani kedua kedalaman impor, termasuk style bersama.

Panduan struktur dan cara membangun template: [pustaka master undangan](resources/invitations/README.md). Cadangan pemindahan dan referensi sebelum perubahan tersimpan di `storage/app/private/reorganization-backups/2026-11-18/`.

Verifikasi penataan: **222 tes PHP / 10.255 assertion lulus** dengan SQLite di memori. Pemindaian penuh menjalankan **1.354 tes JavaScript**; referensi fixture yang tertinggal diperbaiki, ekspektasi teks/aset galeri Warm Narrative diselaraskan dengan tampilan yang telah ada, dan kasus gagal diuji ulang. Kelompok empat berkas yang terdampak mencakup 85 kasus; dua mock Floral terakhir diselesaikan melalui uji ulang 29/29. Tes supervisor runtime 13/13 juga lulus setelah uji ulang startup proses. Pemeriksaan struktur, kesamaan registry, impor bersama dan jalur asal aset lulus. Server HTTP lokal di port 8000 belum dapat dihubungi untuk pemeriksaan browser. Checkout lama `digitalrimba/` belum dapat dipindahkan karena Windows menolak akses pemindahan direktorinya; sumber aktif tidak bergantung padanya.

Build produksi **42 master dan 2 source demo berhasil**. Artefak `renderer.js`, `renderer.css`, dan `renderer.json` diperbarui pada lokasi publik yang sama; hasil build tidak dipindahkan ke folder sumber.

## Goresan garis seluruh master mengikuti motion aset (17 November 2026)

Arahan terbaru menggantikan pengecualian lama untuk garis lurus: pembatas, hati, ring, ornamen dan rail rundown sekarang digambar dari awal sampai selesai. Adapter SVG bersama mencakup path, line, circle, ellipse, polyline/polygon dan bingkai tanpa fill; stroke yang warnanya berasal dari CSS juga dikenali. Mask yang sudah ada dipakai kembali. Pola dash, celah/rotasi ring Noir, ID path, koordinat relative subpath, dan warna artwork tetap dipertahankan. Label divider memiliki elemen teks tersendiri agar reveal teks tidak memotong garis di sampingnya.

Semua goresan memakai `resolveMotionTiming` yang sama dengan ornamen: minimum **4.200 ms**, mengikuti token durasi tema dan antrean layer yang sudah ada. Tinta berjalan linear dari offset 1 ke 0; durasi, urutan dan efek aset lain dipertahankan. Clock hanya dibuat ketika garis terlihat. Keluar viewport, tab tersembunyi, video foreground dan dialog menjeda goresan; kembali ke section melanjutkan waktu yang sama. Preferensi motion tetap mengikuti kebijakan paket/preview yang sudah diterapkan.

Pembatas CSS dan pseudo-element yang aktif pada Warm Narrative, Prada Melati, Insang Kencana, Melayu, Linen Vow, Amour Lace, Soft Bloom dan Jardin Reverie ditangani pengendali yang sama. Garis bawah section menggunakan posisi garisnya sendiri untuk menentukan viewport. Style pseudo disalin saat refresh, bukan dibaca ulang saat scroll; pengukuran host dipakai bersama. Native rule lain mengikuti penanda/kelas standar untuk garis tipis. Browser yang tidak dapat menargetkan pseudo-element menampilkan garis lengkap tanpa memotong host atau teksnya.

Rundown Bleu Vow, Villa Serene, Vellum Vow, Perle Azure, Sagara Pasundan dan Pinto Seulanga mengikuti waktu mulai, durasi dan pause/resume rail bersama. Posisi titik menentukan waktu kemunculannya; garis cabangnya mengikuti tinta mencapai baris terkait dan tidak menerima clock masuk kedua. Pada master Jardin Soleil, handler keyboard lama tidak lagi menyelesaikan garis sebelum terlihat; lifecycle bunga tetap berjalan. Border form, ikon tindakan dan preferensi aksesibilitas dipertahankan.

Verifikasi: **214 tes regresi lulus** (66 tes pengendali/garis/Jardin dan 148 tes enam renderer rundown). Kasus yang diuji meliputi stroke CSS, ring, mask, subpath, ID tunggal, garis yang sebelumnya scale-zero, pseudo-element, fallback browser, kemajuan rundown, cabang yang tetap sinkron, dan pause/resume. Typecheck Vellum yang mencakup hook bersama: **27 berkas / 0 error**. Fixture performa tetap menghasilkan 0 clock entrance sebelum pembuka, 9 pada viewport pertama, 1 pembacaan bounds reader dan 1 pemeriksaan dialog per frame; semua 1.000 foto tetap mendapat motion lengkap. Build **42 master, 2 source demo dan Vite** berhasil; semua 42 bundle memuat kontrak garis baru. Vellum/Bleu dibangun ulang setelah penjagaan clock cabangnya diselesaikan. Katalog dan delapan tautan preview pada halaman katalog yang diperiksa merespons HTTP 200. Pengujian visual langsung pada browser/HP fisik belum tersedia pada sesi ini. Tidak ada dependensi, data pelanggan, hak paket, font atau palet baru.

## Eksekusi audit keamanan dan kualitas kode (17 November 2026)

Perbaikan dijalankan setelah pengguna menyetujui laporan dengan perintah **eksekusi perbaikan**:

- Endpoint media foto kini menyajikan salinan JPEG/PNG/WebP yang dibersihkan dari GPS, metadata perangkat, XMP, IPTC, komentar, thumbnail tertanam, dan data setelah akhir container. Hanya tag orientasi EXIF yang diperlukan tetap disertakan; kompresi piksel dan profil warna dipertahankan tanpa GD/Imagick. Perlindungan berlaku juga bagi foto lama saat diakses. File asli tetap privat. Salinan disimpan untuk pemakaian ulang dan dihapus bersama sumber ketika foto diganti atau dihapus. Generation dan penghapusan memakai lock file sumber yang sama, dengan pemeriksaan ulang identitas file setelah lock diperoleh, agar pembacaan bersamaan tidak membuat ulang salinan foto yang telah dihapus. Foto dengan container tidak lengkap ditolak tanpa fallback ke file asli.
- Gangguan transport email saat registrasi tidak lagi mengubah pendaftaran yang sudah tersimpan menjadi HTTP 500. Pelanggan tetap masuk ke halaman verifikasi, menerima status pengiriman yang benar, dan dapat mencoba mengirim ulang. Pengiriman ulang yang gagal juga ditangani. Verifikasi email dan pembatasan akses tetap wajib; exception dilaporkan ke server tanpa menampilkan rincian SMTP pada halaman pelanggan.
- Pencatatan `history.scenes` yang tidak pernah dibaca dan variabel `choice` yang tidak digunakan pada dress code Vellum Vow dihapus. Durasi, urutan aset, efek visual, dan optimasi motion yang sudah ada dipertahankan.

**Dua pembaruan dependensi belum dapat diterapkan.** Dry-run Composer untuk Laravel 13.40.0 gagal terhubung ke Packagist; pemeriksaan Next.js 16.4.1 melalui npm ditolak dengan EACCES pada koneksi registry. Laravel masih 13.39.0; sumber Next.js masih 16.2.5 dan runtime kompatibilitas masih 16.2.6. Manifest/lockfile tidak dinaikkan tanpa paket yang benar-benar berhasil dipasang. Pembaruan Laravel serta Next.js, eslint-config-next dan sharp yang terkait, pengujian kompatibilitas runtime, dan audit dependensi menyeluruh tetap perlu diselesaikan saat akses registry tersedia. Advisori yang menjadi acuan: [Laravel Concurrency](https://github.com/laravel/framework/security/advisories/GHSA-63hm-g96r-2m2q), [Next.js Cache Components](https://github.com/vercel/next.js/security/advisories/GHSA-673q-mjm6-r5xr), dan [Next.js Image Optimization](https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw). Prasyarat eksploitasi advisori tersebut belum ditemukan pada jalur Laravel/bundle yang diperiksa.

Verifikasi: **80 tes PHP / 489 assertion** untuk keamanan, autentikasi, sesi, unggahan, verifikasi email, metadata foto, dan header lulus dengan SQLite di memori. **65 tes JavaScript** untuk motion, Vellum dan build kontrak lulus; typecheck Vellum **27 berkas / 0 error**. Tes foto mencakup data GPS sintetis, orientasi little/big endian, profil warna, container rusak, izin akses, penggantian/penghapusan foto, serta lock saat salinan dibuat. Pint dijalankan pada berkas PHP terkait. Build **42 master, 2 source demo, dan Vite** berhasil. Katalog serta preview Warm Narrative, Prada Melati, Noir Vow dan Pavilion Romance merespons HTTP 200. Logo dan font lokal yang disebut pada peringatan build juga merespons HTTP 200 saat diakses. Tidak ada migrasi atau perubahan data pelanggan maupun kredensial.

## Motion lengkap dengan optimasi eksekusi (17 November 2026)

Arahan terbaru pengguna: **optimalkan performa tanpa mengurangi motion**. Penyederhanaan efek reveal pada iterasi performa sebelumnya dibatalkan. Teks dan huruf kembali terbuka secara horizontal; foto, video, ornamen, dan kontrol memakai reveal vertikal; aset yang sudah mempunyai mask sendiri kembali mendapat scale lembut 0,975 menuju 1 apabila scale tersebut belum dimiliki tema. Transform asli, goresan garis nonlurus, gerak ambient, urutan dari belakang, jeda antar-aset, serta durasi dipertahankan.

Optimasi pengendali tetap digunakan: snapshot pengukuran per frame, pengelompokan record per section, pemeriksaan status motion satu kali, penggabungan perubahan DOM, serta pembuatan clock entrance saat aset terlihat. Ini menunda alokasi, bukan membuang animasi. Tes menggulir seluruh 1.000 foto dan memeriksa bahwa **setiap foto** mendapat efek serta durasi lengkap. Pengukuran ulang tetap menunjukkan 0 clock entrance sebelum pembuka, 9 pada viewport pertama, 1 pembacaan bounds reader, dan 1 pemeriksaan dialog per frame pada fixture yang sama.

Verifikasi: tiga tes pemulihan gagal sebelum perbaikan lalu lulus; **48 tes motion/kontrak dan 94 tes bridge/preview lulus**. Typecheck Jardin: **17 berkas / 0 error**. Bukti ini mencakup urutan, efek, masa hidup animasi, dan jumlah operasi pengendali; FPS pada HP fisik belum diukur. Log: `storage/framework/testing/full-motion-restore-red.log`, `full-motion-restore-regression.log`, dan `full-motion-restore-bridge.log`.

Build akhir berhasil untuk **42 master dan 2 source demo**, serta aplikasi/cover native melalui Vite. Semua 42 bundle dibangun sesudah pemulihan keyframe dan memuat reveal horizontal/vertikal lengkap. Preview dan script Jardin, Warm, Noir, serta Pavilion merespons HTTP 200. Versi URL script/CSS renderer mengikuti filemtime hasil build. Log: `storage/framework/testing/full-motion-restore-build.log` dan `full-motion-restore-vite.log`.

## Pengurangan beban animasi seluruh undangan (17 November 2026)

Keluhan lag ditelusuri pada pengendali bersama, lalu direproduksi lewat hitungan operasi pada fixture runtime dengan 1.000 foto. Sebelumnya semua entrance dibuat sebagai animasi WAAPI yang dijeda sejak awal, termasuk aset jauh di luar viewport. Setiap frame scroll juga membaca ukuran reader berulang kali untuk setiap aset dan memeriksa dialog berulang kali.

| Ukuran pada skenario uji yang sama | Sebelum | Sesudah | Keputusan |
| --- | --- | --- | --- |
| Clock entrance saat awal, sebelum undangan dibuka | 1.002 | 0 | Pertahankan alokasi saat aset terlihat |
| Clock entrance setelah pembuka selesai, viewport pertama | 1.002 | 9 | Aset berikutnya tetap menunggu viewport |
| Pembacaan bounds reader pada satu frame scroll | 1.003 | 1 | Pertahankan cache pengukuran per frame |
| Pembacaan bounds ornamen yang dipakai entrance dan ambient | 2 | 1 | Pakai snapshot posisi yang sama |
| Pemeriksaan dialog pada satu frame scroll | 12 | 1 | Hitung keadaan motion satu kali |
| Pemindaian DOM untuk tiga update sebelum frame berikutnya | 3 langsung | 1 terjadwal | Gabungkan observer dan load melalui requestAnimationFrame |

Record aset dikelompokkan menurut adegannya; pencarian aset baru tidak lagi memindai seluruh map berulang untuk setiap section. Aset tertunda disembunyikan dengan CSS dan tidak menerima klik, sementara fokus keyboard tetap dapat membuka kontrol terkait. Penghilangan clipping pada teks/foto yang sempat dicoba dalam iterasi ini telah dibatalkan pada pembaruan motion lengkap di atas. Seluruh reveal dan scale asli kembali dipakai, bersama optimasi alokasi serta pengukuran. Kontrol mempertahankan mask reveal agar area yang belum terlihat tidak menerima klik; ornamen garis tetap memakai goresan bertahap sesuai instruksi pengguna. Transform milik tema, urutan layer, durasi, gestur, hak paket, foto, video, dan konfigurasi editor dipertahankan. Tidak ada dependensi baru atau perubahan database.

Hasil ini membuktikan pengurangan pekerjaan pengendali pada skenario uji, **bukan pengukuran FPS, INP, atau Core Web Vitals pada HP fisik**. Chrome DevTools dan perangkat fisik belum tersedia pada sesi ini. Verifikasi: **83 tes kontrak/regresi lulus**, diikuti uji ulang **21 tes runtime terbaru** setelah penjagaan klik kontrol, serta **94 tes bridge dan preview tersimpan lulus**. Typecheck Jardin: **17 berkas / 0 error**. Log sebelum/sesudah: `storage/framework/testing/motion-performance-before.log`, `motion-performance-after.log`, `motion-performance-regression.log`, dan `motion-performance-bridge.log`.

Build akhir **42/42 master dan 2 source demo** berhasil setelah perubahan source terakhir. Semua 42 stylesheet memuat aturan aset tertunda yang baru; build Vite memuat pengendali cover native terbaru. Preview Jardin, Warm, Noir, dan Pavilion serta stylesheet terkait merespons HTTP 200. Log: `storage/framework/testing/motion-performance-build.log` dan `motion-performance-vite.log`.

## Perbaikan scroll dan ketukan pada HP untuk seluruh master (17 November 2026)

Bug bersama berhasil direproduksi: handler `pointerdown` menyelesaikan entrance untuk target sentuhan beserta seluruh aset turunannya. Menyentuh latar section atau reader ketika hendak menggulir dapat melewati animasi section dan menandai galeri yang belum terlihat sebagai selesai. Fokus otomatis setelah sentuhan juga dapat memicu jalur yang sama.

Pengendali `master-motion.mjs` kini hanya mempercepat keterbacaan kontrol yang benar-benar diaktifkan melalui `click` atau fokus keyboard `:focus-visible`. Sasaran dibatasi pada tombol, tautan, summary, kontrol berperan tombol, dan media beserta isinya. Klik yang dibatalkan, kontrol nonaktif, ketukan pada teks/latar, dan awal gesture scroll tidak menyelesaikan entrance. Listener klik menggunakan fase bubbling agar pembatalan aksi dihormati; penghapusan listener saat unmount mengikuti binding baru. Animasi section dan foto berikutnya tetap menunggu viewport, kemudian melanjutkan clock yang sama setelah keluar/masuk layar.

Perbaikan berlaku pada seluruh 42 master dan cover Blade yang memakai pengendali bersama. Verifikasi awal mereproduksi **3 kegagalan regresi** sebelum perbaikan. Setelah perbaikan, **41 tes motion dan 94 tes bridge/preview tersimpan lulus**, termasuk swipe yang dimulai di atas tombol, ketukan latar/teks, klik ikon di dalam tombol, pembatalan klik, fokus keyboard, galeri di luar viewport, media, dan cleanup. Typecheck Jardin: **17 berkas / 0 error**. Pengujian langsung pada HP fisik belum tersedia; hasil ini memverifikasi kode, simulasi event, dan integrasi, bukan perilaku perangkat tertentu. Log: `storage/framework/testing/mobile-motion-red.log`, `mobile-motion-focused.log`, dan `mobile-motion-bridge.log`.

Build akhir berhasil untuk **42 master dan 2 source demo**. Semua 42 bundle dibangun sesudah perubahan pengendali terakhir dan memuat pembatasan aktivasi kontrol yang baru. Build Vite juga memuat perbaikan cover native. Preview dan renderer Jardin, Warm, Noir, serta Pavilion merespons HTTP 200 dengan runtime terbaru. Log build: `storage/framework/testing/mobile-motion-build.log` dan `mobile-motion-vite.log`.

## Dress code statis dan goresan ornamen seluruh master (17 November 2026)

Pembaruan ini mengikuti instruksi terbaru: palet dress code menjadi informasi visual, ornamen garis nonlurus digambar bertahap dari awal hingga selesai, dan garis lurus tetap statis. Ketentuan ini menggantikan pembatasan lama yang hanya mengizinkan garis rundown dianimasikan.

- Runtime JSX bersama mengubah kontrol palet lama menjadi elemen tampilan sebelum React memasang event handler. Tidak ada aksi klik, tab stop, centang pilihan, atau instruksi menyentuh warna. Nama warna dan referensi warna yang belum tersedia tetap terbaca. Kode HEX tidak ditampilkan sebagai teks yang dapat disalin; seleksi teks pada palet dinonaktifkan. Tombol RSVP, salin rekening, galeri, serta kontrol media mempertahankan fungsi aslinya.
- Aturan ukuran palet diperluas pada hasil CSS setelah seluruh impor diselesaikan, sehingga kain, kartu, dan tata letak khas setiap tema tetap berlaku pada swatch statis. Penyesuaian Warna ini hanya berlaku pada antarmuka tamu; konfigurasi warna dari editor pelanggan tetap dipakai untuk menggambar palet.
- Ornamen SVG dengan stroke tanpa fill menggunakan mask goresan berpanjang ternormalisasi. Bentuk love, lengkung, dan garis berbelok terbuka bertahap melalui perubahan stroke dash offset, tanpa menggeser atau memudarkan seluruh SVG. Subpath terpisah mendapat trace tersendiri. Warna, dash pattern, transform, dan geometri asli dipertahankan. Garis lurus di SVG campuran tetap terlihat statis; ikon aksi kecil, bentuk pita terisi, dan mask yang telah dimiliki tema tidak diubah menjadi trace baru.
- Garis rundown yang sebelumnya bergantung pada paint CSS diberi atribut paint eksplisit untuk klasifikasi bersama. Animasi CSS lama tidak lagi mengambil alih trace setelah goresan selesai. Garis lurus dengan viewBox kecil juga dikenali sebagai garis, termasuk Aurea Vow dan Fleur de Givre.
- Tombol, ringkasan, label teks pendek, serta teks program/timeline ikut urutan kemunculan bersama. Isi tombol menjadi satu unit bersama kontrolnya. Kolom formulir dan pesan status tetap dapat digunakan tanpa menunggu; tombol kirim mengikuti entrance dan langsung terbuka saat difokuskan dengan keyboard atau diaktifkan. Waktu animasi tetap mengikuti kebijakan sebelumnya, dengan jeda/lanjut saat keluar viewport dan tanpa replay saat kembali. Reduced Motion menampilkan ornamen lengkap tanpa menggambar ulang.

Kode utama: `resources/invitations/_shared/lib/dress-code-display.mjs`, `ornament-lines.mjs`, `master-motion.mjs`, `resources/invitations/_shared/styles/master-motion.css`, `resources/js/renderer/renderer-jsx-runtime.mjs`, dan `build-renderers.mjs`. Perubahan ini tidak menambah dependensi atau mengubah data pelanggan.

Verifikasi: suite terkait menjalankan **960 tes JavaScript**, dengan 953 lulus dan 7 ekspektasi lama pemilihan warna gagal. Ketujuh tes diperbarui untuk memeriksa swatch statis, nama warna berbeda pada hue yang sama, escaping, dan penolakan warna tidak aman; uji ulang **176 tes pada 7 berkas terkait lulus**. Pengujian tambahan memeriksa 37 komponen dress code terpisah dalam ID/EN, referensi kosong, mask goresan, pemisahan garis lurus/lengkung, serta lifecycle animasi. **3 tes Laravel / 723 assertion** dan typecheck Jardin **17 berkas / 0 error** lulus. Seluruh **42 renderer master dan 2 source demo** dibangun ulang; semua 42 bundle memuat kontrak baru. Build Vite produksi berhasil. Lima preview (Jardin, Warm, Noir, Melayu, Prada) merespons HTTP 200. Playback animasi dan pemeriksaan visual browser langsung belum tersedia pada sesi ini. Log: `storage/framework/testing/dress-motion-build.log`, `dress-motion-regression.log`, dan `dress-motion-updated-regression.log`.

## Motion seluruh master: gerak lebih cepat, kemunculan lebih bertahap (17 November 2026)

Permintaan terbaru berlaku pada **42 master yang terdaftar**, termasuk Warm Narrative dan Jardin Reverie yang sebelumnya memakai pengecualian. Referensi struktur: [Alyssa & Rayhan — Katsudoto](https://alyssarayhan.katsudoto.id/940751). Struktur cover, ornamen berlapis, tipografi, foto, video, dan tautannya dapat dibaca; timing, easing, dan playback referensi belum dapat diukur melalui browser pada sesi ini. Parameter berikut merupakan penerapan permintaan pengguna pada sistem Rimba.

- Gerak berulang aset memakai playback rate **1,5×**, terpisah dari durasi masuk. Perubahan rate tidak menggeser jam animasi, tidak diperkalikan ulang pada setiap pemeriksaan, dan tidak mempercepat pemutaran video atau musik. Hak dekorasi paket dan kontrol jeda tetap berlaku.
- Durasi kemunculan dinaikkan **25%** dari token template, dengan minimum **2.800 ms untuk teks/tautan**, **3.400 ms untuk foto/video**, dan **4.200 ms untuk ornamen**. Jeda dasar antar-aset minimal **240 ms**, mengikuti urutan stacking context dari belakang ke depan. Waktu tunggu satu batch dibatasi **4.800 ms** dengan awal tetap berbeda untuk setiap aset. Foto yang belum terlihat menunggu batch ketika masuk viewport, sehingga galeri Warisan yang panjang tidak membuat antrean puluhan detik.
- Judul dan nama pasangan pada H1/H2 dipisah menjadi unit huruf di pohon React melalui runtime JSX renderer; cover Blade memakai pemisahan hanya pada DOM miliknya. Wrapper kata menjaga susunan judul, elemen span/em yang sudah ada tetap dipertahankan, dan aria-label menyimpan bacaan nama/judul yang lengkap. Emoji dan aksen gabungan memakai segmentasi grapheme; tulisan Arab, Devanagari, dan Thai tetap berupa kata utuh agar penyambungan huruf terjaga.
- Kemunculan dimulai satu kali ketika adegan dan aset terlihat. Keluar viewport, tab tersembunyi, dialog, atau pemutaran video menjeda clock yang relevan; kembali tidak mengulang entrance. Fokus keyboard dan aktivasi kontrol menyelesaikan kemunculan kontrol beserta aset di dalamnya. Video yang sedang diputar langsung terlihat.
- Warm Narrative dan Jardin menyerahkan kemunculan aset ke sistem bersama, sementara posisi aset, parallax, gerak taman, dan perjalanan kamera tetap memakai pengendali khusus. Cover pembuka menggunakan kontrak urutan yang sama melalui entrypoint aplikasi. Gambar sumber dan rancangan tiap tema tidak diganti oleh perubahan motion ini.

Kode utama: `resources/invitations/_shared/lib/master-motion.mjs`, `master-motion-policy.mjs`, `motion-text.mjs`, `master-cover-motion.mjs`, `resources/js/renderer/renderer-jsx-runtime.mjs`, dan `public/assets/invitation-motion-policy.js`. Renderer berikutnya yang dibangun melalui pipeline yang sama otomatis memperoleh kontrak ini. Tidak ada dependensi baru atau perubahan data pelanggan.

Verifikasi: **912 tes regresi renderer/bridge lulus**; setelah penyempurnaan interaksi video dan pilihan gerak penuh, **30 tes fokus terbaru lulus**. **3 tes Laravel / 723 assertion** memeriksa integrasi semua master, cover asli dalam frame, serta pemisahan preview pelanggan/admin. Pemeriksaan TypeScript Jardin dan dependensi bersama melaporkan **17 berkas / 0 error**. Build Vite produksi berhasil; pengujian memakai React 19.2.4 dan Framer Motion 12.40.0 yang sudah terpasang. Review source independen memeriksa urutan layer, lifecycle, huruf gabungan, alias JSX, batas antrean galeri, dan pemisahan transform kamera. Playback browser, kelancaran frame pada perangkat fisik, dan kesamaan timing dengan referensi belum diverifikasi pada sesi ini.

Build akhir **42/42 master** selesai setelah perubahan source terakhir, termasuk dua distribusi source demo tambahan untuk Floral. Seluruh 42 bundle memuat runtime huruf terbaru. Preview Jardin Reverie, Warm Narrative, Noir Vow, Melayu, dan Prada Melati serta aset kebijakan motion mengembalikan HTTP 200. Log build: `storage/framework/testing/master-motion-final-build.log`; log regresi: `storage/framework/testing/master-motion-regression.log`.

## Preview katalog pada halaman tersendiri di tab baru (17 November 2026)

Gambar template dan tombol **Lihat Undangan** pada katalog membuka URL `/preview/{slug}` di tab baru melalui tautan native `target="_blank"` dan `rel="noopener"`. Katalog asal tetap berada pada kategori, halaman, dan posisi scroll terakhir. Keterangan katalog, ikon tautan, serta nama aksesibel memberi tahu bahwa preview dibuka di tab baru dalam bahasa Indonesia dan Inggris. Tautan ini tidak menimpa catatan posisi untuk navigasi kembali pada tab asal.

Halaman preview berfokus pada satu template dan memakai judul tab **Preview {nama template} — Rimba**. Sesuai pembaruan permintaan pada 17 November, navbar preview pelanggan beserta tautan kembali ke katalog dihapus pada renderer React dan native. Area undangan mengisi ruang halaman yang sebelumnya dipakai navbar; pengunjung dapat menutup tab preview untuk kembali ke katalog asal. Navigasi pengelolaan pada preview admin tetap tersedia. Frame ponsel, judul undangan publik, renderer master, hak paket Warisan, data pelanggan, dan dependensi tidak berubah.

Verifikasi penghapusan navbar: **11 kasus Laravel / 790 assertion lulus**, termasuk pemeriksaan semua master, reader native, frame preview, validasi, akses tema nonaktif, dan preview pengelolaan admin. Pint lulus. Preview Warm Narrative, Jardin Reverie, serta Noir Vow mengembalikan HTTP 200 dengan nol elemen navbar dan frame ponsel tetap tersedia. Tidak diperlukan build frontend baru karena perubahan menggunakan Blade dan controller.

Verifikasi: **16 tes JavaScript navigasi/motion katalog**, **4 kasus Laravel untuk alur preview baru**, Pint dan build Vite lulus. Pemeriksaan HTTP katalog Floral menemukan 16 tautan preview dengan target tab baru; halaman preview Warm Narrative mengembalikan HTTP 200 dengan judul template dan tautan kembali yang sesuai. Pemeriksaan ini memverifikasi respons HTML, belum interaksi browser langsung. Pemeriksaan Laravel yang lebih luas menghasilkan **38/41 lulus**; kegagalan terpisah adalah thumbnail Bleu Vow yang belum tersedia, ekspektasi lama `tema=senandung` pada pembungkus preview, dan ekspektasi aset dekorasi samping Soft Bloom. Dua kegagalan pertama sudah tercatat pada pemeriksaan sebelumnya; komponen dekorasi Soft Bloom tidak disentuh oleh perubahan navigasi ini.

## Perbaikan audit keamanan pra-launching (16 November 2026)

Perubahan kode berikut sudah diterapkan. Bukti pengujian dan keterbatasan lingkungan dicatat setelah verifikasi, tanpa mengubah data pelanggan atau kredensial yang sedang dipakai.

| Area | Perbaikan | Verifikasi |
| --- | --- | --- |
| Penghapusan foto | Form hapus memakai identitas stabil dari path file, dengan pemeriksaan pemilik dan transaksi terkunci. Perubahan urutan foto tidak memindahkan sasaran penghapusan. | Editor lama menghapus foto pertama dan kedua dengan benar; foto ketiga tetap ada; penghapusan ulang ditolak. |
| Hadiah tersembunyi | Rekening dan alamat pengiriman hadiah dikeluarkan dari konfigurasi/API publik ketika bagian hadiah disembunyikan. Isian tersimpan tetap tersedia untuk pemilik. | Respons publik dan editor diuji terpisah, termasuk pemeriksaan data tersimpan tidak berubah. |
| Tenggat RSVP | Kedua endpoint memeriksa batas tanggal di server dengan zona Asia/Jakarta, untuk paket yang memiliki fitur tersebut. Hari tenggat masih menerima RSVP; hari berikutnya ditolak. Reader menjelaskan formulir yang sudah ditutup. | Uji batas hari pada API/form web dan reader native/React. |
| CORS | CORS, aturan browser mengenai situs yang boleh membaca API, dibatasi ke origin yang dikonfigurasi tanpa wildcard dan tanpa kredensial lintas situs. | Origin asing tidak mendapat izin yang cocok; origin aplikasi tetap diterima. Pengaturan hosting masih perlu diuji. |
| Proxy RSVP Next.js | Body dibaca bertahap hingga maksimum 8.192 byte, termasuk permintaan tanpa Content-Length. Identitas pengunjung berupa HMAC, tanda tangan berkunci, agar batas lima permintaan per menit tidak menggabungkan semua pengunjung menjadi satu IP proxy. | Pengujian byte UTF-8, pembatalan stream, tanda tangan/body/waktu, konfigurasi tidak lengkap, serta batas dua pengunjung melalui satu proxy. |

Hasil uji ulang: **165 tes PHP / 2.011 assertion dan 8 tes proxy JavaScript lulus**. Pengujian PHP memakai SQLite di memori, storage palsu, email array, dan provider pembayaran palsu; tidak menggunakan database pelanggan. Build Vite produksi dan Pint untuk file PHP pada perbaikan ini lulus. Build memberi peringatan font/aset yang baru di-resolve saat runtime dan paket font opsional yang belum dipasang; tidak ada dependensi baru yang dipasang.

Suite menyeluruh belum lulus. Pemeriksaan PHP penuh menjalankan **880 tes**, dengan **12 kegagalan dan 1 error**. Salah satunya adalah assertion URL hapus foto lama pada `CustomerWorkspaceTest`; assertion tersebut sudah mengikuti identitas stabil dan lulus pada uji ulang. Kegagalan lainnya mencakup thumbnail katalog, tautan preview, testimoni, sampul/ornamen, preferensi animasi, dan assertion urutan origin pada header CSP. Kegagalan tersebut belum ditutup oleh perbaikan ini. Suite JavaScript penuh menjalankan **1.224 tes**, dengan **1.218 lulus dan 6 gagal**: dua assertion tampilan Warm Narrative, pemulihan proses server uji, satu skenario motion Sage, preferensi motion Olive, dan assertion motion Ivory. Uji stream UTF-8 tambahan lulus sesudah pemeriksaan penuh itu. Tidak ada tes gagal yang dihapus atau dilewati.

File perubahan aplikasi: `app/Http/Controllers/InvitationController.php`, `app/Http/Requests/StoreGuestResponseRequest.php`, `app/Models/Invitation.php`, `app/Providers/AppServiceProvider.php`, `app/Services/InvitationThemeConfig.php`, `app/Services/RsvpVisitor.php`, `config/cors.php`, `config/services.php`, `routes/web.php`, `resources/views/editor.blade.php`, `resources/views/invitation.blade.php`, `resources/views/react-invitation.blade.php`, `resources/invitations/_shared/lib/laravel-invitation.mjs`, dan `.env.example`. Pengujian terkait: `PrelaunchSecurityTest`, `EditorSecurityTest`, `UploadAndLinkSecurityTest`, `CustomerWorkspaceTest`, serta `tests/rsvp-proxy.test.mjs`. Catatan implementasi, draf kebijakan, dan batas tinjauan disimpan di README ini.

### Konfigurasi saat memasang perubahan

- Laravel yang melayani renderer bundle secara langsung tidak memerlukan kunci proxy baru. `RIMBA_CORS_ORIGINS` boleh kosong agar memakai origin `APP_URL`; jika perlu beberapa situs browser, isi origin lengkap yang disetujui, dipisahkan koma, tanpa path atau wildcard.
- Hanya bila memakai server Next.js terpisah: pasang `RIMBA_RSVP_PROXY_KEY` yang sama dan acak, minimal 32 karakter, di Laravel dan Next.js melalui penyimpanan environment privat. Jangan gunakan prefix `NEXT_PUBLIC_`, jangan commit nilainya, dan jangan menempelkan nilainya ke laporan/chat. Nilai contoh sengaja kosong.
- Pada Next.js, isi `RIMBA_RSVP_CLIENT_IP_HEADER` dengan `cf-connecting-ip` atau `x-real-ip` sesuai infrastruktur yang benar-benar digunakan. Proxy tepercaya harus **menimpa** header tersebut; akses langsung ke server asal harus dibatasi. Jangan mempercayai header dari klien. Konfigurasi yang belum lengkap akan menolak pengiriman dengan 503.
- Jam server Laravel dan Next.js harus tersinkron karena tanda tangan berlaku 60 detik. Restart server Next.js setelah mengubah environment. Bangun ulang cache konfigurasi Laravel pada proses deployment setelah environment diisi; jangan menyalin konfigurasi lokal ke produksi.
- Referensi resmi: [CORS Laravel 13](https://laravel.com/docs/13.x/routing#cors-cross-origin-resource-sharing), [deployment Laravel 13](https://laravel.com/docs/13.x/deployment#optimization), [HMAC Web Crypto Node.js](https://nodejs.org/api/webcrypto.html#cryptosubtlesignalgorithm-key-data).

### Draf kebijakan privasi dan retensi, belum untuk dipublikasikan

Arahan pemilik: masa layanan bergantung pada paket yang tersedia. Acuan teknis adalah snapshot paket pada pesanan dan `first_published_at`/`expires_at`, bukan harga atau durasi paket yang diubah sesudah pembelian. Masa aktif berjalan sejak publikasi pertama, termasuk ketika undangan dijadikan draf. Paket dengan durasi kosong tidak memiliki tanggal kedaluwarsa layanan. Angka awal dari seeder pada bagian Paket di bawah dapat berbeda dari penawaran yang ditetapkan admin.

| Data | Penggunaan dan keadaan implementasi | Ketentuan yang masih harus diputuskan |
| --- | --- | --- |
| Isi undangan, foto, dan RSVP | Disimpan untuk layanan selama masa aktif paket. Undangan yang kedaluwarsa tidak dapat dibuka publik; data tersimpan belum dihapus otomatis. | Masa simpan setelah paket berakhir `[...]`, penanganan paket tanpa kedaluwarsa `[...]`, serta prosedur hapus file/RSVP/cadangan `[...]`. |
| Akun pelanggan dan kontak | Dipakai untuk login, pengelolaan pesanan, dan komunikasi. Berakhirnya paket belum menghapus akun. | Batas akun tidak aktif `[...]`, verifikasi permintaan dan proses penghapusan akun `[...]`. |
| Bukti transfer dan pesanan | Bukti disimpan privat untuk pemeriksaan pembayaran oleh admin. Masa aktif undangan tidak otomatis menentukan kebutuhan penyimpanan bukti transaksi. | Masa simpan bukti transaksi `[...]`, dasar kebutuhan dan jadwal penghapusan `[...]`. |
| Log dan cadangan | Retensi log/backup nyata bergantung pada konfigurasi lingkungan yang dipasang. Backup dan pemulihan produksi belum dibuktikan. | Retensi cadangan `[...]`, cara menerapkan penghapusan pada cadangan `[...]`, dan bukti uji pemulihan `[...]`. |

Kontak resmi untuk permintaan privasi/penghapusan: `[...]`. Penanggung jawab: `[...]`. Kebijakan yang dipublikasikan harus menjelaskan data yang dikumpulkan, tujuan, penerima layanan yang benar-benar dipakai, hak akses, masa simpan, dan cara meminta penghapusan sesuai proses yang sudah berjalan. Jangan menjanjikan penghapusan otomatis yang belum tersedia. Tidak ada pembersihan data pelanggan dalam perbaikan ini.

### Verifikasi produksi yang masih terbuka

Domain atau staging yang dapat diuji belum tersedia; jawaban `cek-keamanan-website-rimba` belum membuktikan alamat deployment. HTTPS, header/cookie/CORS pada proxy nyata, pembatasan file publik, izin dan jaringan database, pemulihan backup, pemantauan/peringatan, serta konfigurasi penyedia login/pembayaran masih memerlukan bukti lingkungan. Riwayat Git belum memiliki commit untuk pemeriksaan historis menyeluruh. Percobaan terbaru `composer audit --locked` dan `npm audit` gagal menjangkau registry resmi meskipun lockfile sekarang tersedia; audit dependensi harus diulang pada lingkungan dengan akses jaringan. Referensi perintah: [Composer audit](https://getcomposer.org/doc/03-cli.md#audit) dan [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/). Kebijakan privasi serta proses retensi/penghapusan di atas masih berupa draf. Temuan tersebut belum dinyatakan selesai atau diterima risikonya.

Tinjauan ini berdasarkan kode yang dibaca dan pengujian lokal terisolasi. Bagian yang tidak diberikan atau tidak dapat diakses belum dinilai; ini bukan pentest profesional dan belum membuktikan kesiapan produksi.

## Jardin Reverie: gerbang dan motion per aset (16 November 2026)

Mengikuti `ACUAN_UNDANGAN_DIGITAL_DAN_MOTION.md`, bunga masuk berurutan dari lapisan belakang ke depan dengan durasi ornamen 3.600 ms dan jeda 180 ms per aset. Setiap adegan memiliki pemicu bersama; bagian mempelai dan kisah yang panjang memakai adegan per foto/artikel. Ayunan dimulai dari posisi netral, memiliki periode berbeda per tanaman, dan berlanjut selama adegan terlihat. Lapisan bunga memakai kedalaman scroll berbeda; teks dan kontrol tetap diam saat dibaca. Kupu-kupu tampak samping bertengger, sementara kupu-kupu dengan sayap terpisah memiliki gerak terbang dan kepakan.

Cover memakai gerbang dua daun dengan engsel pada sisi luar. Tap membuka gerbang selama 1.400 ms; cover undangan mulai ditampilkan pada 600 ms dan pembuka dilepas pada 1.450 ms. Alur tetap pembuka → cover undangan → isi yang dapat digulir. Reduced motion serta pengaturan animasi nonaktif memakai perpindahan singkat tanpa perjalanan pintu. Gerak masuk tidak diulang ketika section dikunjungi kembali; jeda di luar layar, tab tersembunyi, video, dialog, dan kontrol dekorasi mempertahankan keadaan animasi. Pemeriksaan posisi melalui scroll melengkapi IntersectionObserver agar ornamen tidak tertahan pada batas viewport.

Dua aset orisinal dirender dengan **image_gen bawaan**: `jardin-gate-left-v1.webp` (720 × 1440, alpha; daun kanan mencerminkan aset yang sama melalui CSS) dan `jardin-garden-depth-v4.webp` (1000 × 1500). Latar baru hanya berisi taman jauh dan arsitektur, sehingga bunga foreground berasal dari cutout yang dapat digerakkan sendiri. PNG sumber disimpan dalam `resources/invitations/themes/floral/jardin-reverie-scroll/assets/generated`, WebP dalam `public/images` pada master yang sama. Prompt lengkap, dimensi, ukuran, asal, dan checksum dicatat pada `assets/generation-prompts.json` dan `assets.manifest.json`. Seluruh aset didistribusikan lokal bersama renderer untuk hosting.

Validasi: **75 tes JavaScript lulus**, **15 tes Laravel / 380 assertion lulus** (Jardin dan regresi Clair Obscur), **17 berkas TypeScript / 0 error**, Pint dan build renderer berhasil. Preview lokal memuat kedua daun gerbang serta latar baru; preview, renderer, stylesheet pembuka, bridge, dan dua WebP baru mengembalikan HTTP 200. Review source independen memeriksa aktivasi adegan, clock yang dipertahankan, jeda, kunjungan ulang, handoff cover, serta pemisahan poros engsel dari pencerminan gambar.

Referensi struktur: [Vino & Ivelle — Katsudoto](https://vinoandivelle.katsudoto.id/133695). Timing dan gerak referensi belum dapat diamati melalui browser pada sesi ini; koreografi diterapkan berdasarkan panduan pengguna dan pemeriksaan source, bukan klaim salinan motion yang terukur. Pemeriksaan alpha gerbang pada latar ivory menunjukkan tepi bersih. Verifikasi browser bergerak dan perangkat fisik masih diperlukan untuk menilai komposisi serta rasa transisinya.

## Jardin Reverie: cover taman dan alur section yang menyatu (14 November 2026)

Revisi ketiga memperbarui komposisi cover native dan hero renderer. Latar taman conservatory baru memiliki ruang terang untuk nama; bunga menggantung berada di atas, mawar merambat di sisi, dan peony/delphinium menjadi lapisan depan. Arch tambahan dilepas agar tidak bertumpuk dengan arsitektur pada latar. Nama, tanggal, tamu, tombol pembuka, serta foto cover pelanggan tetap menggunakan data yang dapat diedit.

**Tujuh aset baru dirender satu per satu menggunakan image_gen bawaan:** `jardin-garden-v3` (1000 × 1500), `jardin-climbing-rose-v3`, `jardin-hanging-blossom-v3`, `jardin-delphinium-v3` (masing-masing 600 × 900), `jardin-peony-v3` (760 × 507), `jardin-butterfly-gold-wing-v3` dan `jardin-butterfly-side-v3` (masing-masing 420 × 420). Keenam cutout mempertahankan transparansi; latar taman opaque. PNG sumber berada di folder master `assets/generated`, WebP di `public/images`, dan prompt/provenance/checksum pada `assets/generation-prompts.json` serta `assets.manifest.json`. Sayap champagne menggunakan tubuh terpisah yang sudah tersedia. Thumbnail master `public/catalog-preview.jpg` diperbarui menjadi hasil taman baru berukuran 1080 × 1350.

Isi menggunakan kombinasi bunga yang berbeda untuk salam, mempelai, tiap bab kisah, acara dan penutup. Potret serta bab kisah mempunyai kelompok dekorasi lokal, sehingga geraknya dimulai dekat konten yang sedang dibaca. Batas warna section kembali menyatu ke dasar ivory melalui blend 130 px; urutan section yang diubah pelanggan tetap mempunyai batas warna yang konsisten. Entrance disusun judul 0 ms, foto 140 ms dan isi 260 ms. Komposisi kecil pada layar sampai 350 px tidak lagi ditimpa ukuran generik semua ornamen.

Parallax dekorasi maksimal ±10 px mengikuti scroll native melalui listener pasif dan satu requestAnimationFrame. Pengukuran dilakukan sebelum perubahan transform pada wrapper khusus; teks, kontrol, formulir, posisi pengamatan dan animasi ayunan tetap terpisah. Gerak memperhatikan viewport, pembuka, pilihan jeda, video/dialog, tab tersembunyi, Reduced Motion serta hak paket. Listener, frame tertunda dan transform dibersihkan saat unmount. Tidak ada perubahan dependency, engine scroll bersama atau database.

Validasi akhir: **17 tes JavaScript**, typecheck **17 berkas tanpa error**, **15 tes Laravel / 371 assertion** (Jardin dan regresi Clair Obscur), Pint serta build renderer berhasil. Preview, renderer, stylesheet pembuka dan ketujuh aset baru merespons HTTP 200. Review source memeriksa lifecycle, layering, ukuran aset, poros sayap dan interaksi; tampilan/gerakan aktual belum diamati melalui browser pada sesi ini.

## Jardin Reverie: aset motion terpisah dan masuk bergiliran (14 November 2026)

Revisi motion setelah evaluasi preview: buket gabungan sebelumnya banyak terpotong di tepi dan hanya berayun sebagai satu bidang. Lima aset transparan baru dirender **satu per satu dengan image_gen bawaan**: `jardin-foliage-v2`, `jardin-rose-v2`, `jardin-hydrangea-v2`, `jardin-butterfly-wing-v2`, serta `jardin-butterfly-body-v2`. PNG sumber berada di folder master `assets/generated`, hasil WebP di `public/images`, dan seluruh prompt/checksum dicatat pada `assets/generation-prompts.json` serta `assets.manifest.json`. Tiga tanaman berukuran 600 × 900, sayap 420 × 420, tubuh 240 × 480; total WebP tambahan 354.766 byte dengan alpha dipertahankan.

Cover native dan isi undangan membentuk komposisi bertahap: dedaunan mulai pada 0 ms, mawar 220 ms, hydrangea 440 ms, kupu-kupu 700 ms. Gerak masuk berlangsung 1,6–2,2 detik. Setiap tanaman memiliki lapisan posisi, entrance dan ayunan sendiri sehingga transform tidak saling menimpa. Dedaunan berporos pada cabang atas; bunga pada tangkai bawah. Kupu-kupu mempunyai dua sayap yang dikepakkan pada pangkalnya serta tubuh terpisah, dengan lintasan singkat di antara gerakan hinggap. Nama dan tombol pembuka langsung tersedia.

Observer memperhatikan posisi kelompok dekorasi sendiri. Bunga pada bagian bawah section panjang mulai masuk saat mencapai viewport, setelah cover dibuka. Animasi tidak diulang ketika kembali ke section; gerak dijeda ketika keluar layar, tab tersembunyi, video/dialog aktif, atau pengguna menjedakan dekorasi. Pilihan jeda dari cover diteruskan ke isi; pengaktifan ulang di editor hanya mengganti status tersebut pada perubahan eksplisit nonaktif ke aktif dalam preview privat. Teks dan kontrol ditempatkan di atas lapisan dekorasi. Reduced Motion serta hak animasi/dekorasi paket tetap dihormati. Perubahan dibatasi pada Jardin Reverie; tidak ada dependency atau migrasi database baru.

Validasi revisi: **15 tes JavaScript lulus**, typecheck **17 berkas tanpa error**, **15 tes Laravel / 356 assertion lulus** (Jardin dan regresi Clair Obscur), Pint dan build renderer berhasil. Preview, stylesheet pembuka serta lima aset tambahan merespons HTTP 200. Review source mencakup urutan gerak, izin paket, lifecycle, viewport, pause dan layering; tampilan/animasi aktual belum diamati melalui browser pada sesi ini.

## Jardin Reverie: master floral taman berlapis (14 November 2026)

Master baru `jardin-reverie-scroll` tersedia di kategori **Floral**. [Buka preview Warisan](http://127.0.0.1:8000/preview/jardin-reverie-scroll?to=Nama+Tamu). Sumber master, aset, konfigurasi, dan stylesheet pembuka berada di `resources/invitations/themes/floral/jardin-reverie-scroll`; distribusi renderer berada di `public/assets/renderers/jardin-reverie-scroll`. Semua aset template dikemas lokal untuk hosting dan tidak bergantung pada folder `digitalrimba`.

Referensi yang diperiksa: [Vino & Ivelle](https://vinoandivelle.katsudoto.id/133695). Struktur halaman terbaca: pembuka personal, pasangan, kisah, galeri/video, acara, dresscode, rundown, hadiah, ucapan dan penutup. Tautan frame/ornamen menunjukkan pemisahan lapisan dekoratif. Gambar CDN serta gerak aktual referensi belum berhasil dimuat; warna, komposisi dan durasi Jardin merupakan interpretasi orisinal Rimba, bukan hasil pengukuran animasi referensi. Fitur eksternal referensi seperti filter Instagram tidak dibuat menjadi tombol tanpa fungsi.

Empat ilustrasi baru dibuat menggunakan **image_gen bawaan**: latar taman watercolor, lengkung batu berhias bunga, buket transparan, dan kelopak mawar transparan. PNG sumber tersimpan di `assets/generated`, hasil WebP di `public/images`, serta prompt lengkap di `assets/generation-prompts.json`. `assets.manifest.json` mencatat sumber, ukuran, alpha dan checksum. Lima foto contoh berasal dari aset orisinal Rimba yang sudah tersedia; foto tersebut hanya digunakan untuk demonstrasi katalog. Thumbnail memakai ukuran 1080 × 1350. Palet ivory, hijau lumut, biru lembut dan blush dipadukan dengan Playfair Display SC serta Mazzard.

Pembuka Laravel dan cover renderer memakai ilustrasi yang sama dengan ruang terang untuk nama dan informasi tamu. Isi mengikuti scroll vertikal, 14 section, foto mempelai berbingkai lengkung, kisah berselang, kalender acara, swatch dresscode, galeri thumbnail dengan lightbox, video, RSVP/ucapan, hadiah, rundown, keluarga dan penutup berlogo R. Rasio foto utama galeri dan wadahnya disamakan menjadi 4:5 agar tidak menyisakan bidang kosong.

Entrance section berlangsung sekali dengan gerak dan durasi berbeda untuk nama, teks, foto dan kisah. Buket berayun perlahan dan kelopak jatuh sebagai lapisan terpisah; area teks serta kontrol tidak ikut berayun. Animasi memperhatikan Reduced Motion, pembukaan undangan, tab tersembunyi, video dan dialog galeri. Dekorasi berulang memiliki kontrol jeda. Galeri mendukung thumbnail geser, keyboard dan pembesaran foto; kontrol formulir tetap langsung dapat digunakan.

Integrasi mencakup katalog, admin, editor per section, preview tersimpan/live, publikasi serta RSVP. Hak fitur tetap mengikuti snapshot paket pelanggan, termasuk saat konfigurasi dimanipulasi. Pengisian video menggunakan alur YouTube yang sudah ada; foto kosong pelanggan tidak diisi otomatis dengan foto contoh. Registrasi database dilakukan hanya melalui `php artisan rimba:themes-sync --theme=jardin-reverie-scroll --no-interaction`: satu desain ditambahkan, tanpa mengubah atau menghidupkan kembali desain lama.

Validasi: **12 tes Laravel / 323 assertion lulus**, mencakup Jardin dan regresi Clair Obscur; **8 tes renderer JavaScript lulus**, typecheck **17 berkas TypeScript tanpa error**, Pint dan build renderer berhasil. Preview serta halaman katalog Floral merespons HTTP 200. Pemeriksaan ini belum mencakup pengamatan visual/animasi langsung melalui browser pada sesi ini.

## Ulasan pelanggan dan moderasi admin (14 November 2026)

Pelanggan memberi ulasan melalui **Dashboard → Ulasan Anda → Berikan Ulasan** setelah pembayaran nyata lunas dan undangan pertama kali diterbitkan. Formulir berisi nama tampil, penilaian 1–5 bintang, pengalaman 10–1000 karakter, dan persetujuan publikasi. Satu akun memiliki satu ulasan; mengubahnya mengembalikan status menjadi menunggu persetujuan.

Admin membuka **Ulasan Pelanggan** (`/admin/reviews`) untuk memfilter, membaca, menyetujui, atau menyembunyikan ulasan. Admin tidak mengisi maupun mengubah nama, teks, atau bintang pelanggan. Tautan lama `/admin/content?bagian=reviews` mengarah ke moderasi. Versi ulasan diperiksa saat keputusan disimpan agar perubahan pelanggan yang belum dibaca tidak terpublikasi.

Beranda menampilkan maksimal 10 ulasan pelanggan yang disetujui terakhir dan masih memenuhi syarat akun/pembayaran. Ulasan dari pesanan demo atau yang dikembalikan tidak ditampilkan. Ulasan manual lama pada pengaturan beranda tetap tersimpan, tetapi tidak dipublikasikan sebagai ulasan pelanggan. Jalankan migrasi `2026_11_14_105425_create_customer_reviews_table.php` saat deployment.

## Beranda mobile: foto terpusat dan animasi section lebih lembut (14 November 2026)

Foto hero pada lebar sampai 1023 px memakai posisi dan titik asal zoom di tengah, menggantikan posisi horizontal 82%. Foto admin yang menampilkan tangan bergandengan tetap menjadi sumber gambar; berkas foto tidak diubah. Zoom pembuka diperkecil menjadi 1,8% agar komposisi tetap stabil pada layar kecil. Judul ponsel dan tablet ditempatkan di bagian bawah supaya tidak menutup tangan.

Animasi beranda berjalan sekali per kunjungan: judul 1,4 detik, isi 1,52 detik dan ulasan 1,64 detik, memakai easing yang konsisten serta stagger maksimal 160 ms. Section yang telah dibaca tidak di-reset saat keluar viewport. Katalog memakai entrance gambar 1,5 detik dan teks 1,2 detik; tombol aksi tetap statis, sedangkan filter memiliki entrance 240 ms. Fokus pada kontrol, navigasi keyboard, Reduced Motion dan pemulihan riwayat langsung membebaskan konten dari gerak.

Validasi: 20 tes JavaScript motion/navigasi, 10 tes foto beranda Laravel dan build Vite berhasil. Chrome pada lebar 320/390/768/1440 px serta Reduced Motion memverifikasi posisi foto, entrance sekali per section, katalog dan navigasi keyboard tanpa error JavaScript atau overflow horizontal. Pengujian katalog Laravel yang lebih luas menghasilkan 29/31 lulus: dua kegagalan terpisah terkait thumbnail Bleu Vow yang belum tersedia dan ekspektasi lama `tema=senandung` pada pembungkus preview; respons PHP tersebut tidak diubah oleh pekerjaan CSS/JavaScript ini.

## Clair Obscur: keterbacaan teks cover dalam frame preview (14 November 2026)

Audit stylesheet dari halaman preview menemukan bahwa `invitation-preview-phone.css`, yang dimuat setelah stylesheet tema, memakai selector lebih spesifik dan mengganti scrim gelap Clair dengan gradasi ivory. Teks terang akibatnya menyatu dengan latar. Selector override khusus Clair kini menjaga lapisan gelap tetap berlaku di frame handphone; stylesheet bersama dan tema lain tidak diubah. Scrim lebih kuat pada area nama/tanggal dan informasi tamu, dengan bagian tengah lebih ringan untuk mempertahankan foto. Bayangan teks halus membantu memisahkan huruf dari detail foto; tombol dan tampilan tanpa foto tidak memakai bayangan tersebut.

Animasi nama/judul/tanggal tetap bergerak perlahan, tetapi teks memakai opacity penuh sejak frame pertama. Warna, font, aset dan tata letak foto penuh dipertahankan. Dua tes regresi mereproduksi kegagalan sebelum perbaikan: prioritas overlay terhadap CSS frame dan opacity teks pada awal animasi. Keduanya kini lulus bersama tes renderer dan kontrak layout preview: **28 tes lulus**; build distribusi Clair berhasil. Penghitungan warna pada stop terlemah scrim bagian atas menghasilkan kontras **6,51:1** terhadap teks `#FCFCFA` untuk foto putih, tanpa menghitung bantuan bayangan. Angka ini bukan audit seluruh piksel layar atau seluruh website. Tampilan akhir belum diperiksa langsung melalui browser sesi ini.

## Clair Obscur: pembuka dan hero foto penuh (14 November 2026)

Revisi lanjutan setelah evaluasi cover: bidang gelap di belakang nama dan panel tamu terang dilepas. Pembuka Laravel serta hero renderer kini memakai satu foto monokrom penuh, dengan nama dan tanggal di ruang kosong atas foto; informasi tamu berada di bawah. Lapisan gelap transparan bertahap menjaga keterbacaan tanpa memisahkan foto menjadi beberapa panel. Posisi foto, ukuran nama, jarak dan warna kedua tampilan diselaraskan; tombol Buka Undangan tetap menjadi tindakan utama, kemudian hero menyediakan petunjuk gulir. Tata letak dapat bertambah tinggi untuk nama panjang, menggunakan safe area bawah, dan menampilkan warna tema ketika foto tidak diisi. Font, aset foto, galeri, dresscode, hak paket dan pengisian dashboard dipertahankan.

Nama/judul/tanggal bergerak sebagai satu kelompok selama 3,8 detik; zoom foto diperkecil menjadi 3,5% selama 4,4 detik, dengan teks/foto mencapai opacity penuh pada 32% durasi. Tombol tidak mengikuti entrance dan umpan balik warnanya 160 ms. Reduced Motion, jeda saat tersembunyi serta aturan observer sebelumnya tetap berlaku. Perubahan dibatasi pada komponen cover, CSS Clair dan stylesheet pembukanya; tidak ada dependency atau perubahan database.

Validasi: **23 tes renderer** dan **6 tes integrasi Laravel / 157 assertion lulus**, typecheck **16 file tanpa error**, serta build renderer berhasil. Pemeriksaan visual langsung di browser belum tersedia pada sesi ini. [Preview Clair Obscur](http://127.0.0.1:8000/preview/clair-obscur-scroll?to=Nama+Tamu).

## Clair Obscur: cover fotografis, dresscode dan galeri thumbnail (14 November 2026)

Cover pembuka Laravel dan cover renderer memakai komposisi kartu fotografis yang sama: foto monokrom, nama/tanggal pada bidang gelap yang menjaga keterbacaan, serta panel tamu berwarna terang di bawah. Cover tanpa foto tidak membuat area foto kosong. Palet, Playfair Display SC, Mazzard dan kelima foto asli dipertahankan; checksum gambar tidak berubah. Tidak ada dependency atau perubahan database baru.

Dresscode kini mempunyai tema/deskripsi dari editor, sampel kain dua kolom, penanda pilihan aktif dan bagian Mohon hindari. HEX tiga/enam digit serta nama warna duplikat didukung. Referensi warna tidak valid mempertahankan nama tanpa memuat CSS URL; pilihan lama menghilang saat palet berubah dan isian kosong tidak menghasilkan panel kosong. Strip foto pernikahan sebagai contoh busana dilepas agar tidak membingungkan tamu.

Galeri mengikuti **wireframe kategori minimalis yang sudah diberikan**: satu foto utama 3:2 dan **empat thumbnail per area tampilan**. Thumbnail dapat digeser; dua/tiga foto mengisi lebar strip, sedangkan satu foto tidak membuat strip duplikat. Memilih thumbnail langsung memperbarui foto utama, dan mengetuk foto utama membuka lightbox pada indeks yang benar. Galeri panjang menyediakan sebelumnya/berikutnya; lightbox mendukung tombol, swipe dan keyboard. Thumbnail memakai tab/tabpanel, fokus roving, panah/Home/End serta scroll instan untuk keyboard. Semua foto tetap tersedia tanpa batas tambahan; jika pilihan dihapus dari editor, foto utama kembali ke foto pertama.

Observer motion khusus Clair membedakan teks, judul, nama, foto, kisah, galeri dan kain. Durasi utamanya 3,2–4,4 detik, dengan kain 2,8 detik; foto berkembang melalui zoom ringan di dalam bingkai dan cerita bergeser bergantian. Hanya transform/opacity yang dianimasikan. Entrance menunggu pembuka serta dua frame paint, memeriksa posisi nyata, berjalan sekali, dan dijeda saat tab tersembunyi, video atau lightbox aktif. Fokus keyboard menampilkan visual langsung; Reduced Motion/animasi nonaktif membiarkan isi segera terbaca. Kontrol, formulir, ancestor dialog dan logo tetap diam. Pemilihan thumbnail/kain tidak memulai ulang entrance. Observer, listener, dataset dan frame terjadwal dibersihkan saat unmount; video melepas jeda juga saat emptied. Hak paket tetap mengikuti konfigurasi yang ada.

Validasi: **23 tes renderer** dan **6 tes integrasi Laravel / 157 assertion lulus**; typecheck **16 file tanpa error** serta build berhasil. Pengujian meliputi Warisan, hak paket, edit/publish/RSVP, upload, data berbahaya, galeri 53 foto, indeks lightbox, pemilihan/fokus keyboard, warna tidak valid, motion lifecycle dan cleanup. Preview, iframe, cover statis dan stylesheet pembuka merespons HTTP 200; JS/CSS distribusi memuat komposisi baru. Arah visual dicatat dalam `.taste-skill/clair-obscur/direction.json`. Tampilan/gerak akhir belum diperiksa langsung di browser karena tool browser tidak tersedia. [Buka preview Clair Obscur](http://127.0.0.1:8000/preview/clair-obscur-scroll?to=Nama+Tamu).


## Nusa Pranaya: busana tenun, garis rundown dan logo footer (14 November 2026)

Dress code memakai kartu bermotif tenun dengan warna cocoa, olive dan pasir dari konfigurasi pelanggan. Sampel kain memiliki tekstur anyaman, label warna, penanda pilihan aktif dan keterangan Mohon hindari terpisah. Warna HEX tiga/enam digit serta nama duplikat didukung; nilai warna yang tidak valid mempertahankan namanya tanpa dijalankan sebagai CSS. Palet dan form tetap bisa digunakan langsung.

Garis rundown menggunakan satu path SVG yang tergambar selama 4,8 detik dari pusat penanda pertama sampai terakhir. Geometri mengikuti tinggi teks, perubahan ukuran layar dan font siap; satu acara atau daftar keluarga saja tidak menghasilkan garis kosong. Garis tidak diputar ulang ketika kembali ke section. Reduced Motion, pengaturan animasi nonaktif dan navigasi keyboard langsung menampilkan garis utuh.

Footer menampilkan monogram R asli melalui komponen branding bersama. `public/icon.png` kini ikut dikemas di master dan renderer Nusa Pranaya; ukuran dan checksum dicatat dalam `assets.manifest.json`. Validasi: 29 tes renderer, 5 tes Laravel, TypeScript 29 file tanpa error dan build renderer. Chrome pada lebar 320/390/1440 px dan Reduced Motion berhasil tanpa error JavaScript atau overflow horizontal; garis tetap tepat setelah teks diperpanjang, pilihan warna bekerja dan aset logo merespons HTTP 200.

## Jardin Soleil: taman bunga, kelopak jatuh dan garis tergambar (14 November 2026)

Lima aset baru dirender melalui imagegen dan dikemas sebagai WebP transparan di `resources/invitations/themes/floral/jardin-soleil/public/images/garden-v2`: kanopi mawar coral/butter, rangkaian sudut, buket kecil, serta kelopak coral dan butter. Prompt lengkap, ukuran dan checksum tersimpan di `assets.manifest.json`. Cover, hero, heading, tanda kasih dan tepi section memakai rangkaian baru; thumbnail katalog mengikuti cover terbaru.

Lima kelopak jatuh perlahan selama 23–35 detik, sementara rangkaian bunga berayun ringan. Motion berhenti saat pembuka tertutup, dekorasi keluar layar, tab tersembunyi, lightbox terbuka, video diputar atau tombol jeda ditekan. Reduced Motion dan animasi nonaktif menampilkan isi statis. Pita sambutan, ornamen lengkung, segel dan kurva rundown menggunakan mask SVG dengan panjang ternormalisasi: garis tergambar dari awal hingga utuh selama 3,4–6 detik, sekali saat terlihat. Pola putus-putus rundown dipertahankan; pembatas lurus tetap statis. Navigasi keyboard langsung menampilkan garis utuh tanpa menunggu animasi.

Dress code memakai kartu inspirasi busana dengan buket, sampel kain dua kolom, label warna yang terbaca, pilihan aktif dan keterangan Mohon hindari. Data editor, warna HEX tiga/enam digit dan nama warna duplikat tetap didukung; warna tidak valid mempertahankan nama tanpa dimasukkan sebagai CSS. Hak paket serta seluruh isi pelanggan tetap mengikuti konfigurasi master.

Validasi: 16 tes renderer, 5 tes Laravel, TypeScript 16 file tanpa error, Pint dan build renderer. Pemeriksaan Chrome 320/390/1440 px dan Reduced Motion berhasil tanpa error JavaScript atau overflow horizontal, termasuk lightbox, pilihan warna, jeda dekorasi, pemutaran video dan animasi garis.

## Fleur de Givre: bunga tambahan dan kelopak jatuh Warisan (14 November 2026)

Empat aset baru dibuat dengan **image_gen bawaan**, dalam palet biru es, ivory dan eucalyptus keperakan. PNG asli dipertahankan pada sumber tema `resources/invitations/themes/floral/fleur-de-givre/`; WebP transparan berikut dikemas dalam `public/images/` milik tema dan disalin oleh build ke `/assets/renderers/fleur-de-givre/images/`:

| Aset WebP | Ukuran | Penempatan |
| --- | --- | --- |
| `givre-ivory-posy-v3.webp` | 700 × 700 / 190 KB | Rangkaian anggrek/mawar ivory pada dresscode dan penutup |
| `givre-floral-garland-v3.webp` | 1200 × 400 / 180 KB | Karangan memanjang setelah sambutan dan sebelum profil mempelai |
| `givre-ivory-petal-v3.webp` | 128 × 128 / 4,2 KB | Sprite kelopak ivory untuk animasi jatuh |
| `givre-blue-petal-v3.webp` | 128 × 128 / 4,1 KB | Sprite kelopak hydrangea biru es untuk animasi jatuh |

`build-flowers.mjs` mereproduksi optimasi WebP dari PNG asli. Prompt lengkap setiap aset, ukuran, alpha, hash PNG/WebP serta arah visual dicatat dalam `assets.manifest.json`, `visualRevision: 3`. Aset cover v2, foto pelanggan, font, palet dan data editor dipertahankan. Gambar tambahan masuk melalui profil entrance visual yang sudah ada, tanpa menganimasikan form atau tombol.

**12 kelopak asli**, dengan ukuran, arah ayunan, putaran dan fase berbeda, jatuh perlahan selama **15–22 detik per lintasan**. Lapisan `FallingPetals` berada di viewport frame undangan, di luar dokumen yang digulir, dengan pointer-events nonaktif dan aria-hidden. Gerak menggunakan transform/opacity; jumlah sprite deterministik agar tidak melompat saat render. Efek tersedia ketika hak `customStyle` Warisan aktif serta pengaturan animasi/dekorasi mengizinkan. Paket bawah atau dekorasi/animasi nonaktif tidak merender sprite maupun kontrolnya.

Kelopak menunggu handoff pembuka dan observasi viewport, lalu dijeda ketika undangan tidak terlihat, tab tersembunyi, video diputar, lightbox dibuka atau bridge ambient dimatikan. Reduced Motion menyembunyikan lapisan dan melepas observer aktif; pemulihan menunggu observasi viewport baru. Ikon daun kecil di bawah kiri menjeda/melanjutkan kelopak dan ayunan bunga saja, dengan label ID/EN dan aria-pressed, tanpa memutar ulang atau menonaktifkan entrance section. Observer, listener, frame terjadwal dan dataset dibersihkan ketika renderer dibongkar.

Validasi: **26 tes renderer** dan **5 tes integrasi Laravel / 99 assertion lulus**; typecheck **16 file tanpa error** dan build Fleur de Givre berhasil. Tes mencakup guard hak paket, kontrol jeda, viewport, bridge ambient, perubahan Reduced Motion, cleanup, transparansi dan hash sumber/delivery, serta batas sprite 128 px. Preview, iframe dan keempat aset merespons HTTP 200 dengan hash sesuai sumber; JS/CSS distribusi memuat gambar dan keyframe baru. Aset render diperiksa sebagai gambar lokal; tampilan dan gerak akhir belum diperiksa langsung di browser karena tool browser tidak tersedia. [Buka preview Fleur de Givre](http://127.0.0.1:8000/preview/fleur-de-givre?to=Nama+Tamu).

## Perle Azure: posisi bunga pada cover dan foto mempelai (14 November 2026)

Karangan bunga menggunakan proporsi asli **800 × 731**, menggantikan atribut 800 × 1000 dan kotak 4:5 yang membuat penempatannya melenceng. Cover pembuka Laravel dan bingkai foto renderer kini memakai jangkar bawah kiri yang sama: lebar 68% dari bingkai, sedikit keluar di sisi kiri/bawah dan rotasi statis −8°. Pada foto mempelai kedua, rangkaian dicerminkan ke sisi kanan untuk membentuk pasangan komposisi. Rotasi dan pencerminan dipisahkan dari properti transform animasi agar susunannya tetap terjaga pada Reduced Motion. Bunga tetap berada di luar jendela foto yang dipotong oval, tanpa ikut menjadi foto oval atau menutupi wajah.

Jarak foto ke nama/tamu diperbesar pada cover dan section mempelai; pembuka juga mendapat gap yang menyesuaikan layar kecil. Ornamen sudut tambahan pada cover ditampilkan hanya ketika foto sampul kosong, sehingga foto dengan karangan utamanya mendapat fokus. Aset bunga asli, warna, font, data pelanggan dan aturan paket dipertahankan; checksum aset tidak berubah. Perbaikan dikemas dalam renderer yang sama untuk katalog, preview admin, editor pelanggan dan undangan terbit.

Validasi: **19 tes renderer**, **5 tes integrasi Laravel / 141 assertion**, typecheck **16 file tanpa error**, dan build Perle Azure lulus. Tes bingkai memeriksa dimensi HTML terhadap metadata gambar sebenarnya. Preview, iframe, CSS renderer/pembuka dan aset bunga merespons HTTP 200; stylesheet yang disajikan server cocok dengan sumber terbaru. Pemeriksaan visual langsung di browser belum tersedia pada sesi ini. [Buka preview Perle Azure](http://127.0.0.1:8000/preview/perle-azure-scroll?to=Nama+Tamu).

## Laras Pradipta: taman joglo berlapis dan bingkai ukiran (13 November 2026)

Cover pembuka dan hero menggunakan delapan aset baru: taman, joglo, gunungan, cempaka, dahlia, melati, janur, serta sudut bingkai ukiran. Aset disimpan lokal dalam `resources/invitations/themes/adat/laras-pradipta/public/images/refresh-v2`; prompt, dimensi, transparansi dan checksum tercatat dalam `assets.manifest.json`. Empat tanaman bergerak melalui lapisan terpisah, sementara joglo dan gunungan tetap diam. Ayunan 12–21 detik berhenti ketika tidak terlihat, tab tersembunyi, lightbox dibuka, atau pengguna menjedanya. Reduced Motion dan pengaturan animasi nonaktif tetap dihormati.

Galeri dan film menggunakan bingkai merlot/emas dengan sudut ukiran di luar area media. Pembesaran foto dan kontrol video tetap berfungsi. Dress code menampilkan sampel kain interaktif sesuai warna pelanggan; rundown memisahkan program akad dan resepsi, termasuk waktu bebas, tanggal dan judul acara dari editor. Footer hanya menampilkan monogram Rimba; aset logo ikut dikemas dalam master. Hak paket Warisan dan data pelanggan tetap mengikuti sistem yang ada.

Thumbnail katalog ikut diperbarui dari hero baru. Validasi: 30 tes renderer, 5 tes integrasi Laravel, pemeriksaan TypeScript 31 file tanpa error, Pint, dan build renderer Laras Pradipta. Pemeriksaan Chrome pada layar 320 px, desktop 1440 px dan Reduced Motion 390 px berhasil tanpa error JavaScript atau overflow horizontal; lightbox, pemilihan warna, jeda dekorasi dan logo footer diperiksa langsung.

## Fleur de Givre: cover berbunga, rundown dan dresscode (13 November 2026)

Cover pembuka Laravel dan hero renderer kini memakai dua rangkaian bunga baru yang benar-benar dirender: **anggrek ivory, mawar putih, hydrangea biru es dan dedaunan pinus/eucalyptus**. Kanopi menggantung dari atas kiri, sementara taman bunga tumbuh dari bawah kanan; nama, tanggal, tamu dan tombol tetap mendapat ruang di tengah. Warna biru es, tipografi, foto dan data pelanggan dipertahankan. PNG asli disimpan di sumber tema; WebP transparan 1200 × 800 dikirim secara lokal, masing-masing sekitar 296 KB dan 269 KB. `build-flowers.mjs` mereproduksi optimasinya; prompt lengkap, hash PNG/WebP, ukuran dan arah visual dicatat dalam `assets.manifest.json` dengan `visualRevision: 2`.

Bunga masuk selama **4,6 detik** melalui lapisan terpisah dari posisi dan ayunan. Pada paket Warisan, ayunan lembut 16 detik berjalan hanya ketika hero terlihat; berhenti saat pembuka masih tertutup, tab tersembunyi, video atau lightbox aktif. Entrance teks/foto **3,2–3,8 detik**, kain **2,8 detik**, stagger maksimal 180 ms. Animasi menunggu handoff pembuka dan area baca, tidak menggerakkan form, tombol, media maupun ancestor dialog, tidak diputar ulang saat scroll kembali, serta menghormati Reduced Motion/animasi nonaktif. Fokus keyboard membuka visual pilihan langsung. Video melepas jeda motion pada pause, ended, emptied, error dan unmount.

Rundown memakai kolom waktu, penanda hati dan uraian acara yang konsisten. **Satu path SVG digambar dari awal hingga akhir selama 4,8 detik** melalui stroke-dashoffset; kotak garis tidak digeser atau di-fade. Ujungnya diukur dari pusat penanda acara pertama/terakhir, lalu diperbarui pada resize dan font siap, termasuk ketika teks pelanggan membungkus. Garis lengkung statis lama dilepas dari CSS. Satu acara tidak membuat connector; section khusus keluarga tidak menghasilkan timeline kosong. Semua rundown dan daftar turut mengundang tetap mengikuti isi editor.

Dresscode menampilkan **sampel kain berlengkung dalam dua kolom**, label 15 px, tema/deskripsi dan bagian Mohon hindari terpisah. Semua warna pelanggan tetap tersedia, termasuk HEX tiga/enam digit. Referensi tidak valid mempertahankan nama tanpa memuat CSS URL; warna duplikat tetap mempunyai satu pilihan aktif, feedback lama hilang ketika palet berubah, dan isian kosong tidak membuat panel kosong.

**22 tes JavaScript dan 5 tes integrasi Laravel / 99 assertion lulus**, mencakup hak paket, edit belum/sudah disimpan, RSVP, keamanan data, galeri, motion lifecycle, transparansi/checksum aset, pengukuran timeline dan pilihan dresscode. Typecheck **15 file / 0 error**, Pint dan build renderer lulus. Preview, iframe, stylesheet pembuka dan kedua aset bunga merespons HTTP 200. Tidak ada perubahan dependency atau database. Aset diperiksa sebagai gambar lokal; tampilan dan gerak akhir belum diverifikasi langsung di browser karena tool browser tidak tersedia. [Buka preview Fleur de Givre](http://127.0.0.1:8000/preview/fleur-de-givre?to=Nama+Tamu).

## Aurea Vow: garis rundown digambar dari awal hingga akhir (13 November 2026)

Garis penghubung rundown kini berupa **satu path SVG kontinu**, menggantikan garis pseudo-element per acara. Animasi menelusuri stroke dari atas ke bawah selama **4,8 detik** memakai `pathLength`, `stroke-dasharray` dan `stroke-dashoffset`, mengikuti [mekanisme panjang path dan stroke SVG](https://www.w3.org/TR/SVG2/painting.html). SVG tetap pada posisinya: profil `draw` menonaktifkan entrance opacity/transform pada kotak garis sehingga tidak ada efek geser atau fade pada keseluruhan garis. Painting dibatasi pada stroke dekoratif yang diputar satu kali. Titik penanda serta susunan teks acara dipertahankan.

Ujung garis mengikuti titik tengah penanda acara pertama dan terakhir yang benar-benar dirender, termasuk ketika teks panjang membungkus atau ukuran layar berubah. Pengukuran diperbarui melalui ResizeObserver, resize dan kesiapan font; listener, observer dan callback font yang terlambat dibersihkan saat komponen dibongkar. Satu acara tidak menampilkan garis penghubung, sedangkan section berisi daftar keluarga saja tidak membuat timeline kosong. SVG berada di luar `ol` agar struktur daftar tetap valid. Pemicu memakai observer `au` yang sama dengan Aurea: menunggu pembuka dan masuk area baca, berhenti sementara ketika tab tersembunyi/video/lightbox aktif, serta tampil utuh pada Reduced Motion atau animasi nonaktif.

**40 tes JavaScript dan 5 tes integrasi Laravel / 172 assertion lulus**; typecheck **28 file / 0 error** dan build renderer berhasil. Tes baru memeriksa sambungan antarpenanda, tinggi baris yang berubah, pengukuran saat resize/font siap, cleanup, registrasi profil draw dan stroke tanpa transisi kelompok. Preview, iframe, JS dan CSS merespons HTTP 200; bundle memuat path timeline, stylesheet memuat durasi 4,8 detik dan garis statis lama sudah dilepas. Tidak ada perubahan dependency, aset raster atau database. Gerak akhir belum diperiksa langsung di browser karena tool browser tidak tersedia; verifikasi memakai SSR, simulasi observer dan HTTP. [Buka preview Aurea Vow](http://127.0.0.1:8000/preview/aurea-vow-scroll?to=Nama+Tamu).

## Aurea Vow: cover, dresscode, motion dan footer (13 November 2026)

Cover terdepan pada `public/assets/aurea-opening.css` dan cover di dalam renderer diselaraskan: angka tanggal dekoratif besar disembunyikan, nama tulisan tangan menjadi fokus, tanggal memakai hierarki lebih tenang, dan daun ivory diletakkan lebih jauh di sudut dengan opacity ringan. Area nama, tamu dan tombol mempunyai jarak serta pemisah yang jelas. Tinggi mengikuti area baca, nama panjang dapat membungkus dan cover terdepan bisa digulir pada viewport pendek; tombol tetap bisa digunakan selama entrance. Foto cover yang dipilih pelanggan tetap muncul pada undangan pribadi/terbit, sedangkan preview katalog mempertahankan stationery tanpa foto. Warna, font, ilustrasi dan data pelanggan dipertahankan.

Dresscode memakai **sampel kain berlengkung dalam dua kolom**, label 14 px, tema/deskripsi dan bagian **Mohon hindari** terpisah. Semua warna tetap ditampilkan; HEX tiga/enam digit divalidasi sebelum dipakai sebagai CSS. Referensi yang tidak valid mempertahankan label tanpa memuat URL. Pilihan menunjukkan outline, tanda centang dan status, termasuk ketika ada warna duplikat; feedback lama menghilang jika palet editor berubah. Isian kosong tidak menghasilkan panel kosong.

Helper motion lama dilepas dari Aurea dan diganti registrasi **elemen visual terpisah** serta hook entrance bersama dengan namespace `au`, terpisah dari reader `av`. Durasi teks/judul **3,2–3,4 detik**, nama/foto/kisah/ornamen **3,8 detik**, kain **2,8 detik**, stagger maksimal 240 ms. Cover masuk tenang, foto memakai zoom ringan dan kisah bergeser bergantian; opacity sudah penuh pada 40% durasi. Animasi menunggu handoff pembuka dan elemen masuk area baca, lalu ditunda/dijeda ketika tab tersembunyi, video atau lightbox aktif. Reduced Motion/animasi nonaktif menampilkan konten langsung; ornamen mengikuti pengaturan dekorasi/hak paket. Form, media, tombol, ancestor dialog dan logo footer tetap diam. Fokus keyboard menampilkan foto/kain langsung. Pemutar video lokal melepas jeda saat pause, ended, error, emptied atau dibongkar. Ayunan daun berulang diganti entrance terbatas agar tidak terus berjalan di luar cover.

Footer hanya menampilkan **simbol R 48 px**, menggunakan komponen/aset yang sama dengan Linen Vow, warna aksen, garis tipis dan latar transparan. Teks `Dibuat oleh`/`Made by` serta stylesheet footer lama dilepas khusus dari Aurea. Artwork katalog diperbarui pada **1080 × 1350**, sehingga nama, tanggal, tamu dan tombol tetap utuh pada crop kartu. `scripts/build-catalog-art.mjs` menghasilkan komposisi SVG deterministik memakai foliage lokal yang sama; gambar ini bukan tangkapan browser. Hash, ukuran serta arah visual/motion dicatat di `assets.manifest.json` dengan `visualRevision: 2`. Tidak ada dependency atau perubahan database.

**37 tes JavaScript dan 5 tes integrasi Laravel / 172 assertion lulus**, termasuk seluruh data edit, hak paket, media/galeri lengkap, RSVP, kalender/lokasi, isolasi, dresscode kosong/duplikat/URL berbahaya, registrasi motion tanpa target bertumpuk, handoff, Reduced Motion, cleanup dan footer ID/EN. Typecheck **28 file / 0 error** dan build renderer berhasil. Cover, iframe, JS/CSS, stylesheet pembuka, logo dan thumbnail merespons HTTP 200; CSS distribusi memuat motion baru tanpa helper lama. Thumbnail akhir diperiksa sebagai gambar lokal; tampilan/gerak website setelah perubahan belum diperiksa langsung di browser karena tool browser tidak tersedia. [Buka preview Aurea Vow](http://127.0.0.1:8000/preview/aurea-vow-scroll?to=Nama+Tamu).

## Amour Lace: garis tergambar perlahan saat scroll (13 November 2026)

Animasi menggambar dibatasi pada **garis melengkung yang membentuk hati** di hero, sambutan, akad, resepsi, turut mengundang serta **Kirim Hadiah / Tanda Kasih**, dan **garis alur rundown**. Garis tetap diam pada posisi desainnya: `pathLength=1`, `stroke-dasharray` dan `stroke-dashoffset` menelusuri kurva dari awal sampai selesai selama **4,8 detik**. Detail kecil pada garis hati diselesaikan di pertengahan proses. Nama, foto, teks, tata letak, warna, renda dan bentuk kurva sebelumnya dipertahankan. Tidak ada efek geser atau fade pada keseluruhan aset garis.

Pemisah lurus pada judul dan cover kembali **statis**, memakai bentuk CSS semula. Judul/kicker dianimasikan sebagai elemen terpisah sehingga pemisah tidak ikut bergerak bersama header. Opsi dan CSS animasi pemisah yang sudah tidak dipakai dihapus. Alur rundown memakai satu path kontinu dari atas ke bawah, mengikuti jumlah baris akad/resepsi yang diisi pelanggan, termasuk jumlah ganjil; **titik-titik penanda rundown dihapus**. Kurva menggunakan pola aslinya dan menyesuaikan tinggi area agenda. SVG dekoratif tetap berada di luar daftar dan tidak mengubah posisi teks atau struktur daftar. Penelusuran stroke memang memerlukan painting SVG; pengecualian ini dibatasi pada ornamen kecil, diputar sekali dan tidak mengubah layout.

Pemicu tetap menunggu handoff pembuka serta masuknya elemen ke area reader. Animasi tinta berhenti sementara ketika tab tersembunyi, video atau lightbox aktif. Reduced Motion, animasi nonaktif dan fallback tanpa observer menampilkan garis utuh langsung. Tidak ada dependency, aset raster atau perubahan database. **20 tes JavaScript dan 4 tes integrasi Laravel / 126 assertion lulus**, typecheck **14 file / 0 error** dan build berhasil. Bundle serta CSS yang disajikan memuat path tinta/durasi baru dan tidak lagi memuat slide-in 58 px; preview, iframe, JS dan CSS merespons HTTP 200. [Buka preview Amour Lace](http://127.0.0.1:8000/preview/amour-lace-scroll?to=Nama+Tamu). Hasil gerak belum diperiksa langsung di browser karena tool browser tidak tersedia; verifikasi menggunakan SSR, simulasi observer dan HTTP.

## Sienna Tapestry: motion lebih alami, dresscode dan ornamen sulaman (13 November 2026)

Animasi Sienna Tapestry dipindahkan dari kelompok besar seperti artikel mempelai, panel acara dan kelompok swatch ke **foto, judul, teks serta ornamen secara terpisah**. Reader, form RSVP, pemutar video, tombol, dialog dan logo footer tetap diam. Entrance pertama memakai gerak kecil tanpa memiringkan seluruh paragraf: teks naik 18 px, judul 24 px, foto berkembang dengan zoom ringan, kisah bergeser lembut bergantian dan album masuk per foto. Durasi teks/judul **3,2–3,4 detik**, foto/nama **3,8 detik**, kain **2,8 detik**, dan sulaman **4 detik**, dengan stagger maksimal 180 ms. Opacity penuh pada 40% durasi, lalu gerak menyelesaikan posisinya. Tombol tetap memakai respons singkat sebelumnya.

Observer menunggu handoff pembuka serta elemen benar-benar masuk area reader, memakai dua frame untuk mengecat keadaan awal, dan tidak mengulang entrance yang sudah dilihat. Tab tersembunyi, lightbox atau video aktif menunda pemicu/menjeda animasi; video lokal mengirim sinyal berhenti ketika dijeda, selesai, error, diganti atau dibongkar. Fokus keyboard pada foto/warna menampilkan elemen langsung. Reduced Motion, animasi nonaktif atau API observer tidak tersedia menampilkan konten statis. Perubahan data editor, bahasa dan video memperbarui daftar target. Scroll native dan kebijakan paket dipertahankan.

Dresscode berubah dari lingkaran kecil tiga kolom dengan label 11 px menjadi **sampel kain dua kolom**, nama warna 14 px, judul tema/deskripsi terpisah, serta bagian **Mohon hindari** yang jelas. Semua warna pelanggan tetap ditampilkan; HEX tiga/enam digit divalidasi sebelum menjadi CSS. Nilai warna tidak valid mempertahankan label dengan keterangan tanpa memuat URL. Pilihan mempunyai outline, tanda centang dan `aria-pressed`; warna duplikat hanya menandai opsi yang dipilih. Feedback lama menghilang bila data palet berubah. Field kosong tidak membuat blok kosong.

Dua ornamen baru dirender dengan **image_gen bawaan**, mengikuti benang flax/emas tua, acanthus dan bellflower pada damask asli: `sienna-embroidered-corner-v2` untuk aksen bawah acara dan `sienna-embroidered-garland-v2` untuk judul busana. PNG asli berada di root sumber tema `resources/invitations/themes/elegant/sienna-tapestry/`; WebP transparan berukuran **720 × 720 / 139 KB** dan **1000 × 333 / 84 KB** berada di `public/images` tema serta distribusi renderer. `assets.manifest.json` menyimpan prompt lengkap, ukuran, sumber dan hash PNG/WebP dengan `visualRevision: 2`; `build-ornaments.mjs` menghasilkan ulang varian distribusi. Cover, font, palet, foto, galeri lengkap, data pribadi, musik, logo dan thumbnail sebelumnya dipertahankan. Tidak ada perubahan dependency atau database.

**17 tes JavaScript dan 5 tes integrasi Laravel / 97 assertion lulus**, meliputi Warisan/paket terbatas, katalog/admin/editor, edit/simpan/publikasi, RSVP, galeri lengkap, kalender, gate, Reduced Motion, tab/modal/video, fokus, cleanup, palet tidak valid/duplikat, alpha dan hash ornamen. Typecheck **14 file sumber / 0 error** dan build renderer berhasil. Preview, iframe, bundle, stylesheet serta kedua ornamen merespons HTTP 200. [Buka preview Sienna Tapestry](http://127.0.0.1:8000/preview/sienna-tapestry?to=Nama+Tamu). Hasil setelah perubahan belum diperiksa langsung di browser karena tool browser tidak tersedia; verifikasi memakai SSR, simulasi observer dan HTTP.

## Melayu: Taman Melayu yang menyatu dan entrance lebih lambat (13 November 2026)

Melayu mempertahankan warna zamrud, ivory, emas hangat, font, cover taman, frame HP dan scroll native. Mempelai kini memakai komposisi portrait dengan bunga di sudut, nama/keluarga yang lebih jelas dan monogram ketika foto kosong atau gagal dimuat. Kisah menggunakan susunan portrait/landscape bergantian, tahun dan garis editorial; seluruh bab, foto serta teks hasil edit pelanggan tetap tampil tanpa pembatasan tambahan. Akad dan resepsi memakai pola lembar undangan yang sama, panorama pelamin sebagai dekorasi, tanggal, tempat, peta dan kalender yang tetap terpisah dan berfungsi. Dresscode menampilkan sampel kain dua kolom dengan nama warna, dukungan HEX tiga/enam digit, keterangan ketika nilai warna tidak valid, dan daftar larangan tersendiri. RSVP berada di lembar ivory di atas transisi zamrud; formulir tetap memakai alur submit, validasi, status dan pembatasan preview sebelumnya. Tanda kasih, rekening, alamat pengiriman, rundown dan turut mengundang memakai hierarki, garis, warna serta jarak yang sama. Nomor rekening dan seluruh data pelanggan tetap berasal dari editor; tidak ada perubahan database atau dependency.

Tiga aset baru dirender menggunakan **image_gen bawaan**: `melayu-jasmine-corner-v6`, `melayu-tepak-sirih-v6`, dan `melayu-pelamin-panorama-v6`. PNG asli disimpan di root sumber Melayu; versi WebP lokal berukuran sekitar **153/81/246 KB** di `public/images` tema dan distribusi renderer. Dua cutout mempertahankan alpha transparan. Prompt lengkap, dimensi, sumber dan SHA-256 tercatat di `assets.manifest.json`, dengan `visualRevision: 6`; `scripts/build-assets.mjs` dapat menghasilkan ulang varian WebP. Motif tekstil melanjutkan inspirasi songket/pucuk rebung pada aset sebelumnya, dengan [rujukan Jabatan Muzium Malaysia](https://www.jmm.gov.my/files/pages_files/Berita%20JMM%20Jld%2030%20Bil%201%20%28Januari-April%202020%29.pdf). Panorama adalah ilustrasi dekoratif, bukan pengganti alamat/lokasi pelanggan. Thumbnail taman yang sudah disetujui dipertahankan.

Entrance berjalan **3,2 detik untuk teks, 3,4 detik untuk judul, 3,8 detik untuk foto/kisah, dan 4 detik untuk portrait/canopy**, dengan gerak kecil yang berbeda per jenis elemen serta stagger maksimal 240 ms. Konten dipicu ketika masuk area baca setelah pembuka selesai; opacity sudah penuh pada 40% durasi sehingga sisa gerak terasa tenang tanpa menahan bacaan. Bunga, kanopi dan kelopak Warisan mengikuti kebijakan visibilitas/gate; ambient berhenti saat tab tersembunyi, lightbox atau video aktif. Reduced Motion menggunakan fade singkat, animasi nonaktif menampilkan konten statis. Fokus keyboard melewati entrance secara langsung; tombol, form, media dan ancestor lightbox tidak ikut gerak lambat. Logo footer tetap terlihat tanpa menunggu observer. Observer diperbarui ketika data konfigurasi editor berubah.

**31 tes JavaScript dan 7 tes integrasi Laravel / 259 assertion lulus**, mencakup seluruh section, hak paket, edit/publikasi, isolasi pelanggan, RSVP, kalender/peta, foto tanpa fallback demo, semua bab, warna tidak valid, keamanan URL, alpha/hash aset, gate, fokus dan cleanup motion. Typecheck **15 file sumber / 0 error** dan build renderer berhasil. Preview Warisan, iframe renderer, JS/CSS serta ketiga aset baru merespons HTTP 200; bundle memuat aset baru dan stylesheet memuat durasi baru. [Buka preview Melayu](http://127.0.0.1:8000/preview/melayu?to=Nama+Tamu). Hasil setelah perubahan belum diperiksa langsung di browser karena tool browser tidak tersedia; verifikasi memakai SSR, simulasi observer serta HTTP.

## Olive Vow: animasi, dresscode dan logo (13 November 2026)

Entrance Olive Vow diperlambat dari sekitar 0,74–1,1 detik menjadi **3,2 detik untuk teks dan 3,8 detik untuk foto**. Pemicu baru bekerja pada elemen visual yang masuk area baca setelah handoff pembuka, memakai namespace `ol` yang terpisah dari reader/galeri `ov`. Judul masuk perlahan, foto mempelai dan album memakai zoom kecil, foto kisah bergeser lembut, ornamen penutup serta swatch tampil bertahap dengan delay maksimal 240 ms. Reduced Motion/animasi nonaktif menampilkan konten langsung; pemicu ditunda saat tab tersembunyi, video atau lightbox aktif. Wrapper section, form RSVP, kartu pemutar musik, video, maps, kalender, salin dan share tidak ikut entrance lambat. Fokus pada palet/galeri langsung menampilkannya. Pemutar video lokal mengirim sinyal berhenti saat dijeda, selesai, error atau dibongkar. Helper motion lama beserta stylesheet entrance/branding lamanya dilepas dari Olive Vow; tema lain tidak diubah.

Dresscode berubah dari titik warna kecil menjadi **sampel kain dua kolom**, dengan label 14 px, judul tema, deskripsi dan daftar **Mohon hindari** terpisah. Teks serta outline mengikuti tinta terang pada latar olive gelap. Palet tetap interaktif dan mendukung keyboard; semua warna dan teks mengikuti data pelanggan ID/EN tanpa pemotongan jumlah warna. HEX tiga/enam digit divalidasi sebelum menjadi CSS; warna tidak valid mempertahankan label dengan keterangan tanpa memuat URL. Field kosong tidak menghasilkan panel kosong. Binding token `--ov-swatch` diuji agar warna kain benar-benar mengikuti isian pelanggan. Footer memakai komponen **RimbaLogo** 48 px dan aset R identik dengan Linen Vow, warna aksen, garis tipis serta latar transparan. Galeri dua baris, indeks foto, drag/swipe/lightbox, ilustrasi, musik, font, palet, hak paket dan frame HP dipertahankan. Tidak ada dependency atau perubahan database.

**29 tes JavaScript dan 16 tes PHP / 241 assertion lulus**, meliputi dresscode/warna, logo Linen Vow, gate/Reduced Motion, semua section, audio/seek, galeri lengkap dan gesture, edit/simpan/publikasi, RSVP, informasi tamu, isolasi pelanggan serta hak paket. Typecheck **21 file / 0 error** dan build renderer Laravel berhasil. Preview Warisan, renderer, JS, CSS serta logo merespons HTTP 200; stylesheet memuat durasi 3,2/3,8 detik dan binding warna kain yang benar. [Buka preview Olive Vow](http://127.0.0.1:8000/preview/olive-vow-scroll?to=Nama+Tamu). Hasil setelah perubahan belum diperiksa langsung di browser karena tool browser tidak tersedia; verifikasi komponen dan interaksi menggunakan SSR serta simulasi observer.

## Ivory Bloom: animasi, dresscode dan logo (13 November 2026)

Ivory Bloom kini memakai entrance **per elemen yang terlihat**, menggantikan animasi 0,65 detik pada seluruh section. Durasi menjadi **3,2 detik untuk teks dan 3,8 detik untuk foto**: nama pada cover naik perlahan, portrait dan gambar memakai zoom kecil, kolase kisah bergeser halus, ornamen penutup muncul dari bawah dan swatch busana tampil bertahap dengan delay maksimal 240 ms. Wrapper section tetap diam; scroll native dan anchor dipertahankan. Hook bersama menunggu handoff pembuka, menunda pemicu ketika tab tersembunyi/video/lightbox aktif, serta menampilkan konten langsung saat Reduced Motion atau animasi nonaktif. Namespace `ib` terpisah dari reader dan galeri `iv`. Form RSVP, media, kalender, maps, salin dan share tetap di luar entrance lambat; fokus pada palet/galeri langsung menampilkannya. Dialog galeri berada di luar surface animasi. Video lokal mengirim sinyal berhenti ketika dijeda, selesai, error atau dibongkar.

Dresscode berubah dari titik warna kecil menjadi **sampel kain berlengkung dalam dua kolom**, dengan nama warna 14 px, judul tema lebih jelas, deskripsi dan daftar **Mohon hindari** terpisah. Palet tetap interaktif dan mendukung keyboard; warna terpilih diberi outline serta status teks. Semua isian mengikuti data pelanggan dalam ID/EN, tanpa membatasi jumlah warna. HEX tiga/enam digit divalidasi sebelum dipakai sebagai CSS; warna tidak valid mempertahankan label dengan keterangan dan tidak memuat URL. Field kosong tidak meninggalkan panel kosong. Footer memakai komponen **RimbaLogo** 48 px dan aset simbol R yang identik dengan Linen Vow, warna aksen, garis tipis serta latar transparan. Foto/ilustrasi, palet ivory, font, pengaturan preview, hak paket dan frame HP dipertahankan; tidak ada dependency atau perubahan database.

**24 tes JavaScript dan 12 tes PHP / 194 assertion lulus**, mencakup data dresscode, pemilihan warna, input berbahaya, logo Linen Vow, entrance/handoff/Reduced Motion, galeri lengkap dan gesture, edit/simpan/publikasi, RSVP, isolasi pelanggan serta hak paket. Typecheck **21 file / 0 error** dan build renderer Laravel berhasil. Preview Warisan, renderer, JS, CSS serta logo merespons HTTP 200; stylesheet distribusi memuat durasi 3,2/3,8 detik dan swatch baru. [Buka preview Ivory Bloom](http://127.0.0.1:8000/preview/ivory-bloom-scroll?to=Nama+Tamu). Hasil setelah perubahan belum diperiksa langsung di browser karena tool browser tidak tersedia; verifikasi komponen dan interaksi memakai SSR serta simulasi observer.

## Minimalis Burgundy: animasi, dresscode dan logo (13 November 2026)

Entrance Burgundy kini dipicu per elemen yang masuk area baca melalui hook bersama, menggantikan animasi seluruh section yang bisa selesai sebelum konten bawahnya terlihat. Durasi menjadi **3 detik untuk teks dan 3,6 detik untuk foto**, dengan easing lebih tenang: cover masuk perlahan, portrait/album memakai zoom kecil, foto kisah bergantian dari kiri dan kanan, serta swatch busana tampil bertahap dengan delay maksimal 240 ms. Pemicu menunggu handoff pembuka; Reduced Motion dan animasi nonaktif menampilkan konten langsung. Pemicu ditunda saat tab tersembunyi, video diputar atau lightbox terbuka. Form RSVP, kontrol video, maps, kalender, tombol salin dan share tetap dapat digunakan tanpa entrance lambat. Galeri memakai surface bersama dengan dialog di luar wrapper animasi; fokus keyboard langsung menampilkan surface. Video lokal mengirim sinyal berhenti juga ketika error atau dibongkar agar pemicu berikutnya tidak tertahan.

Dresscode menggunakan swatch kain dua kolom yang lebih besar, nama warna yang jelas, instruksi pilihan serta daftar **Mohon hindari** terpisah. Pilihan warna tetap interaktif dan dapat dipakai dengan keyboard; status pilihan mengikuti warna yang masih tersedia. Judul, deskripsi, seluruh warna dan larangan tetap memakai data pelanggan dalam ID/EN. HEX tiga/enam digit divalidasi sebelum menjadi CSS; warna tidak valid tetap mempertahankan label dengan keterangan tanpa memuat URL. Field kosong tidak menghasilkan panel kosong. Footer memakai komponen **RimbaLogo** 48 px yang sama dengan Linen Vow, garis tipis dan latar transparan; warna mengikuti teks terang pada closing cinematic agar terbaca. Kotak putih dan teks atribusi tidak ditampilkan. Foto, video latar looping, font, palet burgundy, hak paket serta frame HP dipertahankan; tidak ada dependency atau perubahan database.

**31 tes JavaScript dan 11 tes PHP / 188 assertion lulus**, mencakup semua section, handoff, Reduced Motion, edit/simpan/publikasi, RSVP, isolasi pelanggan, hak paket, media, pilihan warna, input berbahaya, field kosong dan logo Linen Vow. Typecheck **19 file / 0 error**, build renderer Laravel berhasil. Preview Warisan, renderer, JS, CSS dan logo merespons HTTP 200; stylesheet distribusi memuat durasi 3/3,6 detik dan tidak lagi memakai token kotak footer putih. [Buka preview Minimalis Burgundy](http://127.0.0.1:8000/preview/minimalis-burgundy?to=Nama+Tamu). Hasil setelah perubahan belum diperiksa langsung di browser karena tool browser tidak tersedia; pemeriksaan komponen dan interaksi memakai SSR serta simulasi observer.

## Noir Vow: pembuka, motion, dresscode dan logo (13 November 2026)

Tombol **Jeda video latar** dan petunjuk gulir di cover Noir Vow dihapus; indikator scrollbar vertikal disembunyikan tanpa mengubah scroll native. Video latar tetap mengikuti kebijakan hak paket, pembuka, visibilitas halaman, Reduced Motion dan fallback gambar ketika autoplay ditolak. Entrance visual diperlambat dari sekitar 0,46–0,6 detik menjadi **3 detik untuk teks serta 3,6 detik untuk portrait, foto kisah dan galeri**. Cover bergerak naik perlahan, foto mempelai/album memakai zoom kecil, foto kisah masuk bergantian dari kiri dan kanan, dan swatch tampil bertahap dengan delay maksimal 240 ms. Section shell tetap diam; fokus keyboard menampilkan konten langsung. Kontrol video prewedding tidak ikut entrance lambat, sedangkan feedback RSVP dan tombol tetap singkat.

Dresscode kini berupa panduan editorial: judul tema, deskripsi, palet kain dua kolom dengan nama warna yang terbaca dan daftar **Mohon hindari** terpisah. Warna serta seluruh teks tetap berasal dari data pelanggan; jumlah warna tidak dipotong. HEX divalidasi sebelum dipakai sebagai CSS, tidak ditampilkan kepada tamu, dan nilai tidak valid mendapat keterangan tanpa melakukan permintaan URL. Field kosong tidak menghasilkan blok kosong. Footer menggunakan komponen **RimbaLogo** yang sama dengan Linen Vow, berukuran 48 px, mengikuti warna aksen, dengan garis tipis dan tanpa kotak putih atau teks atribusi. Aset logo kedua tema identik; tidak ada penggantian foto, dependency atau perubahan database.

**18 tes JavaScript dan 1 tes PHP / 28 assertion lulus**, meliputi penghapusan kontrol, data dresscode kosong/panjang, URL warna berbahaya, komponen logo Linen Vow, gate, fokus, hak paket, autoplay/fallback, edit/simpan/publikasi serta RSVP. Typecheck **44 file / 0 error** dan build renderer Laravel berhasil. Preview Warisan, renderer, JS, CSS dan logo merespons HTTP 200; bundle tidak lagi memuat tombol jeda atau petunjuk scroll dan stylesheet memuat durasi 3/3,6 detik. [Buka preview Noir Vow](http://127.0.0.1:8000/preview/noir-vow?to=Nama+Tamu). Hasil setelah perubahan belum diperiksa langsung di browser karena tool browser tidak tersedia; pengujian tampilan dan interaksi menggunakan SSR serta simulasi observer.

## Beranda: jarak section dan pemisah halus (13 November 2026)

Menindaklanjuti screenshot `desktop full.png`, padding vertikal section beranda diseragamkan menjadi **128–160 px pada desktop**, **112 px pada tablet** dan **80 px pada mobile**. Garis pendek berwarna sage ditempatkan di tengah ruang sebelum Process, Review, Catalog, Package dan FAQ: lebar 48 px pada desktop/tablet, 40 px pada mobile, tebal 1 px. Transisi hijau dari hero ke benefit dipertahankan tanpa garis tambahan. Garis menggunakan pseudo-element dekoratif sehingga tidak menambah urutan fokus atau elemen interaktif.

Durasi entrance beranda diperpanjang dari **850 ms menjadi 1.100 ms**, dengan easing yang lebih tenang; delay antaritem tetap singkat. Override dibatasi pada hero dan section saudara langsungnya, sehingga katalog, dashboard, kontrol FAQ, carousel paket dan interaksi tombol memakai perilaku sebelumnya. Font Playfair Display SC/Mazzard, warna, konten serta struktur section dipertahankan. Empat tes motion beranda lulus; `npm run build` berhasil. Beranda dan stylesheet hasil build merespons HTTP 200 serta memuat token jarak baru; kedua font utama tersedia melalui HTTP 200. Pemeriksaan visual memakai screenshot pengguna; hasil setelah perubahan belum diperiksa langsung di browser karena tool browser tidak tersedia.

## Pembaruan Prada Melati: animasi dan dresscode (12 November 2026)

Animasi visual Prada Melati kini berdurasi **3 detik untuk teks dan 3,6 detik untuk foto**, dengan easing lebih tenang. Seluruh 14 section memakai pemicu masuk yang sama: menunggu handoff pembuka dan elemen masuk area baca, tanpa memaksa perpindahan atau mengunci scroll. Observer per-panel dan animasi wrapper cepat digantikan oleh hook entrance bersama. Reduced Motion atau animasi nonaktif menampilkan konten langsung. Pemicu ditunda ketika tab tersembunyi, video diputar atau lightbox terbuka; pemutaran video lokal mengirim sinyal selesai/jeda agar section berikutnya tidak tertahan. Kontrol RSVP, maps, salin rekening dan pemutar video berada di luar entrance lambat; fokus keyboard pada foto juga langsung menampilkannya.

Dresscode menggunakan palet kain dua kolom, tekstur halus, nama warna berukuran lebih terbaca dan daftar **Hindari** yang terpisah. Judul, deskripsi, seluruh warna dan larangan tetap berasal dari data editor pelanggan. Kode HEX tidak ditampilkan kepada tamu; nilai warna divalidasi sebelum menjadi CSS. Isian kosong tidak menghasilkan panel kosong dan nama panjang dapat membungkus. Ornamen Jawa, palet sogan–emas, font, hak paket, frame HP dan footer logo Rimba dipertahankan. Tidak ada dependency atau aset eksternal baru.

Renderer Laravel telah dibangun ulang. **35 tes JavaScript serta 3 tes PHP / 73 assertion lulus**, termasuk seluruh section, data dresscode panjang/kosong, penolakan warna berisi URL, handoff, Reduced Motion, footer, edit/simpan/publikasi dan RSVP. Typecheck **51 file / 0 error**. Preview Warisan, halaman renderer, JS dan CSS merespons HTTP 200; stylesheet distribusi memuat durasi 3/3,6 detik. [Buka preview Prada Melati](http://127.0.0.1:8000/preview/prada-melati?to=Nama+Tamu). Tampilan dan gerak browser desktop/mobile belum diperiksa langsung karena tool browser tidak tersedia; pemeriksaan komponen memakai SSR dan simulasi motion.

## Master baru: Pinto Seulanga — Adat Aceh (12 November 2026)

**Pinto Seulanga** (`pinto-seulanga-scroll`) adalah interpretasi Adat Aceh dengan palet **marun, emas dan ivory yang dikonfirmasi pengguna**, ilustrasi Rumoh Aceh, bingkai terinspirasi Pinto Aceh, bunga seulanga/jasmine dan foto pasangan berbusana adat. Font lokal Playfair Display SC dan Mazzard dipertahankan. [Buka preview Pinto Seulanga](http://127.0.0.1:8000/preview/pinto-seulanga-scroll?to=Nama+Tamu). Source berada di `resources/invitations/themes/adat/pinto-seulanga-scroll`; distribusi Laravel di `public/assets/renderers/pinto-seulanga-scroll`.

Referensi yang diminta adalah [Adat Aceh Menuju Acara](https://web.menujuacara.id/adat-aceh/#home). Halaman utama tidak dapat dimuat melalui web tool maupun permintaan langsung pada sesi ini; hasil indeks hanya memperlihatkan sebagian susunan konten. Implementasi ini merupakan interpretasi orisinal, dengan palet pilihan pengguna, bukan salinan visual yang telah dibandingkan langsung. Rujukan budaya untuk pengembangan aset: [Pinto Aceh — DJKN](https://www.djkn.kemenkeu.go.id/artikel/baca/13542/Pinto-Aceh.html), [Rumoh Aceh — Disbudpar Aceh](https://disbudpar.acehprov.go.id/berita/kategori/berita/rumoh-aceh-simbol-kedaulatan-budaya-yang-hadir-di-museum-aceh) dan [Adat Tueng Dara Baro — Majelis Adat Aceh](https://maa.acehprov.go.id/media/2021.04/adat-tueng-dara-baroe1.pdf). Aset situs referensi tidak disalin atau di-hotlink.

Preview katalog/admin membuka **14 section Warisan**: cover, salam, mempelai, kisah, akad, resepsi, rundown, dresscode, galeri, video, RSVP/ucapan, hadiah, turut mengundang dan penutup dengan simbol R saja. Pembuka memakai portrait berbingkai di atas latar taman, dilanjutkan cover isi dan scroll native. Tinggi section mengikuti isi; scrollbar disembunyikan dan frame HP desktop bersama dipertahankan. Galeri mendukung swipe/drag serta lightbox dengan namespace `ps`, tanpa pemotongan jumlah foto. Kalender bulanan, countdown, musik, maps/kalender, salin rekening/alamat dan pesan berbagi memakai integrasi bersama. Video pelanggan menggunakan tautan YouTube. RSVP katalog diberi keterangan simulasi; respons undangan publik tersimpan melalui Laravel.

Dashboard pelanggan mengikuti urutan master dan hak dari snapshot pesanan. Foto cover, mempelai, kisah, penutup dan poster video dapat diubah pada bagian masing-masing. Slot `event_photo` yang sudah ada kini juga didukung Pinto Seulanga: unggahan foto lokasi dikelompokkan dalam Akad & Resepsi, bersifat privat, dapat diganti, memakai kuota foto dan validasi maksimal 20 MB yang sama. Jika slot kosong, foto lokasi tidak mengambil gambar galeri atau venue demo. Informasi transportasi, penginapan, catatan tamu, batas konfirmasi dan pesan berbagi tetap opsional sesuai paket. Dekorasi tema terpisah dari konten pelanggan; foto orang atau musik demo tidak disisipkan ke data pelanggan yang kosong.

Entrance visual diperlambat menjadi **3,2 detik untuk teks dan 3,8 detik untuk foto**, dengan transform/opacity setelah handoff pembuka dan saat elemen masuk area baca. Kontrol form, galeri dan video tetap dapat langsung digunakan. Reduced Motion menampilkan konten langsung; hook bersama mengatur pemicu saat tab tersembunyi, video atau lightbox aktif. Tidak ada toolbar demo atau tombol play mengambang. Warna dan font memakai pengaturan editor hanya jika entitlement mengizinkan.

Tujuh gambar baru dibuat melalui **image_gen bawaan**: ilustrasi taman/Rumoh Aceh, bingkai, bunga, tekstur ivory, foto pasangan dan dua portrait fiktif. PNG sumber disimpan di `assets/generated`; tujuh WebP distribusi total **1.461.054 byte**. [Manifest aset Pinto Seulanga](./resources/invitations/themes/adat/pinto-seulanga-scroll/assets.manifest.json) mencatat prompt lengkap, provenance, dimensi dan hash. Build memeriksa alpha dua cutout dan memastikan titik tengah bingkai transparan agar foto tidak tertutup. `build-assets.mjs` juga menghasilkan musik sintetis demo 24 detik, film foto ilustratif 6 detik dan thumbnail katalog/admin **1080 × 1350** dari foto cover. Hasil build Laravel tidak memerlukan folder digitalrimba, server Next.js tambahan atau dependency baru saat hosting.

Registrasi aktual memakai `php artisan rimba:themes-sync --theme=pinto-seulanga-scroll --no-interaction`: satu desain ditambahkan tanpa memulihkan tema yang dihapus admin. **26 tes PHP / 963 assertion dan 47 tes JavaScript lulus**, termasuk edit/simpan/publikasi/RSVP, hak paket, foto lokasi privat, penggantian/kuota foto, galeri lengkap, namespace lightbox, footer dan motion. Typecheck 14 file / 0 error, build dan Pint lulus. Preview HTTP 200 membawa profil Warisan dan 14 section; tema ditemukan di halaman kedua kategori Adat. Renderer, thumbnail, stylesheet pembuka dan sepuluh aset manifest merespons HTTP 200; CSS distribusi memuat durasi 3,2/3,8 detik dan tinggi section natural. Thumbnail telah diperiksa sebagai gambar lokal. Tampilan serta gerak browser desktop/mobile belum diperiksa langsung karena tool browser tidak tersedia; pengujian komponen memakai SSR dan simulasi interaksi.

## Master baru: Clair Obscur — Minimalis (12 November 2026)

**Clair Obscur** (`clair-obscur-scroll`) mengikuti referensi pengguna `C:/Users/Acer/Documents/Rimba/minimalist 5.jpg`: foto pasangan perkotaan hitam-putih, pembuka putih melengkung, kalender, informasi lokasi berbingkai tipis, susunan acara dengan jam besar bergantian kiri–kanan dan form RSVP monokrom. Font lokal Playfair Display SC dan Mazzard dipertahankan. [Buka preview Clair Obscur](http://127.0.0.1:8000/preview/clair-obscur-scroll?to=Nama+Tamu). Source berada di `resources/invitations/themes/minimalist/clair-obscur-scroll`; distribusi Laravel di `public/assets/renderers/clair-obscur-scroll`.

Katalog/admin membuka **14 section Warisan**: cover, salam, mempelai, kisah, akad, resepsi, rundown, dresscode, galeri, video, RSVP/ucapan, hadiah, turut mengundang dan penutup dengan simbol R saja. Pembuka cinematic mengikuti keluarga Minimalis, dilanjutkan cover isi dan scroll native. Tinggi section mengikuti konten, scrollbar disembunyikan dan frame HP desktop bersama dipertahankan. Galeri mendukung swipe/drag serta lightbox dengan namespace `co`, tanpa pemotongan jumlah foto. Kalender menampilkan satu bulan penuh dalam zona waktu undangan; countdown ditampilkan sekali pada penutup. Video pelanggan menggunakan tautan YouTube. Musik, maps/kalender, salin rekening/alamat dan pesan berbagi memakai integrasi bersama. RSVP katalog diberi keterangan simulasi; respons publik tersimpan melalui Laravel.

Dashboard pelanggan mengikuti susunan master dan hak dari snapshot pesanan. Foto cover, mempelai, kisah, penutup dan poster video memakai isian masing-masing. **Foto lokasi acara** tersedia pada section Akad & Resepsi melalui slot `event_photo` khusus Clair Obscur dan dipakai bersama pada kedua acara. Foto ini opsional: jika kosong, gambar lokasi disembunyikan tanpa mengambil foto galeri atau memasukkan venue demo ke data pelanggan. Slot baru memakai validasi gambar/ukuran maksimal 20 MB yang sama, penyimpanan privat, penggantian file lama dan kuota foto paket; tema yang tidak mendukung slot ini menolak unggahannya. Transportasi, penginapan, catatan tamu, batas konfirmasi dan pesan berbagi tetap mengikuti editor serta entitlement yang sudah ada.

Animasi masuk visual berdurasi **3 detik untuk teks dan 3,6 detik untuk foto**, menggunakan transform/opacity setelah handoff pembuka dan ketika elemen masuk area baca. Form, galeri, accordion dan kontrol video tetap bisa langsung digunakan. Reduced Motion menampilkan konten langsung; hook bersama mengatur pemicu entrance saat tab tersembunyi, video dan lightbox. Tidak ada bunga jatuh atau toolbar demo pada arah visual monokrom ini.

Lima foto baru dibuat melalui **image_gen bawaan**: pasangan, dua portrait fiktif, detail cincin dan venue ilustratif. PNG sumber disimpan di `assets/generated`; lima WebP distribusi total **402.466 byte**. [Manifest aset Clair Obscur](./resources/invitations/themes/minimalist/clair-obscur-scroll/assets.manifest.json) memuat prompt lengkap, provenance, dimensi dan hash. `build-assets.mjs` memakai sumber lokal untuk menghasilkan WebP, musik sintetis demo 24 detik, film foto ilustratif 6 detik serta thumbnail katalog/admin **1080 × 1350** dari foto cover. Hasil build Laravel tidak memerlukan folder digitalrimba, server Next.js tambahan atau dependency baru saat hosting.

Registrasi aktual memakai `php artisan rimba:themes-sync --theme=clair-obscur-scroll --no-interaction`: satu desain ditambahkan tanpa memulihkan tema yang dihapus admin. **25 tes PHP / 914 assertion dan 46 tes JavaScript lulus**, termasuk unggahan/penggantian foto lokasi, privasi media, kuota paket, penolakan slot yang tidak didukung, publikasi, RSVP, namespace galeri dan motion. Typecheck 14 file / 0 error, build serta Pint lulus. Preview HTTP 200 membawa profil Warisan dan 14 section; tema ditemukan pada halaman kedua kategori Minimalis. Renderer, thumbnail, stylesheet pembuka dan delapan aset manifest merespons HTTP 200; CSS distribusi memuat durasi 3/3,6 detik dan tinggi section natural. Thumbnail telah diperiksa sebagai gambar lokal; tampilan dan gerak browser desktop/mobile belum diperiksa langsung karena tool browser tidak tersedia. Tes komponen memakai SSR dan simulasi interaksi.

## Master baru: Bleuet Jardin — Floral (12 November 2026)

**Bleuet Jardin** (`bleuet-jardin-scroll`) mengikuti referensi `C:/Users/Acer/Documents/Rimba/floral 5.jpg`: kanopi bunga biru–putih, eucalyptus/pinus, beri biru, kertas watercolor, cover tipografi tanpa foto, kalender bulanan, kartu susunan acara yang digeser dan palet dresscode berbentuk persegi. Font lokal Playfair Display SC dan Mazzard dipertahankan. [Buka preview Bleuet Jardin](http://127.0.0.1:8000/preview/bleuet-jardin-scroll?to=Nama+Tamu). Source berada di `resources/invitations/themes/floral/bleuet-jardin-scroll`; distribusi Laravel di `public/assets/renderers/bleuet-jardin-scroll`.

Preview katalog/admin menggunakan **14 section Warisan**: cover, salam, mempelai, kisah, akad, resepsi, rundown, dresscode, galeri, video, RSVP/ucapan, hadiah, turut mengundang dan penutup dengan simbol R saja. Pembuka bunga dengan tombol Buka Undangan dilanjutkan cover isi sebelum scroll native. Tinggi section mengikuti isi; scrollbar disembunyikan dan frame HP desktop bersama dipertahankan. Program acara memiliki track horizontal dengan scroll-snap, fokus keyboard serta petunjuk geser; galeri memakai swipe/drag dan lightbox dengan namespace `bj`. Kalender menampilkan satu bulan penuh dalam zona waktu undangan, termasuk tahun kabisat. Maps, kalender, countdown, musik, salin rekening/alamat dan pesan berbagi menggunakan integrasi bersama. RSVP katalog merupakan simulasi yang diberi keterangan; respons publik tersimpan melalui Laravel.

Dashboard pelanggan mengikuti susunan master dan hak dari snapshot pesanan. Cover tidak menampilkan isian foto yang tidak digunakan; foto mempelai, tiap bab kisah, galeri, penutup dan poster video mengikuti isian masing-masing. Video prewedding memakai tautan YouTube. Informasi transportasi, penginapan dan catatan tamu bersifat opsional, diisi dalam section RSVP dan tampil sebagai accordion hanya jika terisi serta diizinkan paket. Konten kosong tidak otomatis diisi foto orang atau musik demo; flag dari browser tidak dapat mengaktifkan fitur paket yang tidak dimiliki.

Entrance visual berdurasi **3 detik untuk teks dan 3,6 detik untuk foto**, menggunakan transform/opacity setelah handoff pembuka. Maksimal sepuluh kelopak memakai satu sprite lokal dengan durasi jatuh 17–25 detik dan mengikuti status motion bersama: berhenti saat pembuka tertutup, video/lightbox aktif atau tab tersembunyi; hilang ketika animasi/dekorasi dinonaktifkan atau Reduced Motion aktif. Form, accordion dan kontrol tetap dapat langsung digunakan tanpa menunggu entrance. Tidak ada toolbar demo atau tombol pemutar mengambang.

Tujuh gambar dibuat melalui **image_gen bawaan**: kanopi, swag bunga, kelopak transparan, tekstur kertas, foto pasangan serta dua portrait fiktif. PNG sumber disimpan dalam `assets/generated`; tujuh WebP distribusi total **977.448 byte**. [Manifest aset Bleuet Jardin](./resources/invitations/themes/floral/bleuet-jardin-scroll/assets.manifest.json) mencatat prompt lengkap, provenance, dimensi dan hash. `build-assets.mjs` memeriksa alpha tiga cutout, membuat musik sintetis demo 24 detik, film foto ilustratif 6 detik serta thumbnail **1080 × 1350** dari dekorasi, font lokal dan data contoh yang sama. Thumbnail adalah komposisi stationery, bukan screenshot browser. Fontconfig untuk penggambaran thumbnail memakai cache dalam workspace dan konfigurasi diwariskan ke proses build agar pustaka font Windows tidak mencoba cache di luar proyek. Hasil distribusi Laravel tidak memerlukan folder digitalrimba, server Next.js tambahan atau dependency baru saat hosting.

Registrasi aktual menggunakan `php artisan rimba:themes-sync --theme=bleuet-jardin-scroll --no-interaction`: satu desain ditambahkan tanpa memulihkan desain yang dihapus admin. **13 tes PHP / 383 assertion dan 45 tes JavaScript lulus**; setelah penyesuaian dekorasi terakhir, 16 tes renderer terkait dijalankan ulang dan lulus. Typecheck 14 file / 0 error, build dan Pint lulus. Preview HTTP 200 memuat profil Warisan dan 14 section; desain ditemukan di halaman kedua kategori Floral. Renderer, thumbnail, stylesheet pembuka dan sepuluh aset manifest merespons HTTP 200, CSS distribusi memuat durasi 3/3,6 detik. Thumbnail telah diperiksa sebagai gambar lokal. Tampilan serta gerak browser desktop/mobile belum diperiksa langsung karena tool browser tidak tersedia; pengujian komponen memakai SSR dan simulasi interaksi.

## Master baru: Perle Azure — Elegan (12 November 2026)

**Perle Azure** (`perle-azure-scroll`) mengikuti referensi pengguna `C:/Users/Acer/Documents/Rimba/elegant 4.jpg`: putih mutiara, biru keabu-abuan, draperi sutra, bunga baby's breath/eucalyptus, foto oval, kalender bulanan serta formulir RSVP yang menyatu dengan stationery. Font lokal Playfair Display SC dan Mazzard dipertahankan. [Buka preview Perle Azure](http://127.0.0.1:8000/preview/perle-azure-scroll?to=Nama+Tamu). Source master ada di `resources/invitations/themes/elegant/perle-azure-scroll`; hasil distribusi Laravel ada di `public/assets/renderers/perle-azure-scroll`.

Preview katalog/admin membuka **14 section Warisan**: cover, salam, mempelai, kisah, akad, resepsi, rundown, dresscode, galeri, video, RSVP/ucapan, hadiah, turut mengundang dan penutup dengan simbol R saja. Pembuka berfoto oval di atas latar sutra dilanjutkan cover isi; scroll native, tinggi section mengikuti konten dan scrollbar preview disembunyikan. Preview tetap menggunakan frame HP bersama pada desktop. Galeri mendukung swipe/drag dan lightbox tanpa pemotongan jumlah foto; video pelanggan menggunakan tautan YouTube. Musik, countdown, maps/kalender, salin rekening/alamat, pesan berbagi dan RSVP memakai komponen serta endpoint Laravel yang sudah ada. RSVP katalog diberi keterangan simulasi; respons undangan publik tersimpan melalui backend.

Dashboard pelanggan mengikuti susunan master, termasuk foto cover, mempelai, kisah, penutup dan poster video. Informasi transportasi, akomodasi dan catatan tamu tetap opsional dalam section editor RSVP, ditampilkan sebagai accordion native di undangan hanya jika terisi dan hak paket mengizinkan. Konten tamu di-escape, dibatasi 1.000 karakter dan tidak dapat diaktifkan melalui flag pelanggan tanpa entitlement. Kalender menampilkan satu bulan penuh, menandai tanggal dalam zona waktu undangan, menangani tahun kabisat dan menyembunyikan tanggal yang tidak valid. Foto orang dan musik demo tidak dimasukkan otomatis ke data pelanggan yang kosong.

Animasi visual saat masuk area baca berdurasi **2,8 detik untuk teks dan 3,4 detik untuk foto**, memakai transform/opacity setelah handoff pembuka. Form, accordion, galeri dan kontrol video tidak menunggu animasi. Reduced Motion menampilkan konten langsung; tab tersembunyi, video serta lightbox mengikuti hook motion bersama. Tidak ada toolbar pengaturan demo atau tombol play mengambang.

Enam gambar baru dibuat melalui **image_gen bawaan**: foto pasangan, dua portrait fiktif, paviliun ilustratif, sutra dan botanical transparan. PNG sumber berada di `assets/generated`; enam WebP distribusi total **676.702 byte**. [Manifest aset Perle Azure](./resources/invitations/themes/elegant/perle-azure-scroll/assets.manifest.json) menyimpan prompt lengkap, dimensi, hash serta provenance. `build-assets.mjs` memakai sumber lokal, memeriksa alpha botanical dan menghasilkan musik sintetis demo 24 detik, film foto ilustratif 6 detik serta thumbnail **1080 × 1350**. Hasil build tidak memerlukan folder digitalrimba, server Next.js tambahan atau dependency baru saat hosting.

Registrasi aktual menggunakan `php artisan rimba:themes-sync --theme=perle-azure-scroll --no-interaction`: satu desain ditambahkan tanpa memulihkan tema yang pernah dihapus admin. **13 tes PHP / 383 assertion dan 43 tes JavaScript lulus**; typecheck 14 file / 0 error, build serta Pint lulus. Preview HTTP 200 memuat profil Warisan dan 14 section; desain ditemukan di halaman kedua kategori Elegan. Renderer, thumbnail, stylesheet pembuka dan sembilan aset manifest merespons HTTP 200; CSS distribusi memuat durasi 2,8/3,4 detik. Pengujian komponen menggunakan SSR dan simulasi interaksi; tampilan serta gerak desktop/mobile belum diperiksa langsung karena tool browser tidak tersedia.

## Master baru: Maison Monochrome — Elegan (12 November 2026)

**Maison Monochrome** (`maison-monochrome-scroll`) mengikuti referensi `C:/Users/Acer/Documents/Rimba/elegant 3.jpg`: fotografi monokrom, hitam–ivory, tepi perangko dan kertas sobek, foto polaroid, timeline berikon serta RSVP dengan panel gelap. Font lokal Playfair Display SC dan Mazzard dipertahankan. [Buka preview Maison Monochrome](http://127.0.0.1:8000/preview/maison-monochrome-scroll?to=Nama+Tamu). Source berada di `resources/invitations/themes/elegant/maison-monochrome-scroll`; distribusi Laravel di `public/assets/renderers/maison-monochrome-scroll`.

Preview katalog dan admin membuka **14 section Warisan**: cover, salam, mempelai, kisah, akad, resepsi, rundown, dresscode, galeri, video, RSVP/ucapan, hadiah, turut mengundang dan penutup dengan simbol R saja. Pembuka dilanjutkan cover isi sebelum section lainnya; scroll tetap native dan tinggi section mengikuti konten. Galeri mendukung swipe/drag serta lightbox, video pelanggan menggunakan tautan YouTube, dan fitur countdown, kalender, maps, musik, salin rekening/alamat serta berbagi memakai integrasi bersama. RSVP katalog merupakan simulasi; RSVP publik menyimpan respons melalui Laravel.

Dashboard pelanggan mengikuti urutan master dan hak pada snapshot pesanan. Foto cover, mempelai, kisah, penutup dan poster video mengikuti isian pelanggan tanpa menyisipkan foto orang atau musik demo ketika kosong. Informasi transportasi, akomodasi dan catatan tamu dikelompokkan dalam section RSVP agar tidak menambah langkah pengisian; masing-masing opsional, dibatasi 1.000 karakter dan hanya tersedia sesuai hak paket. Kolom kosong tidak ditampilkan pada undangan. Warna, teks, susunan acara, dresscode dan media tetap dapat disesuaikan melalui editor yang ada.

Animasi masuk memakai transform/opacity dengan durasi **2,8 detik untuk teks dan 3,4 detik untuk foto**, setelah pembuka selesai dan elemen memasuki area baca. Form, galeri serta kontrol video tetap diam. Reduced Motion menampilkan konten langsung; kondisi tab tersembunyi, video dan lightbox mengikuti hook bersama. Tidak ada tombol pengaturan demo atau pemutar mengambang.

Tujuh gambar dibuat melalui **image_gen bawaan**: foto pasangan, venue, detail meja, bunga ivory transparan, tekstur kertas dan dua portrait fiktif. PNG sumber disimpan di `assets/generated`; tujuh WebP distribusi berukuran total **725.030 byte**. [Manifest aset Maison Monochrome](./resources/invitations/themes/elegant/maison-monochrome-scroll/assets.manifest.json) mencatat prompt lengkap, dimensi, provenance dan hash. `build-assets.mjs` menggunakan sumber lokal, mempertahankan transparansi bunga, serta membuat musik sintetis demo 24 detik dan film foto ilustratif 6 detik. Thumbnail katalog/admin berukuran **1080 × 1350** mengikuti foto tema. Hasil build tidak memerlukan folder digitalrimba, server Next.js tambahan atau dependency baru saat hosting.

Registrasi aktual memakai `php artisan rimba:themes-sync --theme=maison-monochrome-scroll --no-interaction`: satu desain ditambahkan tanpa memulihkan tema yang dihapus admin. **12 tes PHP / 368 assertion dan 40 tes JavaScript lulus**, typecheck 13 file / 0 error, build serta Pint lulus. Preview HTTP 200 membawa profil Warisan dan 14 section; desain ditemukan pada halaman kedua kategori Elegan. Renderer, thumbnail, stylesheet pembuka dan sepuluh aset manifest diperiksa HTTP 200; CSS distribusi memuat durasi 2,8/3,4 detik. Pengujian komponen menggunakan SSR dan simulasi interaksi; tampilan serta gerak browser desktop/mobile belum diperiksa langsung karena tool browser tidak tersedia.

## Master baru: Villa Serene — Elegan (12 November 2026)

**Villa Serene** (`villa-serene-scroll`) mengikuti referensi pengguna `C:/Users/Acer/Documents/Rimba/elegant 2.jpg`: fotografi pasangan di tepian danau, kertas ivory bertepi sobek, warna taupe–olive, informasi lokasi di atas foto venue, timeline vertikal dan RSVP editorial. Font lokal Playfair Display SC dan Mazzard dipertahankan. [Buka preview Villa Serene](http://127.0.0.1:8000/preview/villa-serene-scroll?to=Nama+Tamu). Source master berada di `resources/invitations/themes/elegant/villa-serene-scroll`; hasil distribusi di `public/assets/renderers/villa-serene-scroll`.

Preview katalog dan admin menampilkan **14 section Warisan**: cover, salam, mempelai, kisah, akad, resepsi, dresscode, galeri, video, RSVP/ucapan, hadiah, rundown, turut mengundang dan penutup dengan simbol R saja. Scroll vertikal native, tinggi section mengikuti isi; cover tetap memenuhi layar. Galeri mendukung swipe/drag dan lightbox tanpa pemotongan jumlah foto. Video prewedding memakai tautan YouTube, musik mengikuti pembuka, dan maps/kalender, countdown, salin rekening/alamat, RSVP serta pesan berbagi memakai integrasi yang sudah ada. Form katalog merupakan simulasi yang diberi label; undangan publik menyimpan respons melalui endpoint Laravel.

Hak fitur mengikuti snapshot pesanan. Dashboard pelanggan mengikuti susunan master, termasuk foto cover, mempelai, bab cerita, penutup dan poster video; isi sambutan/penutup, dresscode, rundown, alamat kado, deadline RSVP dan pesan berbagi dapat diubah. Cover tanpa foto menampilkan nama dan isi kertas tanpa meninggalkan area foto kosong. Konten pelanggan yang kosong tidak diberi foto orang atau lagu demo secara otomatis.

Animasi masuk **2,6 detik untuk teks dan 3,2 detik untuk foto**, menggunakan transform/opacity setelah handoff pembuka dan masuk area baca. Reduced Motion serta kondisi tab tersembunyi, lightbox dan video dihormati. Form, galeri dan kontrol video tetap diam; tidak ada kontrol demo atau tombol play mengambang. Cover pembuka memakai fotografi dan kertas dengan tepi sobek, dilanjutkan cover isi sebelum bagian lainnya.

Enam aset dibuat melalui **image_gen bawaan**: foto pasangan, detail cincin/linen, venue resepsi, tekstur kertas dan dua portrait fiktif. PNG sumber disimpan di `assets/generated`; WebP distribusi total **820.222 byte**. Prompt lengkap, dimensi dan hash tercatat dalam [manifest aset Villa Serene](./resources/invitations/themes/elegant/villa-serene-scroll/assets.manifest.json); `build-assets.mjs` memakai sumber lokal untuk membuat ulang aset distribusi, musik sintetis demo dan film foto ilustratif 6 detik. Thumbnail katalog/admin 1080 × 1350 mengikuti foto tema. Tidak memerlukan folder digitalrimba, server Next.js tambahan, atau dependency baru saat hosting hasil build Laravel.

Registrasi aktual hanya `php artisan rimba:themes-sync --theme=villa-serene-scroll --no-interaction`: satu desain ditambahkan tanpa memulihkan tema yang dihapus admin. **11 tes PHP / 353 assertion dan 37 tes JavaScript lulus**, typecheck 13 file / 0 error, build dan Pint lulus. Preview/catalog diperiksa HTTP 200 dengan profil Warisan dan 14 section; aset lokal dan stylesheet pembuka juga diperiksa. Tampilan serta gerak browser desktop/mobile belum diverifikasi langsung karena tool browser tidak tersedia; pengujian komponen memakai SSR dan simulasi interaksi.

## Master baru: Swan Reverie — Elegan (12 November 2026)

**Swan Reverie** (`swan-reverie-scroll`) mengikuti gambar pengguna `C:/Users/Acer/Documents/Rimba/elegant 1.jpg`: taman olive berbentuk hati, lukisan danau dengan angsa, kertas ivory, portrait berbingkai oval hijau, busana taman dan rundown beralur melengkung. Font lokal Playfair Display SC dan Mazzard dipertahankan. [Buka preview Swan Reverie](http://127.0.0.1:8000/preview/swan-reverie-scroll?to=Nama+Tamu). Sumber berada di `resources/invitations/themes/elegant/swan-reverie-scroll`, seluruh hasil build di `public/assets/renderers/swan-reverie-scroll`; hosting tidak membutuhkan folder digitalrimba atau server Next.js tambahan.

Pembuka taman memakai tombol Buka Undangan, dilanjutkan cover isi dan scroll vertikal native. Empat belas section meliputi cover, salam, mempelai, kisah, akad, resepsi, dresscode, galeri, video, RSVP/ucapan, hadiah, rundown, turut mengundang dan penutup dengan simbol R saja. Kalender menampilkan satu bulan lengkap menurut Asia/Jakarta, termasuk tahun kabisat. Galeri mendukung swipe/drag dan lightbox tanpa pemotongan jumlah foto; YouTube prewedding, musik, maps, kalender, countdown, salin rekening/alamat kado, RSVP serta pesan berbagi memakai integrasi platform yang sudah ada. Form katalog diberi label simulasi; penyimpanan RSVP hanya pada undangan publik.

Katalog/admin memakai profil Warisan lengkap. Hak pelanggan mengikuti snapshot pesanan. Editor mengikuti urutan section master, termasuk foto sampul, portrait mempelai, foto per bab, poster video, foto penutup, alamat kado, deadline RSVP dan ucapan penutup. Mengganti data atau media pelanggan tidak memasukkan media demo ke undangan mereka. Animasi masuk hanya aktif sesuai hak animasi: **2,4 detik untuk teks dan 3 detik untuk foto**, setelah opening diserahkan dan elemen masuk area baca. Reduced Motion, tab tersembunyi, lightbox serta video dihormati. Form, galeri dan kontrol video tidak digerakkan sebagai satu panel. Tidak ada kontrol demo atau play mengambang.

Enam aset baru dibuat memakai **image_gen bawaan**: lukisan danau, taman hati, bingkai oval transparan, foto pasangan serta dua portrait fiktif. PNG sumber disimpan dalam `assets/generated`; enam WebP berjumlah **1.064.922 byte**. Prompt/brief, dimensi, alpha dan hash tercatat dalam [manifest aset Swan Reverie](./resources/invitations/themes/elegant/swan-reverie-scroll/assets.manifest.json); `build-assets.mjs` dapat membuat ulang format distribusi dari sumber lokal. Musik demo merupakan sintesis orisinal 24 detik, dan film ilustratif 6 detik dibuat dari foto master sendiri. Thumbnail katalog/admin 1080 × 1350 memakai lukisan tema, tanpa mengganti thumbnail unggahan admin.

Registrasi aktual hanya `php artisan rimba:themes-sync --theme=swan-reverie-scroll --no-interaction`; satu desain ditambahkan tanpa memulihkan desain yang dihapus admin. Validasi: **35 tes PHP / 515 assertion**, **51 tes JavaScript**, typecheck 14 file / 0 error, build dan Pint lulus. Preview menampilkan 14 section Warisan; katalog, thumbnail dan seluruh media lokal diperiksa HTTP 200. Dua ekspektasi tes lama disesuaikan dengan tautan YouTube dan resolver hook TypeScript. Pemeriksaan visual browser desktop/mobile dan gerak nyata belum dilakukan karena tool browser tidak tersedia; pengujian komponen menggunakan SSR dan simulasi interaksi.

## Dayak tanpa tombol mengambang (11 November 2026)

Tombol **Gerak** dan **putar/jeda musik** di sudut bawah master Dayak dihapus sesuai screenshot pengguna, termasuk state, komponen dan CSS khusus kontrol tersebut. AudioProvider tetap memutar musik sesudah pembuka dan menjedakannya ketika video diputar atau tab disembunyikan. Animasi section, dekorasi Warisan, Reduced Motion dan pengaturan animasi pemilik tetap berlaku. Tombol **Lihat undangan** pada cover dipertahankan untuk menuju isi undangan, begitu juga kontrol fungsional pada section lainnya. Renderer Dayak dibangun ulang; regresi mencakup ketiadaan kontrol mengambang pada katalog/editor/publik, audio, pembuka dan motion.

## Melayu tanpa tombol mengambang (11 November 2026)

Tombol **Animasi lengkap** dan tombol putar/jeda musik pada sudut bawah master Melayu dihapus sesuai screenshot pengguna, termasuk komponen kontrol musik dan CSS yang tidak dipakai. Preview katalog, preview editor dan undangan publik tetap menjalankan animasi sesuai hak/pengaturan dan preferensi Reduced Motion. Partikel Warisan dipertahankan. AudioProvider tetap memutar musik setelah gesture pembuka serta menjedakannya saat video diputar atau tab disembunyikan. Tombol fungsional di section undangan tetap tersedia. Renderer Melayu dibangun ulang; tes renderer dan motion mencakup penghapusan kontrol, keberadaan audio, partikel serta pengaturan animasi.

## Minimalis Burgundy tanpa tiga tombol mengambang (11 November 2026)

Sesuai screenshot pengguna, tombol **Coba warna & font**, kontrol musik dan kontrol video latar dihapus dari Minimalis Burgundy pada preview katalog, preview editor dan undangan publik. Panel, state pilihan demo dan CSS khusus kontrol yang tidak lagi digunakan ikut dihapus. Warna/font/bahasa yang tersimpan dari dashboard pelanggan tetap diterapkan sesuai hak paket; katalog memakai desain dasar master. Petunjuk **Gulir untuk membuka cerita** pada cover disusun vertikal dan rata tengah: teks di atas, ikon panah di bawah dengan jarak 8 px; animasi panah dipertahankan.

Musik tetap menunggu gesture pembuka undangan, lalu dijeda ketika video prewedding diputar atau tab disembunyikan. Video latar tetap looping dengan penghormatan Reduced Motion, hemat data, status pembuka dan visibilitas tab; pengaturan animasi pemilik tetap berlaku. Scroll, isi section dan interaksi RSVP/galeri tidak berubah. Typecheck Minimalis Burgundy lulus tanpa error dan renderer dibangun ulang. Pengujian renderer mencakup ketiadaan ketiga kontrol, audio, latar dan izin tampilan pelanggan.

## Logo footer Warm Narrative (11 November 2026)

Footer Warm Narrative memakai **simbol R saja**, sesuai revisi pengguna, dari aset `public/icon.png` tema yang sudah ada. Ukuran diperkecil menjadi **32 × 32 px**, terpusat dan berwarna putih pada latar footer. Footer tidak lagi bergantung pada pemicu animasi masuk dengan margin bawah negatif, yang dapat membiarkan elemen di ujung area baca tetap tersembunyi. Isi penutup dan animasi section lainnya dipertahankan; tidak ada teks atribusi tambahan. Salinan logo lengkap dari revisi sebelumnya dihapus karena tidak digunakan.

Bundle Warm Narrative dibangun ulang. Sebanyak **25 tes JavaScript** terkait footer seluruh master dan motion Warm Narrative lulus, termasuk logo brand yang sesuai, aset lokal serta footer yang tidak menunggu pemicu entrance. Pemeriksaan browser visual langsung belum dilakukan karena tool browser tidak tersedia.

## Video YouTube dan foto pelanggan 20 MB (11 November 2026)

Section video pada editor pelanggan sekarang meminta **tautan YouTube video prewedding**, tanpa unggahan file video baru. Format `youtube.com/watch`, `youtu.be`, Shorts, Live dan embed resmi diterima melalui HTTPS, lalu disimpan sebagai URL kanonis dalam `details.video_url`. Domain palsu, kredensial URL, port nonstandar, playlist dan ID tidak valid ditolak. Hak video tetap mengikuti snapshot paket pesanan. Mengosongkan tautan menyembunyikan video; berkas video lama tetap tersimpan dan dapat dihapus melalui kontrol media lama. Undangan lama yang belum mempunyai field tautan masih dapat menampilkan berkas videonya.

Seluruh master terintegrasi menggunakan komponen bersama `resources/invitations/_shared/components/InvitationVideo.tsx`. Poster dan tombol putar ditampilkan terlebih dahulu; iframe `youtube-nocookie.com` baru dimuat setelah tamu menekan putar. Musik latar dijeda ketika pemutar dibuka, dan iframe dihentikan ketika keluar layar atau tab disembunyikan. Tersedia tautan **Tonton di YouTube** jika pemilik video membatasi embed. Video demonstrasi lokal dan unggahan lama tetap memakai pemutar native. Video YouTube tidak digunakan sebagai latar video native Noir Vow atau Minimalis Burgundy. Template Blade bawaan juga mendukung embed YouTube. Gunakan video publik/unlisted dengan penyematan diizinkan; lihat [panduan resmi YouTube](https://support.google.com/youtube/answer/171780?hl=en).

Batas setiap foto pelanggan menjadi **20 MB**, termasuk galeri, foto mempelai, cover, foto cerita, penutup dan poster video. Validasi server, pemeriksaan sebelum submit, serta keterangan editor memakai batas yang sama. JPG/PNG/WebP dan batas dimensi 6000 × 6000 tetap berlaku; jumlah foto tetap mengikuti paket. Musik tetap maksimal 10 MB dan batas unggahan admin/bukti pembayaran tidak ikut berubah.

`Start-Rimba.ps1` membaca konfigurasi runtime baru: `upload_max_filesize=25M`, `post_max_size=512M` dan `max_file_uploads=24`. Batas aplikasi tetap 20 MB per foto; ruang POST mengakomodasi beberapa foto dalam satu penyimpanan. Hosting CGI/FPM mendapat nilai yang sama melalui `public/.user.ini`; konfigurasi server/proxy hosting juga perlu menerima ukuran request tersebut. **Server PHP yang sudah berjalan harus dimulai ulang** agar memakai nilai baru. Jika peluncur mendeteksi server eksternal pada port 8000, hentikan server tersebut dari terminal asal dengan Ctrl+C, lalu jalankan `./Start-Rimba.ps1`. Editor menampilkan batas efektif PHP sampai restart selesai. Pada environment lokal saja, endpoint `/up` melaporkan batas aktif lewat header `X-Rimba-Upload-Max-Bytes` dan `X-Rimba-Post-Max-Bytes`; header ini tidak dikirim di produksi.

Validasi: **71 tes PHP / 476 assertion** dan **136 tes JavaScript** terkait URL, hak paket, penyimpanan/preview, batas foto, galeri, pemutar dan musik lulus. Seluruh renderer dibangun ulang; typecheck Amour Lace dan Dayak tanpa error, Pint lulus. Pengujian interaksi komponen memakai lingkungan simulasi; pemutaran jaringan YouTube dan tampilan browser nyata belum diverifikasi karena tool browser tidak tersedia. Pada server lama yang diperiksa, batas PHP masih 2 MB / POST 8 MB; pengguna memilih melakukan restart sendiri.

## Thumbnail dashboard pelanggan mengikuti katalog (11 November 2026)

Kartu undangan pada dashboard pelanggan dan seluruh pilihan template pada editor kini memakai `Theme::catalogPreviewUrl()`, sumber yang sama dengan katalog dan pengelolaan desain admin. Thumbnail unggahan admin mendapat prioritas; jika tidak ada unggahan, gambar preview katalog bawaan tema digunakan. Perubahan, penghapusan dan pemulihan thumbnail mengikuti pengaturan admin tanpa menyalin gambar ke setiap undangan atau mengubah isi undangan pelanggan. Thumbnail yang sengaja dihapus admin tidak diganti kembali dengan gambar lama pada pilihan template.

Dimensi intrinsik gambar disamakan menjadi **1080 × 1350**, rasio CSS **4:5**, dengan posisi potong tengah yang konsisten. Implementasi berada pada `resources/views/dashboard.blade.php`, `resources/views/editor.blade.php`, `public/assets/rimba.css` dan `public/assets/invitation.css`. Pengujian `ThemeThumbnailTest` mencakup beberapa master, kesamaan URL katalog/dashboard/editor, serta siklus upload → ganti → hapus → pulihkan oleh admin; isi dan pilihan tema undangan tetap dipertahankan.

Validasi: **33 tes PHP / 308 assertion** terkait thumbnail dan customer workspace lulus; Pint lulus. Build npm root belum dapat dijalankan karena binary Vite belum tersedia. Pada lingkungan ini `public/hot` dan `public/build/manifest.json` tidak ada, sehingga layout memakai CSS statis yang diperbarui langsung; kedua stylesheet pada server telah diperiksa merespons HTTP 200 dan memakai rasio baru. Tidak mengubah dependensi atau melakukan sinkronisasi ulang database tema.

## Master baru: Amour Lace — Elegan (11 November 2026)

**Amour Lace** (`amour-lace-scroll`) mengikuti referensi pengguna `C:/Users/Acer/Documents/Rimba/elegant 1.jpg`: kertas ivory, renda transparan, sketsa manor, garis hati wine, fotografi editorial, dresscode pita dan RSVP espresso. Font lokal Playfair Display SC dan Mazzard dipertahankan. Preview: <http://127.0.0.1:8000/preview/amour-lace-scroll>. [Source dan panduan Amour Lace](./resources/invitations/themes/elegant/amour-lace-scroll/README.md).

Preview katalog/admin memakai **14 section Warisan**: cover, salam, mempelai, kisah, akad, resepsi, dresscode, galeri, video, RSVP/ucapan, hadiah, rundown, turut mengundang dan penutup dengan logo Rimba saja. Kalender pekan menandai tanggal pernikahan sesuai Asia/Jakarta; gallery mendukung swipe/drag/lightbox tanpa truncation; video/poster, musik, maps/kalender/countdown dan salin rekening/alamat terhubung ke komponen platform. Editor pelanggan mengikuti section master, termasuk foto sampul/mempelai/bab cerita/penutup/poster, alamat kado, deadline RSVP opsional serta pesan WhatsApp. Deadline merupakan pengingat tampilan, bukan scheduler pesan. Hak aktual tetap snapshot pesanan.

Animasi masuk dibuat lambat: **2,4 detik untuk teks dan 3 detik untuk foto**, dipicu setelah elemen masuk sekitar 72 px ke layar, setelah opening selesai. Native scroll dan interaksi form tetap responsif; Reduced Motion dihormati. Tidak ada panel Tampilan contoh atau tombol play mengambang. Mesin entrance digunakan bersama Linen Vow melalui `resources/invitations/_shared/lib/useSectionEntrance.ts`, dengan namespace atribut terpisah dan uji regresi. Kedua bundle dibuild ulang.

Tujuh aset visual baru dirender melalui `image_gen` bawaan: tekstur paper, renda, sketsa manor, foto pasangan, foto penutup dan dua portrait. WebP total **927.718 byte**; sumber PNG, prompt, dimensi dan hash tercatat di [manifest aset](./resources/invitations/themes/elegant/amour-lace-scroll/assets.manifest.json). Musik sintetis ilustratif dan film foto 6 detik disimpan lokal; thumbnail katalog/admin 1080 × 1350. Foto/identitas adalah demo fiktif dan tidak menggantikan media pelanggan yang kosong.

Registrasi aktual hanya `php artisan rimba:themes-sync --theme=amour-lace-scroll --no-interaction`, tanpa memulihkan template yang dihapus admin. Seluruh kebutuhan hosting berada dalam proyek Laravel; tidak membutuhkan folder digitalrimba, CDN tema, dependency atau server Next.js baru. Validasi: typecheck 14 source / 0 error, build dan Pint lulus, **16 tes PHP / 302 assertion** serta **50 tes JavaScript** lulus. Preview, bundle dan seluruh media lokal HTTP 200; hash bundle server cocok hasil build. Pemeriksaan gambar lokal dilakukan, tetapi tampilan/gerak browser desktop/mobile belum diverifikasi langsung karena tool browser tidak tersedia.

## Master baru: Linen Vow (11 November 2026)

**Linen Vow** (`linen-vow-scroll`, kategori Minimalis) mengikuti acuan pengguna `Minimalist 2.jpg`: stationery ivory, pita cocoa, benang tipis, nama mempelai besar dan foto editorial. Font lokal Playfair Display SC dan Mazzard dipertahankan. Preview: <http://127.0.0.1:8000/preview/linen-vow-scroll>. Source dan dokumentasi lengkap: [README Linen Vow](./resources/invitations/themes/minimalist/linen-vow-scroll/README.md).

Empat belas section meliputi cover, salam, mempelai, kisah, akad, resepsi, dresscode, galeri, video, RSVP/ucapan, hadiah, rundown, turut mengundang dan penutup dengan logo Rimba saja. Native scroll, animasi teks/foto, pita bergerak singkat, Reduced Motion, galeri swipe/drag/lightbox, kalender/maps/countdown, musik, copy rekening/alamat dan berbagi WhatsApp terhubung ke sistem yang sudah ada. Preview katalog/admin memakai Warisan lengkap; editor dan undangan pelanggan mengikuti hak snapshot pesanan, termasuk foto unlimited Warisan. Data/media demo tidak mengisi media pelanggan yang kosong.

Review screenshot 11 November 2026: panel **Tampilan contoh** serta kedua tombol play mengambang dihapus dari Linen Vow. Warna, font dan bahasa tetap dapat diubah melalui editor pelanggan. Entrance diperjelas menjadi **2,2 detik untuk teks / 2,8 detik untuk foto**, dengan pemicu 72 px di dalam reader. Cover juga dianimasikan setelah opening selesai dan kondisi awal sempat dirender. Entrance yang masih menunggu tidak dihabiskan ketika tab tersembunyi, galeri dibuka, atau video diputar. Gerak pita menjadi satu kali 4,8 detik. Native scroll dan kontrol video dalam section dipertahankan.

Enam aset visual baru dibuat dengan `image_gen` bawaan: kertas linen, pita transparan, foto pasangan, momen landscape dan dua portrait. Delivery WebP total 310.420 byte; PNG, prompt dan hash tercatat pada [manifest aset](./resources/invitations/themes/minimalist/linen-vow-scroll/assets.manifest.json). Musik sintetis original 24 detik dan film foto original 6 detik disimpan lokal. Thumbnail katalog/admin 1080 × 1350. Seluruh kebutuhan hosting berada di proyek ini; tidak memerlukan `digitalrimba`, CDN template atau server Next.js tambahan.

Registrasi dilakukan hanya untuk Linen Vow: `php artisan rimba:themes-sync --theme=linen-vow-scroll --no-interaction`. Registry katalog, allowlist renderer, metadata hak/section, field foto editor, opening minimalis dan deskripsi tema telah diperbarui. Build dan typecheck scoped berhasil. Pengujian integrasi serta server rendering dicatat pada [catatan implementasi](./resources/invitations/themes/minimalist/linen-vow-scroll/docs/IMPLEMENTATION_NOTES.md). Preview, bundle dan seluruh aset lokal merespons HTTP 200. Verifikasi visual browser desktop/mobile belum selesai karena peluncuran browser otomatis ditolak; pemeriksaan gambar lokal tidak dianggap sebagai pengujian browser.

Validasi Linen Vow: typecheck 13 source tanpa error; Pint lulus; **32 tes PHP / 1.876 assertion** dan **92 tes JavaScript** lulus. Cakupan meliputi tema baru, regresi Minimalis Burgundy, cover, profil Warisan, foto per section, galeri/lightbox, dan bridge origin/channel/RSVP.

Website katalog, pemesanan, dan pengelolaan undangan digital dengan dashboard pelanggan serta dashboard admin yang terpisah. **Status terakhir diperiksa: 11 November 2026.** Aplikasi sudah berjalan lokal; belum dipublikasikan ke hosting.

README ini mencatat kondisi implementasi saat ini. [SPEC.md](./SPEC.md) dan [CAPABILITY-MAP.md](./CAPABILITY-MAP.md) memuat acuan kebutuhan; [SETUP-STATUS.md](./SETUP-STATUS.md) menyimpan riwayat lingkungan dan pemeriksaan terdahulu. Angka tes dan konfigurasi lama pada dokumen tersebut merupakan catatan historis.

## Teknologi dan identitas

- PHP 8.4.15, Laravel 13.39.0, MySQL 8.0.30, dan PHPUnit 12.5.42 pada lingkungan yang diperiksa.
- Blade, Tailwind CSS 4, JavaScript aplikasi, dan Vite 8. Versi PHP/dependensi yang diizinkan tetap mengikuti `composer.json` serta `composer.lock`; versi frontend yang diminta ada di `package.json`.
- Master undangan terdaftar pada source dan memakai bundle komponen React/CSS asli yang dilayani Laravel, tanpa server Next.js terpisah saat hosting. Visibilitas katalog mengikuti pengaturan/penghapusan admin. Sumber master ada di `resources/invitations`; hasil build ada di `public/assets/renderers`. Laravel/MySQL menangani akun, paket, pengeditan, publikasi, media dan RSVP.
- Judul dan tagline hero memakai **Playfair Display SC**; teks isi memakai **Mazzard**. Font disajikan dari `public/assets/fonts`, tanpa bergantung pada Google Fonts.
- Identitas warna dipertahankan: hijau `#346739`, hijau gelap `#23472B`, ivory `#FAF9F6`, sage `#A9BDA8`, emas `#C6B28B`, arang `#26332A`, dan mist `#E4E9E1`.

## Pembaruan master Melayu — 9 November 2026

Master **Melayu** tersimpan di `resources/invitations/themes/adat/melayu`. **Taman revisi 3 dan animasi revisi 4** mengikuti pilihan pengguna: **taman Melayu dengan dekorasi bunga yang lebih penuh**. Tiga aset baru dirender melalui `image_gen` bawaan: taman dengan pelamin kayu dan jalan setapak, hamparan bunga bawah, serta kanopi bunga menggantung. PNG sumber tersimpan di akar folder Melayu; gambar website memakai `public/images/melayu-garden-v3.webp`, `melayu-flowerbed-v3.webp`, dan `melayu-canopy-v3.webp`, dengan total 1.027.492 byte. Dua lapisan bunga memiliki alpha transparan. Seluruh aset asli dan revisi sebelumnya dipertahankan sebagai sumber; dekorasi utama memakai gambar taman versi 3; kelopak melati dan daun untuk animasi disimpan lokal sebagai aset versi 4. Prompt lengkap, alat pembuat, dimensi, dan hash PNG/WebP dicatat pada `assets.manifest.json`. Palet zamrud–gading–emas serta font lokal Playfair Display SC dan Mazzard dipertahankan.

Struktur isi mengacu Pavilion Romance: pembuka, salam, mempelai, kisah, akad, resepsi, dresscode, galeri, video, RSVP, amplop, susunan acara, turut mengundang, dan penutup. Cover menampilkan suasana taman penuh; lapisan terang pada bagian teks menjaga keterbacaan. Bunga tumbuh dari tepi bawah dan menggantung dari atas, dipisahkan dari isi serta foto pelanggan. Foto mempelai lebih dominan; cerita memakai urutan bab dan foto portrait/landscape; acara menonjolkan tanggal, countdown, dan tautan lokasi; dresscode menampilkan swatch bernama; video mempertahankan rasio alaminya; RSVP memiliki label dan area sentuh yang jelas; susunan acara memakai timeline; keluarga dan penutup berada dalam komposisi taman yang sama. Galeri swipe/lightbox, kalender, musik, amplop digital, serta footer Rimba tetap tersedia. Animasi masuk mengikuti Reduced Motion, tanpa memerlukan tombol lanjut antarsection.

**Animasi revisi 4:** heading, teks, foto mempelai, bab cerita, tanggal, countdown, swatch, agenda dan footer muncul sebagai elemen terpisah dengan stagger 70 ms (maksimum 350 ms). Durasi naratif 650?1.400 ms mengikuti jenis elemen; tombol tetap responsif sekitar 140 ms. Reading container, formulir dan ancestor galeri/lightbox tetap diam. Bunga masuk dari sisi berbeda, artwork berayun pelan dan depth saat scroll dibatasi 12?16 px. Preview Warisan menampilkan maksimal 12 partikel pada desktop / 8 pada mobile, memakai kelopak melati render baru `public/images/melayu-jasmine-petal-v4.webp` (6.380 byte) dan salinan daun lokal `melayu-leaf-v4.webp`. Prompt/hash/provenance ada pada `assets.manifest.json`; PNG kelopak sumber dipertahankan. Arah gerak mengambil prinsip lapisan dari referensi Ansel & Varo (`https://anselvaro.katsudoto.id/554904?mode=DREAMBOARD`), tanpa menyalin aset maupun mengklaim timing referensi telah diamati langsung.

Animasi baru dimulai setelah cover terbuka, berhenti ketika tab tersembunyi, scene keluar viewport, lightbox dibuka atau video diputar, serta pulih setelah video gagal/dihentikan. Rich ambient mengikuti hak custom style pada snapshot paket. Editor privat dan pengaturan animasi yang dinonaktifkan pemilik tetap statis. Preferensi Reduced Motion perangkat menghasilkan fade ringan; tombol katalog **Animasi: lengkap / ringan** memberi pilihan eksplisit untuk mencoba seluruh gerak preview. Perubahan preferensi perangkat mengembalikan pilihan ke default yang aman. Cleanup melepas observer, listener, atribut dan frame; scroll tidak memiliki loop JavaScript saat diam.

Perbaikan scroll: CSS sebelumnya mengatur `#root`, sedangkan dokumen Laravel memakai `#rimba-renderer-root`. Rantai tinggi `html → body → root → master → slideshow → reader` kini dibatasi ke viewport agar isi digulir secara native. Khusus Melayu, roda mouse pada panel kiri/kanan desktop diteruskan ke reader setelah cover selesai dibuka. Zoom, gestur horizontal, kontrol input, dan panel yang isinya memang masih bisa digulir tidak diambil alih. Lapisan dekorasi samping berada dalam wrapper terpotong tersendiri agar tidak menambah tinggi area gulir. Editor privat tetap melewati cover; katalog dan undangan publik tetap memerlukan tombol Buka Undangan.

Katalog dan admin memakai preview Warisan lengkap, foto ilustratif, serta media contoh lokal. Editor pelanggan mengikuti section template, termasuk foto tiap bab cerita, foto penutup, dan poster video. Data pelanggan, media, publikasi, RSVP, dan akses fitur tetap mengikuti snapshot paket pesanan; foto dan musik demo tidak menggantikan data pelanggan yang kosong. Thumbnail katalog/admin berukuran **1080 × 1350**. Preview: `/preview/melayu`.

```powershell
node resources/invitations/themes/adat/melayu/scripts/build-assets.mjs
node resources/invitations/themes/adat/melayu/scripts/build-thumbnail.mjs
node resources/js/build/build-renderers.mjs melayu
php artisan rimba:themes-sync --theme=melayu --no-interaction
php artisan test --compact tests/Feature/MelayuIntegrationTest.php
node --test tests/melayu-renderer.test.mjs tests/melayu-motion.test.mjs
```

Registrasi hanya untuk `melayu`, sehingga desain lain yang dihapus admin tidak ditambahkan kembali. Build memakai dependensi renderer yang sudah tersedia, tanpa paket baru dan tanpa server Next.js terpisah saat hosting. Pemeriksaan otomatis mencakup alur katalog/admin/editor/publikasi/RSVP, batas paket, pemisahan data contoh, keamanan URL, dan integritas aset. Penilaian visual langsung di browser belum terverifikasi pada sesi ini; thumbnail hasil build telah diperiksa.

Verifikasi revisi animasi 4: build dan pemeriksaan TypeScript berhasil tanpa diagnostik. **21 tes PHP / 1.215 assertion** untuk Melayu, opening, dan profil preview katalog serta **83 tes JavaScript** terkait lulus. Cakupannya meliputi regresi tinggi reader, penerusan roda mouse setelah cover, batas panel, zoom, galeri, keamanan bridge, dan data pelanggan. CSS dan JavaScript yang dilayani server telah diperiksa mengandung perbaikan scroll; preview, bundle JS/CSS, kelopak dan daun versi 4 merespons HTTP 200. Thumbnail baru 1080 × 1350 telah diperiksa secara visual. Percobaan browser headless berhenti pada timeout CDP `Page.enable` / `Target.createTarget`, sehingga perilaku mouse nyata dan tampilan desktop/mobile belum dapat dikonfirmasi langsung di browser pada sesi ini. Berkas dan data master lain dipertahankan.

## Pembaruan Insang Kencana - efek emas Warisan (10 November 2026)

Dua aset tambahan dibuat memakai alat bawaan `image_gen`: ornamen gantung emas dengan detail kisi dan manik zamrud, serta serpihan daun filigree emas. Keduanya mengikuti identitas hijau-emas Insang Kencana. Sumber PNG tersimpan di `resources/invitations/themes/adat/insang-kencana/assets/source/imported`; WebP transparan untuk website berada di `public/images` dalam direktori tema yang sama. File `warisan-assets.manifest.json` mencatat prompt lengkap, asal, ukuran dan hash masing-masing PNG/WebP. Total dua WebP hanya **37.936 byte**; aset asli tema dipertahankan.

Layer tambahan menampilkan dua ornamen gantung yang berayun pelan serta maksimal delapan serpihan jatuh di desktop atau empat pada mobile. Efek mulai setelah cover terbuka; berhenti ketika tab tersembunyi, dialog galeri terbuka atau video native diputar; dan kembali setelah video dihentikan, selesai atau gagal. Tombol **Jeda efek emas / Aktifkan efek emas** mengatur efek tambahan. Reduced Motion perangkat menonaktifkannya secara default, termasuk saat pemilik mengaktifkan animasi; tamu dapat memilih mengaktifkan efek emas secara eksplisit. Scroll, input, musik dan konten section tidak diambil alih. Partikel lama disembunyikan hanya pada render premium agar tidak menumpuk dengan layer baru.

Katalog/admin memakai profil preview Warisan lengkap. Pada undangan pelanggan, hak efek berasal dari `orders.plan_snapshot.limits.custom_style`, bukan nama paket atau parameter URL. Editor privat dan pengaturan animasi yang dimatikan pemilik tetap tanpa layer baru. Tidak diperlukan migrasi, sinkronisasi ulang daftar tema, paket NPM baru atau server renderer terpisah. Preview: `/preview/insang-kencana`.

```powershell
node resources/invitations/themes/adat/insang-kencana/scripts/build-warisan-assets.mjs
node resources/js/build/build-renderers.mjs insang-kencana
node --test tests/insang-warisan-effects.test.mjs tests/invitation-scroll-gallery.test.mjs tests/renderer-build.test.mjs
php artisan test --compact tests/Feature/InsangKencanaIntegrationTest.php tests/Feature/CatalogPreviewProfileTest.php tests/Feature/WorkspaceThemeIntegrationTest.php tests/Feature/InvitationOpeningTest.php
```

Verifikasi: build renderer berhasil, TypeScript komponen baru tanpa diagnostik, **35 tes JavaScript** dan **34 tes PHP / 1.259 assertion** lulus; Pint lulus pada PHP yang diubah. Pengujian mencakup entitlement paket, cover gate, Reduced Motion, pause/resume, cleanup, sumber aset lokal, transparansi/hash, galeri dan profil preview. Endpoint preview, bundle JS/CSS, serta kedua WebP merespons HTTP 200 dan bundle memuat efek baru. Aset render sudah diperiksa; tampilan dan gerak akhir desktop/mobile belum dapat diverifikasi langsung melalui browser pada sesi ini.

### Section video Insang Kencana (10 November 2026)

Section video kini memakai komposisi hijau-emas dengan heading, bingkai geometris, nama pasangan dan keterangan singkat. Pemutar native tetap mendukung kontrol keyboard, layar penuh serta playback inline pada ponsel, tanpa autoplay. Foto poster berasal dari `sectionPhotos.video` (isian Foto poster video pada editor), terpisah dari galeri. Preview editor memperbarui nama dan poster melalui key konfigurasi video pada memo section. Video portrait/landscape mengikuti metadata dan memakai `object-fit: contain`, bukan memotong rekaman.

Video berhenti ketika keluar reader atau tab disembunyikan, tanpa melanjutkan otomatis. Sumber kosong/tidak aman tidak menghasilkan section kosong; kegagalan pemutaran menampilkan pesan dan tombol Coba lagi. Heading serta keterangan memakai reveal tema yang sudah tersedia; pemutar dan kontrolnya tidak diberi transform masuk. Aset, font, palet, hak paket dan alur unggahan tetap mengikuti sistem yang ada. Implementasi ada di `src/components/sections/VideoSection.tsx` dan `src/app/video.css` dalam folder tema. Build ulang: `node resources/js/build/build-renderers.mjs insang-kencana`.

Verifikasi perubahan video: **40 tes JavaScript** terkait lulus (termasuk lima tes baru `tests/insang-video.test.mjs`), **4 tes PHP / 50 assertion** integrasi Insang Kencana lulus, TypeScript komponen video tanpa diagnostik dan build renderer berhasil. Pengujian mencakup poster khusus section, URL media tidak aman, rasio portrait, retry, lifecycle pemutaran dan pemisahan foto galeri. Endpoint preview serta bundle merespons HTTP 200. Tampilan akhir dan interaksi pemutar belum diverifikasi langsung melalui browser pada sesi ini.

## Pembaruan Dayak - pembuka, portrait dan animasi revisi 2 (10 November 2026)

Pembuka sebelum kata sambutan memakai ilustrasi sungai, hutan dan rumah panjang baru `dayak-opening-v2.webp`, tanpa portal besar yang membatasi foto. Nama dan tanggal berada di bawah foto sehingga tetap lengkap ketika panjang; cover tanpa foto tidak menyisakan bingkai kosong. Latar baru juga dipakai pada cover Buka Undangan dan panel samping desktop agar suasananya konsisten. Bingkai mempelai diganti dengan garis matte ringan dan aset sudut `dayak-portrait-spray-v2.webp`: kayu berukir, anggrek ivory, daun serta rumbai manik kecil. Foto kini mengisi hampir seluruh bingkai, dengan inset 8 px; ornamen hanya berada di sudut bawah, bukan menutup bidang wajah.

Ketiga aset revisi 2 dibuat dengan alat bawaan `image_gen`, termasuk `dayak-forest-leaf-v2.webp` untuk efek daun jatuh. Sumber PNG ada di `resources/invitations/themes/adat/dayak/assets/generated`, hasil WebP ada di `public/images` dalam folder tema yang sama. Total WebP tambahan **256.536 byte**; ornamen sudut dan daun mempertahankan alpha transparan. Prompt lengkap, alat, ukuran, hash sumber/delivery dan provenance ada pada `assets.manifest.json`; seluruh aset lama dipertahankan. Pipeline optimasi: `node resources/invitations/themes/adat/dayak/build-assets-v2.mjs`.

Gerak masuk naratif diperlambat menjadi 1.100 ms untuk judul, 1.200 ms untuk teks, 1.400 ms untuk foto dan 1.600 ms untuk ilustrasi landscape, dengan fade 900 ms dan stagger terbatas. Tombol/form tetap responsif, scroll mouse/touch tetap native, dan reveal tidak diputar ulang terus-menerus. Animasi dekoratif Warisan memakai context hak `entitlements.customStyle` yang berasal dari snapshot pesanan: maksimal enam daun di desktop atau tiga di mobile per section, foliage berayun, kedalaman foto/landscape serta ornamen sudut berayun halus. Paket tanpa hak tersebut tidak merender daun maupun kontrol ambient; preview katalog/admin tetap memakai profil Warisan lengkap.

Efek menunggu state cover benar-benar terbuka, berhenti di tab tersembunyi, section tak terlihat, lightbox terbuka, video native diputar atau tombol Jeda dipilih. Pause/error/ended video melepaskan penghentian dekorasi. Reduced Motion dan pengaturan pemilik yang mematikan animasi tetap dihormati; editor privat tetap statis. Cleanup melepas observer, listener, atribut dan frame masuk; callback terlambat tidak mengaktifkan ulang efek setelah unmount.

```powershell
node resources/invitations/themes/adat/dayak/typecheck.mjs
node resources/js/build/build-renderers.mjs dayak
node --test tests/dayak-renderer.test.mjs tests/invitation-scroll-gallery.test.mjs tests/renderer-build.test.mjs
php artisan test --compact tests/Feature/DayakIntegrationTest.php tests/Feature/InvitationOpeningTest.php tests/Feature/CatalogPreviewProfileTest.php
```

Verifikasi: TypeScript 16 source tanpa error, build berhasil, **42 tes JavaScript** dan **19 tes PHP / 1.101 assertion** lulus; Pint lulus pada PHP yang diubah. Preview `/preview/dayak`, bundle JS/CSS serta ketiga aset baru merespons HTTP 200. CSS terkompilasi memuat durasi baru (1,1–1,6 detik) dan efek daun. Aset render telah diperiksa, tetapi layout dan gerakan akhir di browser desktop/mobile belum diverifikasi langsung pada sesi ini. Tidak ada dependensi baru, migrasi atau sinkronisasi ulang katalog/database.

## Preview katalog dalam frame ponsel (10 November 2026)

Seluruh preview master katalog dan preview admin di tab terpisah memakai frame ponsel burgundy dari aset yang diberikan pengguna. Pada desktop mulai 1024 px, layar preview berada di tengah dengan backdrop thumbnail tema yang diburamkan; panel informasi samping tidak tampil di dalam preview. Cover Buka Undangan, loading/retry dan renderer yang sudah ada berada pada viewport ponsel yang sama. Frame merupakan lapisan gambar dekoratif dengan `pointer-events: none`, sehingga tombol, scroll, musik, video dan form tetap dioperasikan langsung. Tidak ada renderer kedua atau iframe tambahan untuk efek blur.

Pada mobile/tablet, bingkai perangkat dan backdrop disembunyikan; layar undangan memakai lebar/tinggi area preview penuh. Desktop dengan jendela pendek mengizinkan area luar digulir agar bagian bawah perangkat tidak terpotong. Responsif cover memakai named size container `rimba-preview` dan unit `cqw`/`cqh`, sehingga aturan mobile mengikuti ukuran layar di dalam frame, bukan lebar browser desktop. Hover dan Reduced Motion tetap memakai media query kemampuan perangkat. Undangan pelanggan yang diterbitkan, preview privat editor dan preview admin embedded mempertahankan layout masing-masing.

PNG sumber disalin ke `resources/invitations/_shared/iphone-preview-burgundy.png`; asset deployment `public/assets/invitation-phone-burgundy.webp` berukuran **784 x 1600**, **30.508 byte**, dengan lubang layar alpha transparan. Untuk membangun ulang optimasinya, jalankan `node resources/js/build/build-preview-phone-asset.mjs`; tidak ada ketergantungan ke folder sumber di luar proyek saat hosting. Pembungkus bersama berada di `resources/views/components/invitation-preview-phone.blade.php` dan styling di `public/assets/invitation-preview-phone.css`. Tidak ada dependensi baru, migrasi atau perubahan data katalog.

Verifikasi: **59 tes PHP / 2.026 assertion** terkait desktop, cover, profil katalog, renderer React, preview editor dan admin serta **9 tes JavaScript** terkait preview lulus. Pint lulus. Preview Dayak dan CSS/WebP yang disajikan server merespons HTTP 200; alpha pusat frame tetap 0. Percobaan inspeksi browser berhenti pada timeout CDP `Page.enable`, sehingga hasil visual desktop/mobile dan interaksi perangkat nyata belum terverifikasi langsung pada sesi ini.

### Scrollbar Prada Melati (10 November 2026)

Scrollbar vertikal yang menutupi sisi kanan preview Prada Melati disembunyikan melalui `scrollbar-width: none` dan pseudo-element WebKit pada root dokumen serta reader tema. Area gulir dan `overflow-y: auto` tetap dipertahankan; perubahan hanya tampilan indikator, tanpa mengubah listener/gestur scroll. Source ada di `resources/invitations/themes/adat/prada-melati/src/app/globals.css`, dan renderer sudah dibangun ulang khusus `prada-melati`. CSS yang disajikan server merespons HTTP 200 serta memuat aturan baru; 22 tes JavaScript interaksi scroll/galeri terkait lulus. Pemeriksaan ini belum mengonfirmasi tampilan akhir secara langsung melalui browser.

### Scrollbar tujuh master dan pemusatan cover preview (10 November 2026)

Scrollbar reader Minimalis Burgundy, Olive Vow, Sage Amour, Lentera Xi, Roseraie, Melayu dan Dayak kini disembunyikan seperti Prada Melati, termasuk gutter yang sebelumnya menyisakan ruang di kanan. Aturan memakai selector reader masing-masing tema, `scrollbar-width: none`, `scrollbar-gutter: auto` dan pseudo-element WebKit. Root dokumen juga tidak menampilkan rail; overflow, scroll mouse/sentuh/keyboard serta galeri tetap memakai perilaku native. Ketujuh renderer sudah dibangun ulang tanpa menyinkronkan database katalog.

Review kode menemukan kesalahan pada konversi aturan responsif sebelumnya: sembilan deklarasi tertulis `@containerrimba-preview`, sehingga browser mengabaikannya. Semuanya diperbaiki menjadi `@container rimba-preview`; tiga tes regresi baru di `tests/preview-cover-layout.test.mjs` memastikan aturan bernama valid. Ini memulihkan susunan mobile cover di dalam frame desktop. Pembungkus preview juga memusatkan kelompok nama, tanggal, sapaan dan tombol pada seluruh cover; alignment memakai safe centering agar isi panjang tetap bisa digulir dari atas. Cover cinematic memakai lapisan keterbacaan yang sesuai dengan teks tengah. Scrollbar overlay cover disembunyikan tanpa mematikan overflow. Cover isi Minimalis Burgundy dan Melayu dipusatkan pula; ornamen, media, font, warna dan kontrol tetap mengikuti tema.

Verifikasi: **29 tes JavaScript** dan **25 tes PHP / 1.709 assertion** terkait scroll, galeri, build, cover, desktop dan profil katalog lulus. Seluruh tujuh CSS renderer merespons HTTP 200 dan memuat aturan scrollbar/gutter baru; stylesheet cover yang disajikan server memuat sintaks container yang sudah diperbaiki serta alignment baru. Pembukaan browser headless untuk inspeksi visual ditolak oleh kebijakan izin lingkungan sesi, sehingga hasil layout/interaksi akhir belum dapat dikonfirmasi langsung pada browser/perangkat.

## Footer undangan hanya logo Rimba (10 November 2026)

Seluruh 16 master pada semua kategori kini menampilkan logo Rimba saja di bagian kredit footer, tanpa tulisan “Dibuat oleh”, “Created by”, “Made by” atau wordmark teks pengganti logo. Label aksesibilitas tetap **Rimba Digital** melalui alt/role gambar dan aria-label. Pesan penutup pelanggan, nama pasangan, kontrol bagikan, bahasa dan pengaturan preview tetap terpisah dari bagian kredit. Perubahan berlaku pada renderer katalog, admin, editor dan undangan terbit tanpa mengubah hak paket maupun data pelanggan.

Roseraie dan Modern Editorial yang sebelumnya memakai teks brand mendapat logo lokal `public/icon.png` dari aset Rimba yang sudah digunakan Twilight Castle. Komponen bersama `resources/invitations/_shared/components/RimbaLogo.tsx` menampilkan siluet logo mengikuti `currentColor`, sehingga kontrasnya mengikuti tema; komponen ini dipakai footer bersama dan dua master tersebut. Footer legacy mempertahankan varian logo/filter tema masing-masing. Footer undangan native/impor berbasis Blade juga memakai logo melalui mask gambar lokal `/assets/logo.png`; kredit “Dengan cinta, Rimba / With love, Rimba” dihapus. Tidak ada logo baru yang digambar ulang atau dependensi tambahan.

Seluruh renderer, termasuk bundle preview sumber floral, sudah dibangun ulang dengan `node resources/js/build/build-renderers.mjs`. Tidak ada sinkronisasi atau perubahan isi database katalog. Tes baru `tests/invitation-brand-footer.test.mjs` memeriksa footer seluruh 16 master dalam ID/EN, memastikan hanya logo yang terlihat, label aksesibel tersedia dan aset ikon ikut dikemas. Ekspektasi lama yang mewajibkan teks kredit diperbarui sesuai perilaku baru, dengan pengujian pesan penutup dan kontrol tetap dipertahankan.

Verifikasi: **182 tes JavaScript** terkait footer/rendering/interaksi dan **29 tes PHP / 1.212 assertion** terkait native footer, preview, desktop, profil katalog dan integrasi master lulus. Pint lulus. Seluruh 16 endpoint `icon.png` merespons HTTP 200; bundle Roseraie dan Modern Editorial yang disajikan server telah memuat logo baru. Build berhasil; hasil visual akhir di browser belum diverifikasi langsung pada sesi ini.

## Fitur yang sudah tersedia

| Area | Implementasi saat ini |
| --- | --- |
| Cover master | Seluruh master memakai cover Buka Undangan pada katalog/admin dan undangan terbit. Renderer menunggu gestur pembuka; editor pelanggan melewati gate. Setelah dibuka, isi tetap scroll. Ketiga floral dan Warm Narrative memakai gerbang dua daun, buket atas dan gorden kain ivory pada desktop/mobile; Warm Narrative menggunakan rangkaian Sakura aslinya. Kelopak Warisan, kontrol jeda dan Reduced Motion tersedia. |
| Layout desktop undangan | Preview katalog/admin di tab terpisah memakai frame ponsel burgundy dan latar buram mulai 1024 px. Undangan pelanggan terbit tetap memakai sapaan tamu di kiri, reader di tengah (360–500 px), serta pasangan/tanggal di kanan. Mobile/tablet memakai reader penuh. Pembungkus bersama berlaku otomatis pada master baru. |
| Dekorasi samping floral | Soft Bloom, Pavilion Romance, Roseraie dan Warm Narrative meneruskan latar taman cover, rangkaian bunga besar dan gorden ivory ke panel kiri/kanan halaman isi. Teks memiliki latar terang lembut untuk keterbacaan. Dekorasi samping hanya tampil pada desktop, terpisah dari reader dan lapisan cover. |
| Beranda | Navbar tetap dengan menu mobile, hero foto dan gradasi, manfaat, proses, ulasan dalam kotak, pengantar katalog, paket, FAQ, footer, pilihan ID/EN, dan animasi masuk dengan dukungan reduced motion. |
| Ulasan | Nama pasangan → rating → teks; bergantian sekitar 3,5 detik dan berulang tanpa tombol/angka navigasi. Konten diatur admin; tidak ada testimoni palsu yang dibuat otomatis. |
| Katalog | Thumbnail portrait 1080 x 1350 (4:5) tanpa deskripsi singkat, dengan sudut kartu 2 px. Empat template per baris pada desktop mulai 1024 px dan dua pada layar lebih kecil; delapan item per halaman, filter kategori, preview langsung, serta pemulihan posisi saat kembali dari preview. |
| Akun pelanggan | Daftar/masuk dengan email dan kata sandi, tampilkan/sembunyikan kata sandi, tetap masuk, verifikasi email, serta pemulihan kata sandi. Login Google dinonaktifkan secara default. |
| Checkout | Pilih tema/paket, isi data awal, ringkasan harga dan batas paket; nilai transaksi ditentukan server. Ketentuan paket disalin ke pesanan agar perubahan admin tidak mengubah pembelian lama. |
| Harga paket & panduan | Harga sebelum diskon dicoret di atas harga jual apabila lebih tinggi. Fitur bersama berada di atas kartu, dengan tombol Baca panduan pemesanan di dalam panelnya. Kartu paket dapat digeser horizontal pada mobile; desktop tiga kolom. Panduan publik dapat dicetak/disimpan sebagai PDF. Admin mengatur harga dan isi panduan melalui menu Paket. |
| Pembayaran | Tiga mode: akses langsung, simulasi lokal, atau integrasi Midtrans QRIS. Status transaksi, sinkronisasi, validasi webhook, dan struk tersedia; layanan pembayaran nyata belum diuji dengan kredensial merchant. |
| Dashboard pelanggan | Ringkasan undangan, status draf/terbit, tema, paket, masa aktif, tautan pembayaran/struk, dan akses editor sesuai hak pesanan. |
| Editor | Pengisian per section undangan dengan satu bagian aktif: Sampul, Salam, Mempelai, Akad & Resepsi, Kisah Kami per bab, Dresscode, Galeri, Video, Amplop, Susunan Acara, Turut Mengundang dan Penutup sesuai template/paket. Navigasi kiri desktop, pemilih bagian mobile, preview langsung, data/file tetap ada saat berpindah, serta bagian salah dibuka otomatis. Pilihan template, musik dan tampilan terpisah dari isi undangan. |
| Isi undangan | Data pasangan, tanggal/jam/lokasi, peta, galeri, katalog musik, bahasa ID/EN, countdown, kalender, amplop digital, RSVP, dan ucapan. Cerita, unggah musik/video, warna/font, rundown, serta personalisasi dibatasi paket. |
| Publikasi | Draf privat, preview untuk pemilik, tautan publik `/u/{slug}`, batalkan publikasi, masa aktif sejak pertama terbit, dan penolakan akses saat kedaluwarsa. |
| Admin | Login/guard sendiri; ringkasan dan halaman Pesanan, Paket, Desain Undangan, Musik, Konten Beranda, Kontak, serta Pelanggan. Daftar memakai pencarian/filter/pagination sesuai kebutuhan. |
| Desain undangan admin | Daftar dengan thumbnail, pencarian nama/alamat, filter kategori/status, dan halaman tambah/edit terpisah. Mendukung desain bawaan, impor ZIP Rimba/ekspor HTML WordPress, pratinjau desain tersembunyi, unduhan contoh, serta penghapusan permanen desain yang belum digunakan pelanggan. |
| Konten beranda | Edit satu bagian per halaman, tambah/hapus FAQ dan ulasan, rating 1–5, validasi per kolom, serta penggantian foto hero. Simpan satu bagian mempertahankan bagian lainnya. |
| Verifikasi demo | Admin dapat memverifikasi email pelanggan yang belum terverifikasi melalui menu Pelanggan, khusus environment `local`/`testing`; tindakan dicatat di log dan tidak mengirim email. |

Template bawaan merupakan implementasi internal dengan varian desain. Template luar dapat disesuaikan ke format ZIP Rimba atau format ekspor HTML WordPress di bawah. Sistem mengolah HTML/CSS dan gambar lokal; URL preview, PHP, plugin, dan database WordPress tidak dijalankan atau disalin otomatis.

## Alur pelanggan dan aturan paket

1. Jelajahi katalog dan buka Live Preview sebagai tamu.
2. Pilih paket/tema, masuk atau daftar, lalu verifikasi email.
3. Simpan checkout. Tujuan berikutnya mengikuti mode pembayaran di bawah.
4. Setelah akses aktif, edit data dan template melalui dashboard. Preview langsung menampilkan perubahan teks sementara; pilih **Simpan Perubahan** untuk menerapkannya pada undangan.
5. Lengkapi tanggal serta lokasi, terbitkan undangan, lalu bagikan tautannya. Nama tamu dapat ditambahkan melalui `?to=Nama+Tamu`.
6. Pantau RSVP/ucapan dan perbarui undangan selama masa aktif.

**Satu akun hanya dapat membuat satu undangan; paket tidak dapat di-upgrade.** Pergantian template tetap tersedia untuk tema aktif. Harga, batas foto, dan hak fitur mengikuti snapshot saat checkout, bukan konfigurasi paket terbaru. Nama awal paket adalah Kenangan, Kisah, dan Warisan; nilainya dapat diubah admin. Batas foto kosong berarti tanpa kuota total aplikasi, tetapi batas ukuran dan jumlah unggahan per permintaan tetap berlaku.

Masa aktif dimulai pada publikasi pertama, tidak berulang saat diterbitkan kembali dan tetap berjalan ketika undangan dijadikan draf. Durasi kosong berarti tanpa tanggal kedaluwarsa. Durasi yang dapat diatur admin sampai 100 tahun; `invitations.expires_at` kini menggunakan `DATETIME` agar tanggal setelah Januari 2038 dapat disimpan pada MySQL 8.

Ketentuan awal yang dipasang oleh seeder:

| Paket | Harga awal | Masa aktif sejak pertama terbit | Kuota foto | Tambahan hak edit |
| --- | --- | --- | --- | --- |
| Kenangan | Rp150.000 | 1 tahun | 15 foto | Data pasangan, judul, bahasa, tanggal/jam/lokasi, peta, Instagram, musik katalog, dan rekening amplop digital. |
| Kisah | Rp300.000 | 2 tahun | 25 foto | Semua hak Kenangan; cerita cinta, dresscode, resepsi terpisah, teks loading personal, unggah musik sendiri, dan satu video. |
| Warisan | Rp700.000 | Tanpa tanggal kedaluwarsa | Tanpa batas jumlah | Semua hak Kisah; warna, huruf, animasi, turut mengundang, dan rundown acara. |

Seluruh paket dapat memilih template aktif dan menyimpan perubahan berulang kali selama akses masih berlaku. Panel **Hak edit paket** pada editor menjelaskan kemampuan yang tersedia dan yang belum termasuk. Form, validasi server, dan tampilan undangan mengikuti `orders.plan_snapshot.limits`; konten premium lama tidak ditampilkan jika berada di luar hak pesanan. Informasi WhatsApp otomatis pada katalog paket belum berarti layanan pengiriman tersedia; statusnya dijelaskan pada bagian pekerjaan sebelum hosting.

## Tata letak desktop undangan

Wireframe desktop diterapkan melalui `resources/views/components/invitation-desktop-layout.blade.php` dan `public/assets/invitation-desktop.css`. Pada lebar minimal 1024 px, kedua panel samping membagi sisa ruang secara seimbang dan isi undangan menggulir dalam iframe tengah dengan lebar `clamp(360px, 35vw, 500px)`. Di bawah batas tersebut, panel samping disembunyikan dan undangan memakai seluruh lebar layar. Nama tamu, judul, nama pasangan, tanggal, palet dan font berasal dari konfigurasi masing-masing undangan, bukan data contoh wireframe. Tanggal yang belum ditentukan memiliki keterangan tersendiri.

Katalog, preview admin dan undangan terbit menggunakan komponen reader yang sama. Katalog/preview admin di tab terpisah mendapat pembungkus ponsel dengan layar sempit dan backdrop buram; komposisi tiga kolom tetap berlaku pada undangan pelanggan terbit. Renderer React menerima viewport kolom tengah atau layar ponsel sehingga layout desktop internal template tidak tampil berlapis. Template native dan impor HTML menggunakan `native-invitation-desktop.blade.php` dengan iframe pada URL yang sama dan penanda `_rimba_reader=1` untuk mencegah pembungkus berulang. Penanda ini tetap melewati controller, autentikasi, pemeriksaan publikasi dan masa aktif; bukan bypass akses. Preview editor native tetap dirender langsung untuk mempertahankan isian sementara yang belum disimpan dan viewport ponsel editor. Pada preview React, perubahan teks/tanggal/palet/font memperbarui panel tanpa memuat ulang renderer.

Setelah cover master selesai membuka, panel samping muncul sekali dengan opacity/translate 8 px selama 220 ms. Reduced Motion dan pilihan animasi nonaktif memakai fade 140 ms tanpa pergeseran. Mengedit isian tidak memicu animasi ulang. Semua nilai teks di-escape; warna dan nama font yang digunakan sebagai CSS diperiksa. Implementasi ini memakai Blade dan CSS yang sudah tersedia, tanpa dependensi atau build bundle React baru.

Dekorasi floral desktop memakai varian `panel` pada `floral-opening-scene.blade.php`: bunga dan gorden berada di panel samping, sedangkan gerbang SVG hanya dibuat pada cover. Soft Bloom memakai `SudutBunga.webp`, Roseraie memakai `rose-spray.webp`, Pavilion mempertahankan `SwayRoseCluster.webp` dari CDN asli, dan Warm Narrative memakai `SakuraTopL/R.webp` aslinya. Gorden menggunakan aset ivory lokal yang sama dengan cover. Posisi/ukuran sudut diatur melalui token CSS komponen dan diperkecil pada viewport pendek; lapisan dekoratif terpotong dalam masing-masing panel, berada di belakang teks, `aria-hidden` dan tidak menerima pointer. Reader tetap memiliki area dan scroll sendiri. Bunga/gorden samping melakukan fade sekali selama 220 ms (140 ms pada Reduced Motion), tanpa loop atau animasi saat mengetik. Gambar dekoratif CDN yang gagal dimuat disembunyikan tanpa menahan pembukaan atau fungsi undangan. Theme nonbotanical serta cover mobile tetap mengikuti desain masing-masing.

Penyelarasan isi dengan cover **6 November 2026**: latar taman kini berasal dari komponen bersama `invitation-garden-backdrop.blade.php`, sehingga cover dan kedua panel isi memakai aset tema yang sama. Roseraie tetap memiliki sumber gambar mobile tersendiri; Pavilion/Warm mempertahankan CDN asli. Bunga diperbesar menjadi 105% lebar panel dengan tinggi 64%, dan gorden maksimal 110% lebar panel / 47 svh; dekorasi terpotong dalam panel dan tidak menutupi reader. Lapisan terang berbentuk ellipse di belakang teks mengikuti warna tema. Viewport pendek mendapat ukuran yang lebih terkendali. Tidak ada tambahan dependensi atau perubahan bundle renderer. Validasi: **39 tes PHP / 817 assertions dan 19 tes JS** terkait lulus, Pint, parsing CSS dan HTTP keempat preview/aset latar lokal lulus. Inspector screenshot kembali gagal `CDP timeout: Page.enable`; hasil visual runtime belum diklaim terverifikasi.

## Thumbnail katalog portrait

Pembaruan **7 November 2026**: katalog dan dashboard admin memakai thumbnail **1080 x 1350 (4:5)** yang memenuhi bidang kartu tanpa ruang samping. Ukuran ini menggantikan thumbnail persegi sebelumnya. Empat belas master memiliki JPEG catalog-thumbnail.jpg pada public/assets/renderers/{key}/. Generator memakai cover asli dengan pemotongan proporsional, bukan peregangan; beberapa master memakai titik potong atas/bawah agar nama atau monogram lebih jelas. Teks tambahan di samping gambar dari komposisi landscape sebelumnya tidak digunakan. Preview undangan lengkap tetap tersedia melalui Lihat Undangan.

Kartu hanya menampilkan gambar, nama template, kategori, Lihat Undangan dan Gunakan Desain Ini. Deskripsi singkat dihapus pada ID/EN. Judul halaman lebih terkendali, kategori aktif memakai garis bawah, tombol preview menjadi tindakan utama, dan pilihan desain tetap sebagai tindakan sekunder. Sudut kartu 2 px, latar transparan, font Playfair Display SC/Mazzard, warna Rimba, empat kolom desktop mulai 1024 px dan dua kolom mobile/tablet dipertahankan. Filter, paginasi, fokus keyboard, lazy loading, animasi serta reduced motion tetap tersedia.

Daftar desain dan editor thumbnail admin memakai rasio 4:5 serta panduan unggah 1080 x 1350. Thumbnail unggahan admin tetap mendapat prioritas; gambar dengan rasio lain memenuhi kartu melalui object-fit: cover dan potongan tengah. Gambar unggahan dan cover sumber tetap disimpan dalam bentuk aslinya. Penghapusan dan pulihkan bawaan tetap bekerja. Pemilihan gambar bawaan memprioritaskan catalog-thumbnail.jpg, lalu versi persegi/landscape/portrait lama sebagai fallback untuk bundle yang belum diperbarui. File persegi hasil generator pada 14 master yang sudah diperbarui dihapus agar tidak menumpuk.

Generator saat ini adalah resources/js/build/build-catalog-thumbnail.mjs; jalankan node resources/js/build/build-catalog-thumbnail.mjs untuk semua master atau tambahkan ID tema. Build renderer memanggil generator yang sama. Generator landscape sebelumnya sudah diganti dan pengaturan teks tambahannya dihapus. Sharp yang digunakan sudah tersedia dalam toolchain; katalog tetap menyajikan gambar statis tanpa runtime React per kartu. Penggantian file hasil build mempunyai retry terbatas untuk file lock sementara di Windows dan mempertahankan file lama jika penggantian gagal.

Validasi pembaruan rasio 4:5: **70 tes PHP / 710 assertions dan 14 tes JavaScript terkait lulus**, mencakup ukuran 14 master, dimensi gambar katalog/admin, prioritas unggahan, pemulihan thumbnail, serta gambar yang tidak diregangkan dan sumber yang tidak ditimpa. Pint dan parsing CSS lulus; 13 thumbnail aktif pada dua halaman katalog merespons HTTP 200. Gambar Warm Narrative dan Pavilion Romance diperiksa secara visual. Screenshot halaman desktop/mobile belum diverifikasi karena inspector browser lokal sebelumnya mengalami CDP timeout: Page.enable.

## Cover pintu floral dan Warm Narrative

Pembaruan **7 November 2026**: cover Soft Bloom, Pavilion Romance, Roseraie dan Warm Narrative menggunakan aset pintu floral milik pengguna yang disimpan lokal sebagai public/assets/floral-wedding-door.png. PNG 1086 x 1448 disalin byte-identik; warna, transparansi dan aset sumber tetap utuh. Aplikasi memakai salinan lokal ketika dihosting. Warm Narrative tetap berkategori Adat meskipun memakai cover botanical yang sama.

Pembaruan **13 November 2026 — Emerald Bloom**: master Floral/Warisan di `resources/invitations/themes/floral/emerald-bloom-scroll` memakai pintu konservatori emerald dua daun dengan detail kuningan. Aset baru `public/images/refresh-v2/` berisi gerbang serta magnolia, calla, anggrek, hellebore, dan pakis yang dirender terpisah; prompt, ukuran, dan checksum tersimpan di `assets.manifest.json`. Animasi masuk 1,8–2,4 detik tampil sekali setelah pintu dibuka; pembacaan dengan keyboard, fokus, Reduced Motion, dan pengaturan animasi nonaktif menampilkan isi langsung. Batang bergerak sendiri dan berhenti saat di luar section, tab tersembunyi, dialog terbuka, atau dijeda. Dress code memakai kartu atelier dengan swatch kain interaktif berdasarkan data pelanggan. Cover host berada di `resources/views/components/emerald-opening-scene.blade.php` dan stylesheet sumber di `public/opening.css` milik master; thumbnail sumber `public/catalog-preview.jpg` berukuran 1080 × 1350. Bangun ulang dengan `node resources/js/build/build-renderers.mjs emerald-bloom-scroll`; periksa dengan `npm --prefix resources/invitations/themes/floral/emerald-bloom-scroll test`, `npm --prefix resources/invitations/themes/floral/emerald-bloom-scroll run typecheck`, dan `php artisan test --compact tests/Feature/EmeraldBloomIntegrationTest.php`.

Komponen ornate-floral-door.blade.php memakai tiga clip path statis: bingkai bunga berlubang serta daun pintu kiri dan kanan. Bingkai diam ketika kedua daun membuka dari engselnya. Pintu masuk satu kali melalui transition 420 ms, easing cubic-bezier(.23,1,.32,1), skala .975 ke 1 dan pergeseran 12 px; judul/sapaan masuk 220 ms dari 8 px. State arrival dan door-ready mengikuti renderer yang sah serta pemuatan/error gambar, bukan timer yang memblokir tombol. Klik lebih awal langsung memulai pembukaan; animasi masuk tidak harus ditunggu dan tidak diulang ketika mengetik pada editor.

Pembukaan daun memakai 900 ms dan easing cover yang sudah ada. Alur yang berlaku adalah **pintu paling depan → cover asli template → isi undangan seperti biasa**. Akses iframe dan izin musik dibuka pada klik pengguna; cover asli serta panel samping mulai ditampilkan pada 620 ms ketika pintu masih membuka. Lapisan pintu memudar mulai 700 ms dan selesai disembunyikan pada 1050 ms. Pada handoff pertama, renderer lokal diarahkan ke cover asli yang aktif (`cover`, ID berakhiran `-cover`, atau `data-slide-id="cover"`), termasuk ketika URL semula menunjuk galeri atau section lain. Alur ini tidak melewati cover untuk langsung menuju salam, mempelai, atau section isi. Jika cover tidak tersedia atau dinonaktifkan, sistem mempertahankan posisi renderer dan tidak melompat ke section lain. Posisi memakai offset layout agar animasi masuk tidak menambah pergeseran scroll. Renderer terpisah yang tidak dapat diakses melalui DOM tetap memakai handshake pesan yang sudah tersedia. Reduced Motion atau animasi nonaktif memakai masuk melalui opacity 140–160 ms tanpa skala/pergeseran, handoff cover asli langsung dan penyelesaian lapisan pintu pada 180 ms. Hanya transform/opacity yang dianimasikan; tidak ada loop baru atau animasi ukuran/clip path. Preview editor privat tetap memakai posisi pengeditan yang sedang aktif.

Susunan teks berada pada permukaan pintu yang terang, rasio gambar tetap 1086:1448, dan isian panjang dapat menggulir pada viewport pendek. Aset diberi preload satu kali, dekoratif dan tidak menerima pointer/fokus. Gorden serta rangkaian bunga asli tetap tersedia dengan penekanan lebih lembut; opacity ornamen tidak melonjak saat pembukaan Reduced Motion. Dekorasi samping desktop, preview editor privat tanpa cover, hak kelopak Warisan, data pelanggan dan perlindungan saluran renderer tetap berlaku. Tidak ada dependensi tambahan atau perubahan bundle sumber React untuk pembaruan ini.

Validasi mencakup empat cover botanical, frame/daun terpisah, referensi clip unik, preload tunggal, identitas aset, kategori Warm Narrative, editor privat, dekorasi desktop, data tamu dan hak paket. Mask bingkai diperiksa terpisah secara visual; interiornya transparan ketika daun membuka. Screenshot runtime browser tetap terkendala CDP lokal dan belum diklaim terverifikasi.

Validasi koreksi alur cover: **26 tes bridge dan 39 tes JavaScript terkait pembukaan/preview lulus**, dengan pemeriksaan sintaks JavaScript berhasil. Cakupan meliputi pintu luar yang bertumpang tindih dengan cover asli, audio pada klik, kesiapan renderer dan gambar, pembukaan sekali, cover ber-ID prefiks, cover pada slide engine, tautan galeri yang kembali ke cover saat handoff pertama, cover hilang/nonaktif, offset layout stabil, renderer berbeda origin, dan Reduced Motion. Perubahan ini hanya mengenai pemilihan cover pada bridge dan kontrak pengujiannya; tidak memerlukan build ulang bundle React. Screenshot runtime browser masih belum berhasil karena kendala CDP lokal.

## Editor dan preview langsung

Pembaruan galeri **7 November 2026** mengikuti referensi kotak foto bernomor: tiga kolom pada desktop dan dua pada ponsel, menggunakan warna dan font editor Rimba. Setiap kotak memilih satu foto, menampilkan pratinjau lokal serta nama berkas, dan menyediakan **Batalkan** untuk pilihan yang belum disimpan. Foto tersimpan tetap mempunyai tautan lihat dan tombol hapus melalui formulir media miliknya. Tersedia hingga sembilan kotak awal sesuai sisa kuota, lalu tombol **Tambah kotak foto** hingga maksimal 20 foto baru per penyimpanan; paket tanpa batas tetap dapat mengunggah bertahap. Foto section ikut kuota paket, sedangkan foto profil tetap terpisah. Pratinjau persegi tidak mengubah berkas asli. Foto baru baru diunggah melalui **Simpan Perubahan**.

Pemilih galeri memakai input file native yang dapat diakses dengan keyboard, label per foto, indikator fokus, pengumuman jumlah pilihan, dan validasi format/ukuran sebelum penyimpanan. Validasi server, batas total unggahan, otorisasi media, dan preview tersimpan tetap berlaku. Tidak ada dependensi atau migrasi baru. Validasi pembaruan: **19 tes PHP / 223 assertions dan 33 tes JavaScript terkait lulus**; aset editor merespons HTTP 200. Pemeriksaan visual runtime belum tersedia karena inspector browser lokal tidak dapat diakses.

Penyempurnaan pengisian **6 November 2026**: **Akad & Resepsi** digabung dalam satu panel editor, dengan tanggal bersama dan isian nama acara, waktu, lokasi serta peta masing-masing. Tampilan section acara pada undangan tetap mengikuti master. **Kisah Kami** memakai dua hingga empat bab sesuai master; pelanggan dapat mengubah judul, periode, cerita, foto, dan pilihan tampil/sembunyikan setiap bab. Teks kosong memakai contoh bawaan; nama contoh diganti nama pelanggan dan tahun contoh tidak diisi otomatis. Cerita lama tetap dibaca sebagai bab pertama, tanpa mengaktifkan bab tambahan diam-diam.

Foto cerita mengikuti komposisi asli: foto per bab pada Warm Narrative, Prada Melati, Insang Kencana, Twilight Castle, Noir Vow, Soft Bloom, Pavilion Romance, Roseraie, Minimalis Burgundy dan Modern Editorial; satu foto bersama pada Olive Vow, Sage Amour dan Lentera Xi; kolase tiga foto pada Ivory Bloom. Slot foto tetap mencegah foto bab kedua menimpa gambar bab pertama. **Dresscode** memuat tema busana, pesan, seluruh palet asli master dan daftar warna/busana yang dihindari. Nama tema serta larangan juga tampil pada master modern. Tema/pesan kosong memakai preset; larangan boleh dikosongkan.

**Susunan Acara** menggunakan baris waktu/kegiatan untuk akad dan resepsi, maksimal 12 per kelompok, dengan tombol tambah/hapus dan keadaan kosong. Jadwal awal adalah contoh dari master/preview Warisan yang perlu disesuaikan pelanggan. Baris tanpa nama kegiatan tidak ditampilkan; menghapus semuanya menyembunyikan jadwal. Teks rundown lama tetap disimpan dan dikonversi ke baris ketika belum memakai format baru. Preview sementara tidak menulis database; konfigurasi hasil simpan dan undangan publik konsisten. Validasi bertingkat, retensi isian setelah gagal, hak story/custom_style dan kuota foto tetap berlaku. Data memakai JSON details/media yang sudah tersedia, tanpa migrasi atau dependensi baru; formulir mempertahankan Mazzard, warna Rimba dan gaya Framed Sheet.

Validasi penyempurnaan ini: **560 tes PHP / 6.489 assertions dan 277 tes JavaScript lulus**. Pemeriksaan akhir komponen editor setelah penyesuaian label acara juga lulus (13 tes / 330 assertions). Seluruh 14 master serta dua demo floral dibangun ulang; Pint, typecheck helper foto, parsing CSS dan HTTP preview Warm Narrative/renderer/aset editor lulus. Screenshot pada 1440/1024/390 px belum berhasil karena inspector mengalami `CDP timeout: Page.enable`; tampilan runtime perangkat belum diklaim terverifikasi.


Masuk ke **Dashboard → Edit Undangan**. Desktop menampilkan formulir dan preview berdampingan; pada ponsel gunakan tab **Edit isi** dan **Preview**.

Penyesuaian ke section master **6 November 2026**: `InvitationTemplateContent` membaca susunan section template untuk menentukan urutan editor, profil yang menyatu dengan Salam, bagian Extras gabungan, preset teks dan slot foto yang benar-benar dipakai. Semua 14 master memiliki isian Salam/Penutup; Warm Narrative kini juga membaca salam pelanggan pada suratnya. Kolom teks khusus yang kosong atau hanya spasi memakai preset template pada preview dan undangan terbit. Placeholder memperlihatkan preset, sementara nilai bawaan tidak disalin otomatis sebagai teks pribadi di database; mengganti template tetap dapat memakai preset tema baru. Hashtag nama pasangan contoh tidak digunakan sebagai sumber kutipan pelanggan. Nama mempelai, tanggal, lokasi, rekening dan data pribadi tetap berasal dari pelanggan.

| Template | Foto khusus dalam editor |
| --- | --- |
| Roseraie, Sage Amour, Olive Vow, Lentera Xi | Foto sampul, cerita, penutup dan poster video; profil berada dalam Salam. |
| Ivory Bloom | Tiga foto cerita dan poster video; profil berada dalam Salam. |
| Minimalis Burgundy | Foto halaman pembuka/polaroid dan cerita. |
| Pavilion Romance | Dua foto mempelai khusus sampul dan foto cerita; foto profil tetap terpisah. |
| Warm Narrative, Prada Melati, Insang Kencana, Noir Vow, Twilight Castle, Soft Bloom, Modern Editorial | Foto cerita; editor tidak menawarkan slot sampul/penutup yang tidak digunakan template. |

Foto per section disimpan sebagai jenis media tersendiri dalam `invitations.media`, bukan dimasukkan ke galeri. Galeri dan foto section berbagi batas `plan_snapshot.limits.photos`; dua potret profil tetap memakai ketentuan terpisah yang sudah ada. Satu slot dapat diganti langsung: file baru dicatat dalam transaksi, lalu file lama dibuang setelah berhasil. Jika validasi/simpan gagal, file baru dibersihkan dan file lama dipertahankan. Foto yang tidak digunakan setelah mengganti template tetap tersimpan dan dapat dihapus melalui bagian Template agar kuotanya tersedia lagi. Unggahan hanya menerima JPEG/PNG/WebP maksimal 5 MB dan 6.000 px per sisi, memakai penyimpanan privat serta pemeriksaan kepemilikan/publikasi yang sama. Hak cerita/video diperiksa server; mengirim slot milik template lain ditolak.

`sectionPhotos` merupakan metadata konfigurasi opsional untuk renderer. Helper bersama `withSectionPhotos` menerapkan foto hanya saat merender section terkait; galeri asli tidak ditulis ulang. Jika belum ada foto khusus, komposisi lama memakai galeri yang tersedia atau fallback visual template. Dekorasi bunga/gorden tetap berasal dari aset asli. Foto baru tampil di undangan setelah disimpan; preview lokal file menggunakan kontrol gambar yang sama dengan potret. Judul dan tahun/periode cerita serta nama acara juga dapat diedit. Tidak ada migrasi database atau dependensi baru; semua renderer master dan dua demo floral dibangun ulang.

Validasi pembaruan ini: **554 tes PHP / 6.364 assertions dan 272 tes JavaScript lulus**, termasuk default kosong untuk 14 master, penempatan isian, media privat, penggantian/kuota, serta foto cover/penutup tanpa galeri. Build semua master, build terakhir Warm Narrative, Pint, typecheck helper foto, parsing CSS dan HTTP preview/renderer lulus. Screenshot runtime kembali terhambat `CDP timeout: Page.enable`; tidak ada klaim verifikasi visual perangkat dari screenshot.

Pengisian per section **6 November 2026** memakai gaya aplikasi Framed Sheet yang sudah ada, dengan font Mazzard, warna hijau/ivory dan formulir tanpa animasi perpindahan. Desktop lebar menampilkan daftar bagian, satu panel isian dan preview; pada tablet preview dipindahkan ke tab, sedangkan mobile memakai pemilih bagian berlabel. Navigasi dibangun dari section yang benar-benar dirender, sehingga bagian di luar paket atau tidak didukung template tidak ditawarkan. Template, Musik, Tampilan & Animasi, serta RSVP & Ucapan dikelompokkan pada Pengaturan & Tamu.

- Judul/bahasa/sapaan berada di Sampul; profil dan foto masing-masing mempelai tetap terpisah dari galeri. Salam dan Penutup menjadi panel terpisah pada template yang mendukung pengeditan teks tersebut.
- Akad/acara utama dan resepsi berada dalam satu panel **Akad & Resepsi**, dengan tanggal bersama dan kelompok waktu/lokasi/peta masing-masing. Cerita, Dresscode beserta warna busana, Video, Susunan Acara dan Turut Mengundang tidak lagi bercampur dengan pengaturan musik/warna/font. Pengingat batas konfirmasi RSVP terpisah dari informasi transportasi/penginapan.
- Berpindah bagian hanya mengubah panel yang terlihat: kontrol tidak dinonaktifkan atau dibuat ulang, sehingga teks serta file yang dipilih tetap tersedia. **Simpan Perubahan menyimpan seluruh isian dalam satu formulir**, bukan autosave per panel. Form penggantian template, penghapusan media dan respons tamu tetap terpisah, dengan peringatan perubahan belum disimpan yang sudah ada.
- Section terakhir diingat melalui `sessionStorage` berdasarkan URL editor, tanpa menyimpan isi pribadi. Kesalahan validasi server mendapat prioritas atas section tersimpan; validasi browser membuka pemilik isian pertama yang salah. Unggahan yang ditolak juga membuka panel terkait. Tautan dashboard `#template`/`#responses` tetap bekerja; `#copy` lama diarahkan ke Salam/Penutup yang tersedia.
- Tanpa JavaScript, accordion native tetap dapat digunakan. Preview teks, endpoint simpan/publikasi, hak snapshot paket, data MySQL dan perlindungan akses pelanggan tidak diubah. Implementasi menggunakan `editor-sections.js`, komponen section Blade yang sama dan CSS lokal tanpa dependensi NPM baru.

Validasi terkait: **109 tes PHP / 1.357 assertions dan seluruh 268 tes JavaScript lulus**, termasuk retensi isian/file, perpindahan bagian, batas paket, error resepsi, profil dan preview. Pemeriksaan PHP penuh terakhir pada workspace juga lulus: **520 tes / 6.078 assertions**. Pint dan parsing CSS lulus; aset navigasi lokal merespons HTTP 200. Tes yang sebelumnya mencari error resepsi di panel Acara diperbarui agar memeriksa panel Resepsi yang sekarang memilikinya, dengan pemeriksaan validasi/retensi data tetap tersedia. Screenshot desktop/mobile dari fixture terisolasi belum berhasil karena inspector mengalami `CDP timeout: Page.enable`.

- Setelah pengguna berhenti mengetik sekitar 500 ms, perubahan teks dikirim untuk dirender ulang. Renderer yang sama digunakan oleh template bawaan, ZIP Rimba, dan hasil konversi HTML WordPress.
- **Preview tidak menyimpan atau menerbitkan perubahan.** Pilih **Simpan Perubahan** untuk menerapkannya. Pada undangan yang sudah terbit, perubahan yang disimpan langsung terlihat oleh tamu.
- Kolom **Nama tamu untuk preview** mencoba sapaan personal melalui parameter `to`. Nama ini tidak disimpan sebagai detail undangan atau respons RSVP. Tautan publik tetap memakai bentuk `/u/{slug}?to=Nama+Tamu`; nama tamu divalidasi maksimal 100 karakter dan ditampilkan sebagai teks yang di-escape.
- Foto, musik, dan video baru ditampilkan setelah disimpan. Preview langsung tidak mengunggah atau menyimpan berkas dari formulir. Tautan **Buka versi tersimpan** selalu membuka data terakhir yang telah disimpan.
- Permintaan sebelumnya dibatalkan dan respons terlambat diabaikan agar tidak menggantikan isian terbaru. Isian tidak valid, jaringan gagal, atau sesi yang tidak berlaku mempertahankan preview terakhir yang berhasil dan menampilkan status; isian formulir tetap tersedia.
- Tanpa JavaScript atau dukungan preview langsung, formulir simpan dan preview versi tersimpan tetap tersedia. Sampul template bawaan menggunakan foto pertama pelanggan; tanpa foto, sampul menampilkan nama pasangan. Foto pada preview katalog hanya ilustrasi.

### Penyesuaian dokumen contoh SaaS

`../dokumentasi_saas_undangan.md` digunakan sebagai contoh alur, dengan keputusan proyek yang sudah ada sebagai acuan implementasi:

- Aplikasi tetap memakai **Laravel/Blade, JavaScript, dan MySQL**. Tidak ada penambahan React, Zustand, atau Sanctum maupun perubahan dependensi/database untuk fitur preview ini.
- Hak fitur melekat pada **snapshot pesanan**, bukan relasi paket terbaru pada akun. Nama paket tetap Kenangan, Kisah, dan Warisan; perubahan admin tidak mengubah hak pembelian lama.
- Kepemilikan, verifikasi email, pembayaran sesuai mode, dan masa aktif diperiksa melalui middleware, policy, dan Form Request yang sudah tersedia. Preview tidak memberi akses tambahan ke fitur premium. Masa aktif tanpa tanggal kedaluwarsa tetap didukung.
- Kuota foto diperiksa terhadap foto tersimpan dan unggahan baru dalam transaksi saat menyimpan. Pemeriksaan contoh yang hanya menghitung foto lama tidak digunakan sebagai pengganti mekanisme ini. Penghapusan template yang sedang digunakan tetap ditolak.

Rute editor yang terkait:

| Rute | Perilaku |
| --- | --- |
| `GET /invitations/{invitation}/preview` | Preview privat dari data tersimpan. |
| `POST /invitations/{invitation}/preview` | Preview sementara dari isian yang lolos `UpdateInvitationRequest`; HTML dirender dari salinan model tanpa penyimpanan database. |
| `PUT /invitations/{invitation}` | Menyimpan detail serta unggahan sesuai paket. |

Preview langsung memakai sesi pelanggan dan token CSRF dari formulir. Permintaan mengirim `Accept: application/json` agar kegagalan validasi/akses ditangani tanpa memasukkan halaman login/error ke iframe; respons berhasil tetap berupa HTML. Field `_method` untuk penyimpanan dan isi berkas tidak dikirim. Rute preview sementara dibatasi 120 permintaan per menit dan respons privat memakai `Cache-Control: no-store, private`.

## Akun pelanggan dan admin

- Pelanggan masuk melalui `/login` dan bekerja di `/dashboard`.
- Admin masuk melalui `/admin/login` dan bekerja di `/admin`; sidebar dan logout terpisah. Keduanya terintegrasi ke database yang sama, dengan guard autentikasi berbeda.
- Login/logout salah satu area mempertahankan sesi area lainnya. Akun admin tidak diterima pada form login pelanggan.
- Pendaftaran biasa tidak memberikan hak admin. Tidak ada kata sandi akun bawaan dalam dokumentasi atau seeder.
- Checkout/editor memerlukan email terverifikasi. Halaman `/email/verify` menampilkan kirim ulang dan periksa status; akun yang sudah diverifikasi diarahkan kembali ke dashboard/tujuan sebelumnya.
- Untuk dummy tanpa SMTP: masuk sebagai admin → **Pelanggan** → cari akun → **Verifikasi Email**. Tombol hanya tersedia bagi pelanggan yang belum terverifikasi pada `local`/`testing`. Tidak ada bypass verifikasi global atau perubahan peran.

Buat admin dari terminal interaktif:

```powershell
php artisan rimba:admin admin@domain-anda.com
```

Nama dan kata sandi diminta secara interaktif. Jika akun sudah ada, perintah meminta konfirmasi pemberian hak admin. Jangan menulis kata sandi pada argumen perintah, README, atau Git.

## Mengelola desain dan mengimpor template ZIP

### Upload master siap pakai (6 November 2026)

Alur utama: **Admin → Desain Undangan → Tambah Desain → Upload ZIP → pilih Master acuan → Unduh ZIP Master Siap Upload**. Pilihan mengikuti 14 master yang terdaftar di `WorkspaceThemeCatalog`, termasuk Minimalis Burgundy, Roseraie, dan Lentera Xi. ZIP dibuat dari konfigurasi master di `resources/invitations/themes/` dan renderer yang sudah dibuild di `public/assets/renderers/`; source React tidak dijalankan melalui dashboard.

Struktur paket:

```text
template.manifest.json
invitation.config.json
renderer.json
renderer.js
renderer.css
thumbnail.webp                 # atau thumbnail.jpg/png
public/
  images/
  audio/
  video/
  fonts/
```

`template.manifest.json` memakai `format: "rimba-master"`, `templateId` sebagai alamat desain yang unik, `rendererId` sebagai ID master renderer acuan, versi semver, `name`, `category`, `design`, dan `thumbnail`. Contoh unduhan otomatis memakai nama berakhiran **Baru** dan ID berakhiran `-baru`, sehingga master asal tidak tertimpa. Untuk impor berikutnya, ubah nama/ID di manifest atau opsi form. Kategori katalog: Minimalis, Floral, Elegan, atau Adat.

Admin dapat menyesuaikan identitas, thumbnail, palet/font di `invitation.config.json`, serta mengganti aset lokal dengan mempertahankan jalur berkas acuan. Konfigurasi harus tetap mengikuti struktur master. Contoh isi digunakan untuk preview katalog; undangan pelanggan memakai data tersimpan dan hak fitur dari paket yang dibeli. Palet/font master menjadi gaya dasar, sedangkan opsi kustomisasi pelanggan tetap mengikuti hak paket.

**Untuk desain dengan kode renderer baru**, pengembang harus membuild dan mendaftarkannya terlebih dahulu pada katalog/renderer aplikasi, lalu menyediakan ZIP siap unggah. JavaScript/CSS unggahan harus cocok dengan build master terdaftar (SHA-256). SVG hanya diterima jika identik dengan aset master terdaftar; gambar baru memakai JPG/PNG/WebP. Dashboard tidak memasang dependensi atau menjalankan skrip unggahan. Jangan mengunggah ZIP folder source yang memuat `src/`, `node_modules/`, PHP, atau Blade.

Batas master: ZIP terkompresi maksimal **10 MB** atau batas PHP yang lebih kecil, **512** entri file/folder, total isi **60 MB**, setiap berkas **20 MB**, JSON **256 KB**, gambar **6000 × 6000** piksel. Audio MP3/WAV, video MP4/WebM, dan font TTF/OTF/WOFF/WOFF2 didukung. Satu folder pembungkus diperbolehkan. File wajib atau aset runtime yang hilang disebutkan pada pesan validasi sebelum data desain disimpan.

Pada pemeriksaan lokal, PHP masih membatasi upload **2 MB**, sehingga beberapa paket master lengkap memerlukan penyesuaian server. Atur `upload_max_filesize = 10M` dan `post_max_size = 12M` pada konfigurasi PHP server yang melayani aplikasi, lalu restart server PHP. Form menampilkan batas efektif dan pemberitahuan jika masih di bawah 10 MB. Konfigurasi PHP global tidak diubah oleh aplikasi.

Setelah impor, desain berstatus **Disembunyikan**. Periksa **Pratinjau**, lalu aktifkan **Tampilkan di katalog**. Paket tersimpan privat pada `storage/app/private/templates/{uuid}`; endpoint aset hanya menyajikan renderer dan media yang diizinkan, sementara JSON konfigurasi tidak disajikan langsung. Menghapus varian impor tidak menandai master asal sebagai terhapus.

Thumbnail dapat dikelola melalui **Admin → Desain Undangan → Edit → Thumbnail katalog** untuk master bawaan maupun impor. Unggah JPG/PNG/WebP maksimal **2 MB** dan **6000 × 6000 piksel**, lalu pilih **Simpan Thumbnail**. Gambar potret dengan rasio **390:844** disarankan. Penggantian langsung memperbarui katalog dan daftar admin, dengan URL gambar baru agar cache tidak menampilkan gambar lama. **Hapus Thumbnail** menampilkan penanda gambar belum tersedia; **Pulihkan Bawaan** mengembalikan preview asli master. Pilihan hapus tetap tersimpan saat sinkronisasi koleksi. Berkas master asli dipertahankan, sedangkan unggahan lama dibersihkan setelah perubahan berhasil. Thumbnail terpisah dari pengaturan konten dan hak edit undangan pelanggan.

Pengaturan thumbnail memakai kolom `themes.thumbnail_path` dan `themes.thumbnail_removed`, ditambahkan melalui migrasi `2026_11_06_145007_add_thumbnail_fields_to_themes_table`. Backup juga perlu mencakup `storage/app/private/theme-thumbnails/`. Rollback kolom ditolak jika masih ada pengaturan thumbnail, agar referensi dan pilihan penghapusan tidak hilang.

Format sampul HTML dan ekspor WordPress tetap tersedia di panduan **Format lama** pada halaman upload. Penjelasan `template.json`, `cover.html`, dan `style.css` di bawah berlaku untuk format lama tersebut, bukan paket master React.

Masuk sebagai admin → **Desain Undangan** (`/admin/themes`). Daftar menampilkan sampul, nama, kategori, sumber, dan status penayangan. Gunakan pencarian/filter untuk menemukan desain, **Pratinjau** untuk memeriksa hasil, atau **Edit** untuk mengubah identitas/penayangannya. Form tidak lagi ditumpuk pada setiap baris. Font dan palet Rimba tetap dipertahankan.

Untuk format sampul lama: **Tambah Desain → Upload ZIP → Format lama → Unduh Contoh ZIP**. Ekstrak contoh, ubah file yang diperlukan, kemas kembali, lalu unggah. Nama, alamat preview, dan kategori dapat diganti melalui opsi pada form impor. Desain baru selalu **disembunyikan** terlebih dahulu; periksa pratinjau lalu aktifkan **Tampilkan di katalog** dan simpan. Menyembunyikan desain tidak membatalkan undangan pelanggan yang sudah menggunakannya.

Untuk menghapus desain: pada daftar atau halaman edit pilih **Hapus → Hapus Permanen**. Konfirmasi menampilkan nama desain dan dapat dibatalkan melalui **Batal**. Penghapusan berlaku untuk desain bawaan maupun impor, termasuk desain yang sedang ditampilkan atau disembunyikan, selama tidak ada undangan yang menggunakannya. Tindakan hanya tersedia bagi sesi admin yang sah.

Desain yang masih dipakai undangan pelanggan—baik draf, terbit, maupun yang masa aktifnya telah berakhir—tidak dapat dihapus. Daftar menampilkan jumlah undangan yang menggunakannya, dan server memeriksa ulang pemakaian dalam transaksi. Untuk menghentikan penjualan desain tersebut, buka **Edit**, nonaktifkan **Tampilkan di katalog**, lalu simpan; undangan pelanggan tetap berjalan.

Setelah penghapusan berhasil, desain tidak dapat dibuka lagi melalui katalog, preview, atau halaman edit. Berkas ZIP privat dibersihkan hanya jika direktorinya valid dan tidak direferensikan desain lain; aset bersama bawaan serta berkas pelanggan tetap dipertahankan. Tindakan admin dicatat di log; kegagalan pembersihan berkas juga dicatat untuk penanganan terpisah.

Penghapusan kini dicatat pada `site_settings` dengan key `deleted_templates`, sehingga sinkronisasi koleksi dan seeder katalog tidak memasukkan ulang desain yang sengaja dihapus. Identitas workspace dicatat berdasarkan `theme_id`, termasuk bila admin pernah mengganti slug. Penanda dan penghapusan disimpan dalam transaksi yang sama. Desain yang masih dipakai tetap ditolak untuk penghapusan permanen; status tersembunyinya dipertahankan saat sinkronisasi.

Perbaikan data lokal **4 November 2026**: Soft Bloom, Noir Vow dan Pavilion Romance dihapus kembali setelah sempat didaftarkan ulang oleh sinkronisasi integrasi. Puspa dan Minimalis Interaktif masing-masing masih dipakai satu undangan, sehingga keduanya disembunyikan dari katalog tanpa menghapus undangan/media pelanggan. Empat desain aktif yang tersisa ialah Warm Narrative, Prada Melati, Insang Kencana dan Twilight Castle. Uji sinkronisasi ulang menghasilkan 0 penambahan, 4 desain tetap terhubung dan 3 penghapusan tetap dikecualikan; katalog HTTP hanya menawarkan empat desain tersebut.

Form impor ditata ulang berdasarkan screenshot admin pada 2 November 2026: area kerja lebih terarah, struktur file wajib terlihat di sebelah form, dan panduan contoh berada sebelum form pada layar kecil. Pemilih file menampilkan **Pilih/Ganti File ZIP**, nama, dan ukuran file; tanpa JavaScript, input file native tetap tersedia. Kecocokan struktur ZIP tetap diperiksa server, bukan disimpulkan dari nama/ukuran file.

Error editor hanya ditampilkan pada kolom terkait, sehingga tidak lagi menggandakan pesan atau mendorong sidebar/topbar ke bawah. Setelah unggahan gagal, **pilih kembali file ZIP** karena browser tidak mengembalikan isian file; nama/alamat/kategori yang sudah diisi tetap dipertahankan. Pesan impor membedakan file wajib yang hilang dari file yang terlalu besar. Notifikasi berhasil disimpan muncul di area editor. Aturan dan batas keamanan impor tetap berlaku.

### Format sampul HTML lama

Contoh siap unggah ada di `resources/template-starter/example.zip`, bernama **Langkah Bersama**. Tiga file teks sumbernya juga ada di folder tersebut; gambar contoh sudah disertakan di dalam ZIP. Gunakan isi ZIP sebagai titik awal agar folder gambar ikut terbawa. Impor memerlukan ekstensi PHP `zip`, `dom`, `fileinfo`, dan `mbstring`, yang tersedia pada lingkungan lokal saat pemeriksaan.

```text
template.json
cover.html
style.css
assets/
  couple.webp
```

Isi `template.json`:

```json
{
  "format": "rimba-template",
  "version": 1,
  "name": "Langkah Bersama",
  "slug": "langkah-bersama",
  "category": "Minimalis",
  "design": "minimal",
  "thumbnail": "assets/couple.webp"
}
```

- `category`: `Minimalis`, `Floral`, `Elegan`, atau `Adat`. `design` menentukan varian dasar: `botanical`, `floral`, `traditional`, `terracotta`, `minimal`, atau `rose`.
- `cover.html` adalah fragmen sampul, tanpa `html/head/body`, script atau style inline. Wajib memakai `[[bride]]`, `[[groom]]`, `[[guest]]`, serta tautan `href="#invitation-content"`; tambahkan `data-open-invitation` untuk interaksi buka undangan yang sudah tersedia. Penanda opsional: `[[title]]`, `[[date]]`, `[[open_label]]`.
- Gambar HTML/CSS menggunakan `[[asset:assets/nama-file.webp]]`, misalnya `<img src="[[asset:assets/couple.webp]]" alt="Pasangan">`. Hanya JPG/JPEG, PNG, dan WebP lokal yang diterima. Thumbnail harus menunjuk gambar di dalam ZIP.
- `style.css` mendukung aturan CSS biasa dan `@media`; selector diberi lingkup `.imported-template`. Tidak mendukung CSS nesting, `@keyframes`, `@import`, font luar, URL eksternal atau URL data. Gunakan `var(--serif)` dan `var(--sans)` untuk font lokal Rimba.
- Sampul dan gaya undangan dapat diganti; bagian data pasangan, acara, galeri, musik, RSVP, dan fitur paket tetap dirender oleh sistem Rimba. Nilai pelanggan di-escape dan HTML tidak dievaluasi sebagai Blade/PHP. Ini bukan impor bebas seluruh aplikasi/template pihak ketiga; template yang memakai JavaScript/PHP/WordPress perlu dikonversi dahulu.
- Batas: ZIP terkompresi 10 MB atau batas PHP yang lebih kecil (ditampilkan pada form), maksimal 64 entri file/folder, total hasil ekstraksi 20 MB, setiap file 2 MB, HTML/CSS masing-masing 64 KB, JSON 16 KB, dan dimensi gambar 6000 × 6000 piksel. Satu folder pembungkus di dalam ZIP diperbolehkan.

Impor menolak path traversal, symbolic link, file terenkripsi, nama ganda, file eksekutabel, HTML berbahaya, dan referensi aset yang tidak tersedia. File disimpan pada direktori UUID privat; jika penyimpanan/pencatatan gagal, paket baru dibersihkan. Endpoint aset hanya menyajikan CSS dan gambar terdaftar; HTML mentah serta manifest tidak disajikan. Gambar/CSS desain dapat diakses publik seperti aset katalog, tanpa data pelanggan.

Metadata paket disimpan pada kolom JSON nullable `themes.template_package`. Migrasi `2026_11_02_084620_add_template_package_to_themes_table` sudah diterapkan di MySQL lokal; data tema lama tetap utuh. Backup perlu mencakup database dan `storage/app/private/templates/`. Rollback kolom ditolak jika masih ada paket ZIP agar referensinya tidak hilang. Penghapusan permanen desain yang tidak digunakan sudah tersedia. Penggantian arsip ZIP pada desain yang sudah ada belum tersedia; unggah sebagai desain baru lalu atur penayangannya.

### Mengimpor tampilan WordPress

Admin → **Desain Undangan → Tambah Desain → Upload ZIP → Contoh WordPress**. Contoh format kompatibilitas tersedia di `resources/template-starter/wordpress-example.zip` dengan nama **Cerita Bersama**; file teks sumbernya bernama `wordpress-template.json`, `wordpress-index.html`, dan `wordpress-style.css`. Isi ZIP memakai nama/jalur berikut:

```text
template.json
index.html
wp-content/
  themes/rimba/style.css
  uploads/couple.webp
```

Metadata `template.json`:

```json
{
  "format": "rimba-wordpress-export",
  "version": 1,
  "name": "Cerita Bersama",
  "slug": "cerita-wordpress",
  "category": "Minimalis",
  "design": "minimal",
  "entry": "index.html",
  "styles": ["wp-content/themes/rimba/style.css"],
  "thumbnail": "wp-content/uploads/couple.webp"
}
```

Pada HTML sampul hasil ekspor, tandai elemen data yang harus mengikuti dashboard:

```html
<span data-rimba-field="bride">Nama wanita</span>
<span data-rimba-field="groom">Nama pria</span>
<strong data-rimba-field="guest">Nama tamu</strong>
<a data-rimba-open href="#invitation-content">Buka Undangan</a>
```

Penanda wajib: `bride`, `groom`, `guest`, serta tautan pembuka undangan. Penanda opsional: `title`, `date`, dan `open_label`; penanda teks `[[bride]]` dan sejenisnya juga tetap didukung. Ganti seluruh teks dinamis yang diperlukan dengan penanda yang sesuai. Ini mencegah nama pasangan lama tertinggal pada sampul statis.

Pengimpor mengenali format secara otomatis, mengubah HTML sampul menjadi `cover.html`, menggabungkan maksimal delapan CSS yang didaftarkan, dan memindahkan gambar lokal ke nama hash pada folder aset privat. Jalur relatif CSS serta URL gambar berawalan `wp-content` disesuaikan ke aset dalam ZIP; **tidak ada pengambilan aset melalui jaringan**. `srcset` digantikan penggunaan gambar `src` utama. Atribut `style` pada elemen dipindahkan ke stylesheet dan melewati validasi CSS yang sama. Nama kelas body dipertahankan pada pembungkus `.wordpress-cover`, dengan gaya tetap di dalam lingkup template.

Hasil impor tetap berupa **sampul dan gaya tampilan** yang terhubung ke isi undangan Rimba. Acara, galeri, musik, countdown, RSVP, pengeditan pelanggan, serta ketentuan paket ditangani Laravel. Paket disimpan tersembunyi sampai admin memeriksa pratinjau; daftar admin menandai sumber **WordPress · HTML**. Referensi `source: wordpress` disimpan dalam metadata JSON yang sudah ada, tanpa database WordPress atau migrasi tambahan.

Gunakan HTML statis yang sudah disiapkan mengikuti contoh. Paket tema PHP mentah, ekspor Elementor JSON, backup WordPress/SQL, script/plugin, form/iframe, SVG, dan font/aset eksternal ditolak. CSS tertanam dalam tag `style` perlu dipindahkan ke file CSS. CSS biasa dan `@media` mengikuti batas format Rimba; masing-masing file sumber HTML/CSS maksimal 64 KB dan gabungan CSS hasil konversi juga maksimal 64 KB. Batas ZIP, jumlah entri, gambar, dan ukuran ekstraksi tetap sama. Template nyata perlu ditinjau dan disesuaikan saat file sumber tersedia; contoh ini menguji kontrak impor Laravel.

Struktur tema WordPress asli mengikuti [Theme Structure](https://developer.wordpress.org/themes/core-concepts/theme-structure/) dan [Template Files](https://developer.wordpress.org/themes/classic-themes/basics/template-files/). Integrasi ini mengonversi tampilan statis ke sistem undangan Rimba.

### Template Minimalis Interaktif dari ZIP pelanggan

ZIP sumber `C:/Users/Acer/Rimba/undangan-minimalis.zip` telah ditinjau dan diadaptasi menjadi **Minimalis Interaktif**, kategori **Minimalis**, slug **`minimalis-interaktif`**. Template sudah diimpor dan diaktifkan pada katalog MySQL lokal pada 2 November 2026. Buka `/katalog?kategori=Minimalis` atau `/preview/minimalis-interaktif`.

Temuan sumber: HTML memanggil `invitation.json`, tetapi arsip berisi `template.json`; metadata menggunakan konfigurasi aplikasi mandiri, bukan kontrak impor Rimba; tidak ada thumbnail; font bergantung pada Google Fonts; serta RSVP memakai localStorage/WhatsApp apabila endpoint kosong. URL musik/video, rekening, dan ucapan bawaan merupakan data contoh yang tidak cocok disalin ke undangan pelanggan lain.

Hasil penyesuaian:

- Sampul tipografi dengan latar putih hangat, lebar undangan 480 px, susunan nama/tanggal/tamu dan satu CTA dipertahankan. Font memakai Playfair Display SC serta Mazzard lokal. Loading wajib 2,4 detik dan ketergantungan fetch JSON dihilangkan; HTML dirender server dan tetap terbaca tanpa JavaScript.
- Nama pasangan, nama tamu, tanggal, acara, galeri, musik, video, cerita, amplop, dan RSVP menggunakan data serta komponen Laravel Rimba. Hak fitur tetap mengikuti snapshot paket. Countdown mengikuti implementasi Rimba; kalender tersedia pada undangan yang dipublikasikan.
- RSVP/ucapan tersimpan ke database dan bisa dikelola pelanggan. Data rekening, kontak bantuan, URL media placeholder, dan ucapan seed dari prototipe tidak dimasukkan ke paket hasil adaptasi.
- Pilihan enam palet, data orang tua/nama lengkap terpisah, beberapa rekening/alamat kado, pengingat RSVP otomatis, serta daftar ucapan publik dari prototipe belum dipindahkan sebagai fitur baru. Editor dan aturan paket Rimba tetap menjadi acuan kemampuan yang tersedia; perubahan ini menyesuaikan sampul/gaya dengan sistem tersebut.

Paket siap impor ulang: **`resources/template-starter/undangan-minimalis-rimba.zip`**. File sumber hasil adaptasi di folder yang sama memakai awalan `minimalis-interaktif-`: `template.json`, `cover.html`, `style.css`, dan `preview.png`. Saat dikemas, nama di dalam ZIP adalah `template.json`, `cover.html`, `style.css`, dan `assets/preview.png`. Thumbnail tipografi 600 × 1200 px dibuat ulang dengan font lokal; gambar tersebut bukan screenshot browser.

Arsip asli tetap utuh dan dicadangkan ke `storage/app/private/backups/template-imports/undangan-minimalis-original-20261102.zip`; hash salinan cocok dengan sumber. Jangan unggah ZIP hasil adaptasi kembali dengan slug yang sama pada instalasi lokal ini karena desain sudah terdaftar. Identitas/penayangannya dapat diatur melalui **Admin → Desain Undangan → Minimalis Interaktif**. Tidak ada pesanan, paket, akun atau data undangan lama yang diubah saat pemasangan template ini.

## Tiga mode pembayaran



| Mode | Konfigurasi | Perilaku |
| --- | --- | --- |
| Akses langsung untuk pengujian | `RIMBA_PAYMENTS_ENABLED=false` | Checkout menuju dashboard dengan status `preview`; pesanan non-demo `pending`/`preview` boleh diedit. Tidak menandai pembayaran lunas dan tidak menghasilkan struk lunas. |
| Simulasi lokal | `RIMBA_PAYMENTS_ENABLED=true`, `RIMBA_PAYMENTS_DEMO=true`, `APP_ENV=local` atau `testing` | Checkout baru menyimulasikan transfer bank tanpa nomor rekening asli. Pilih berhasil/tertunda/gagal/kedaluwarsa; berhasil langsung menuju dashboard. Pesanan demo QR lama tetap dapat digunakan. |
| Transfer Virtual Account Midtrans | `RIMBA_PAYMENTS_ENABLED=true`, `RIMBA_PAYMENTS_DEMO=false` | Pesanan baru memakai transfer bank; membutuhkan `MIDTRANS_SERVER_KEY`, `MIDTRANS_BANK` (default `bca`), serta pilihan sandbox/live melalui `MIDTRANS_PRODUCTION`. Transaksi QRIS yang sudah terbit tetap diproses sampai selesai. |

**Konfigurasi lokal saat audit: simulasi aktif.** Nilai contoh instalasi baru di `.env.example` berbeda: pembayaran aktif dan simulasi nonaktif. Setelah mengubah environment, jalankan `php artisan config:clear`.

Simulasi tidak menghubungi Midtrans, tidak memindahkan uang, dan struknya ditandai sebagai simulasi. Portal/aksi simulasi tidak tersedia di produksi; status lunas pada pesanan demo tidak memberikan akses saat simulasi dinonaktifkan. Pesanan lama tidak otomatis diubah menjadi transaksi demo atau lunas.

QR dummy `public/assets/payment-demo-qr.png` berisi URL `http://192.168.18.90:8001/pembayaran/demo`. Pindai memakai kamera/Google Lens; QR ini bukan QRIS bank/e-wallet dan tidak memuat identitas pesanan. Ponsel dan komputer perlu berada di jaringan yang sama, dengan server pada IP/port tersebut. Bila IP/port berubah, gambar QR harus dibuat ulang; mengubah `APP_URL` saja tidak mengubah isi PNG. Setelah membuka portal, pelanggan masuk dan hanya dapat melanjutkan pesanan miliknya.

Alur Midtrans memeriksa kepemilikan pesanan, signature webhook, nomor pesanan, nominal, jenis pembayaran, identitas transaksi, dan rekening VA melalui status provider. Notifikasi lama tidak menurunkan transaksi yang sudah lunas; refund menonaktifkan akses editor. Jika respons charge terputus, gunakan **Periksa Status** untuk memulihkan nomor VA atau QR lama sebelum mencoba kembali. Integrasi diuji dengan HTTP fake, bukan transaksi uang nyata.

### Transfer dengan konfirmasi dan aktivasi dashboard otomatis

1. Pelanggan masuk dengan email terverifikasi, memilih paket dan tema, lalu checkout. Harga dan bank tujuan diambil dari server. Satu pesanan dan draf undangan terhubung ke akun pelanggan; editor masih terkunci.
2. Pada halaman pembayaran, pelanggan menekan **Buat Nomor Transfer**. Server membuat transaksi `bank_transfer` melalui Core API Midtrans dan menyimpan nomor Virtual Account, bank, serta ID transaksi. Menekan tombol lagi tidak membuat transaksi tambahan.
3. Pelanggan membayar melalui kanal Virtual Account bank tujuan sesuai nominal pesanan. Bukti transfer tidak perlu diunggah.
4. Midtrans mengirim webhook ke `/payments/midtrans`. Server memeriksa signature SHA-512, lalu mengambil status langsung dari Midtrans. Hanya `settlement` yang diterima dengan pemeriksaan fraud yang sesuai yang menandai pesanan `paid`.
5. Status lunas otomatis membuka hak edit melalui policy yang sudah ada. Halaman pembayaran memeriksa status setiap 10 detik selama tab terlihat dan mengarahkan pelanggan ke dashboard setelah terkonfirmasi. Jika halaman sudah ditutup, pelanggan dapat masuk kembali dan mengakses dashboard dengan akun yang sama. Tidak ada akun atau undangan tambahan yang dibuat.

Konfigurasi sandbox untuk menguji integrasi:

```dotenv
RIMBA_PAYMENTS_ENABLED=true
RIMBA_PAYMENTS_DEMO=false
MIDTRANS_SERVER_KEY=<server-key-sandbox-milik-merchant>
MIDTRANS_PRODUCTION=false
MIDTRANS_BANK=bca
```

`MIDTRANS_BANK` mendukung `bca`, `bni`, `bri`, atau `cimb`; pilih bank yang aktif pada akun merchant. Bank disimpan pada pesanan baru sehingga perubahan konfigurasi tidak mengganti rekening transaksi yang sudah dibuat. Transfer mengikuti kanal Virtual Account bank terkait; BCA VA memerlukan kanal BCA, sedangkan dukungan transfer antarbank mengikuti bank dan ketentuan Midtrans.

Jalankan `php artisan migrate --no-interaction` lalu `php artisan config:clear`. Migrasi menambahkan detail VA dan memindahkan pesanan non-demo yang belum memiliki transaksi eksternal ke metode transfer. Pesanan QRIS yang sudah memiliki transaksi tidak dikonversi.

Di dashboard Midtrans, atur **Settings → Configuration → Payment Notification URL** menjadi `https://domain-anda/payments/midtrans`. Endpoint harus dapat dijangkau internet melalui HTTPS; `localhost` atau IP LAN tidak menerima webhook Midtrans. Jika webhook terlambat, tombol **Periksa Status Pembayaran** mengambil status provider secara langsung. Kegagalan menghubungi provider tidak mengaktifkan akses; webhook mendapat HTTP 503 agar dapat dikirim ulang.

Uji sandbox sampai status settlement dan dashboard aktif, lalu gunakan server key produksi, `MIDTRANS_PRODUCTION=true`, serta Core API/bank VA yang sudah diaktifkan merchant untuk menerima transfer asli. Jangan memasukkan server key ke JavaScript atau membagikannya kepada pelanggan. Referensi: [Bank Transfer Midtrans](https://docs.midtrans.com/docs/coreapi-core-api-bank-transfer-integration), [verifikasi webhook](https://docs.midtrans.com/docs/https-notification-webhooks).

## Integrasi koleksi digitalrimba — 3 November 2026

**Laravel/MySQL menjadi pusat akun, pesanan, hak paket, data undangan, unggahan, dan RSVP.** Tujuh tema dari `digitalrimba/invitation/themes` telah didaftarkan dan diaktifkan pada katalog MySQL lokal: Warm Narrative, Soft Bloom, Prada Melati, Insang Kencana, Noir Vow, Pavilion Romance, dan Twilight Castle.

Alur pelanggan: **Katalog → pilih desain/paket → dashboard → edit dan simpan draf → preview → terbitkan → tamu mengisi RSVP → respons terlihat di editor pelanggan.** Ketentuan satu undangan per akun, snapshot paket, akses pemilik, pembayaran, dan masa aktif mengikuti Laravel yang sudah ada. Perubahan desain tidak membuat undangan atau akun tambahan.

### Tampilan yang langsung tersedia di Laravel

- Buka `/preview/soft-bloom`, `/preview/noir-vow`, atau `/preview/{slug-tema}` untuk contoh. Tema baru juga muncul pada `/katalog` dan pilihan template di editor.
- **Warm Narrative kini memakai renderer React aslinya** pada instalasi lokal, termasuk ornamen, amplop, layout desktop/mobile, dan animasi. Enam tema lain tetap memakai adapter Blade sampai renderer masing-masing diaktifkan.
- Adapter Blade memakai palet dari `invitation.config.json` dan ornamen lokal yang tersedia; adapter tersebut merupakan adaptasi, bukan salinan seluruh komponen React. Data pasangan/rekening/foto contoh tidak diimpor ke undangan pelanggan. Font website utama tetap Playfair Display SC dan Mazzard; undangan React mempertahankan font desainnya.
- Draf dapat disimpan melalui tombol Simpan tanpa menerbitkan undangan. Preview teks sementara tidak menyimpan data; foto/musik baru perlu disimpan seperti alur editor sebelumnya.
- Form RSVP Laravel menyimpan ke `guest_responses`, terhubung ke undangan dan dashboard pemilik. Preview desain/draf tidak menerima RSVP.
- Sampul katalog SVG dibuat dari palet tema; endpoint aset hanya melayani gambar yang diizinkan di `public/images` tema. Berkas konfigurasi, source, PHP/JS, direktori lain, dan jalur keluar folder tidak dapat diunduh melalui endpoint tersebut.

Untuk sinkronisasi ulang, gunakan tombol **Hubungkan Koleksi Rimba** pada **Admin → Desain Undangan**, atau:

```powershell
php artisan rimba:themes-sync --no-interaction
```

Sinkronisasi mempertahankan nama, alamat preview, status tersembunyi/populer, dan pengaturan admin pada desain yang sudah terhubung. Konflik slug dengan desain lain membatalkan sinkronisasi tanpa menimpa data. Untuk deployment adapter, sertakan konfigurasi dan aset lokal pada direktori `digitalrimba/invitation/themes` dalam artefak aplikasi; sumber tersebut belum diganti menjadi paket Composer/npm.

Saat mengintegrasikan satu tema, pilih ID tersebut agar desain lain tidak ikut ditambahkan:

```powershell
php artisan rimba:themes-sync --theme=twilight-castle --no-interaction
```

Tombol **Hubungkan Koleksi Rimba** dan command tanpa `--theme` melewati desain yang pernah dihapus. Pemulihan workspace harus disengaja dan menyebut ID yang dipilih; `--restore` tanpa pilihan ditolak. Contoh berikut hanya digunakan jika memang ingin mengembalikan Soft Bloom sebagai desain baru dengan metadata sumber:

```powershell
php artisan rimba:themes-sync --theme=soft-bloom --restore --no-interaction
```

### Jalur data untuk renderer React / Cloudflare

API versi pertama tersedia pada Laravel:

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/v1/invitations/{slug}` | Data publik yang sudah disaring berdasarkan snapshot paket; respons memuat `schema_version: 1`, slug, tanggal publikasi, dan `content` sesuai kontrak tema. |
| `POST /api/v1/invitations/{slug}/rsvp` | Menyimpan `name`, `attendance` (`yes/no/maybe`), `guests` (1–10), dan `message` opsional. Sukses hanya setelah tersimpan, dengan HTTP 201. |

API publik tidak mengirim akun, email, pesanan, atau path penyimpanan privat. Draf, undangan kedaluwarsa, dan undangan tanpa hak akses memberi HTTP 404. Data publik tidak dicache agar perubahan publikasi/hak akses segera diperiksa. Pembacaan API dibatasi terpisah dari pengiriman RSVP; kedua jalur RSVP berbagi batas lima percobaan per menit per undangan/IP. Form web mempertahankan CSRF; API RSVP merupakan endpoint tamu stateless dengan validasi dan rate limit sendiri.

Ketujuh source renderer React kini memakai loader kontrak yang sama; Prada Melati dan Pavilion Romance juga mengambil data pelanggan. Form RSVP React meneruskan permintaan melalui endpoint server tema `/api/rsvp`, menampilkan error saat gagal, dan tidak lagi memakai simulasi `setTimeout`. Preview tanpa identitas undangan menonaktifkan pengiriman. Musik kosong tidak diganti lagu demo, dan metadata judul memakai nama pasangan yang dimuat.

Untuk menjalankan renderer React secara terpisah, atur pada environment **server tema dan router**, bukan pada browser:

```dotenv
API_URL=http://127.0.0.1:8000
INVITATION_API_PATH=/api/v1/invitations
```

Pada hosting, ganti `API_URL` dengan origin HTTPS Laravel yang nyata. Nilai `https://api.rimba.io` di berkas Wrangler adalah konfigurasi contoh sebelumnya, bukan bukti domain/hosting sudah aktif. Router telah mengenali tujuh binding tema. Tema tidak dikenal, data tidak valid, dan kegagalan backend tidak diganti dengan undangan demo/rekening contoh. Loader juga memvalidasi struktur data bersarang sebelum dirender.

**Status renderer React:** Warm Narrative telah terhubung dengan halaman Laravel, merespons HTTP 200 dan lulus typecheck TypeScript pada runtime lokal. Loader API/routing tema lain diuji pada kontrak/handler; production build, aset CDN seluruh tema, deployment Cloudflare, dan typecheck enam tema lainnya belum diverifikasi. Tidak ada akun/database PostgreSQL dari aplikasi Go atau dashboard Next.js lama yang dipindahkan/disinkronkan; alur pelanggan aktif memakai dashboard Laravel. Endpoint unggahan dan pengiriman email lama pada monorepo bukan bagian dari alur Laravel ini.

### Warm Narrative asli pada katalog dan dashboard

Preview awal `http://127.0.0.1:3101/?to=Nama+Tamu` kini memiliki jalur terintegrasi `/rimba` pada renderer yang sama. Buka **`http://127.0.0.1:8000/preview/warm-narrative`** dari website utama untuk melihatnya melalui katalog. Sampul katalog memakai JPG asli. Halaman edit desain admin memakai renderer yang sama; admin tetap mengatur nama, kategori, penayangan, dan status populer melalui portal admin.

Editor pelanggan mengirim data Laravel yang telah disaring menurut snapshot paket ke renderer. Nama lengkap, orang tua, hashtag, dan kutipan dapat diedit pada bagian Data Pasangan. Foto/musik/video tetap diunggah lewat Laravel, termasuk kuota dan akses privatnya. Rundown, turut mengundang, warna/font dan pengurangan animasi mengikuti hak paket. Data belum disimpan tetap menjadi preview; update teks tidak memuat ulang iframe/animasi. Penggantian nama tamu atau renderer memuat dokumen baru sesuai kebutuhan.

Jalur ini memakai pesan dengan pemeriksaan origin, identitas window, dan channel acak per halaman. Draf hanya disediakan oleh halaman Laravel yang telah mengotorisasi pemilik. CSRF token tetap berada di dokumen Laravel; renderer tidak menerima token tersebut. RSVP undangan terbit diteruskan melalui parent ke route web Laravel dengan CSRF, validasi, dan rate limit; berhasil ditampilkan hanya setelah HTTP 201 dari penyimpanan. Preview katalog/admin/draf menonaktifkan pengiriman. Respons tersimpan pada tabel dan dashboard pelanggan yang sama.

CSP hanya mengizinkan origin renderer yang dikonfigurasi pada halaman terkait. Editor juga mengizinkannya agar preview `srcdoc` mewarisi aturan yang sesuai. Dokumen bridge tidak dicache. Nilai warna divalidasi, data JSON di-escape untuk konteks HTML, serta tanggal/foto yang kosong memakai placeholder. Peta/kalender tampil ketika datanya tersedia; tanggal kalender dikonversi ke format UTC Google Calendar.

Laravel dan renderer perlu tetap berjalan. Untuk memulai renderer setelah terminal ditutup:

```powershell
.\Start-OriginalTheme.ps1 -Theme warm-narrative -PackageManager npm -Integrated
```

Jika dependensi runtime belum tersedia, tambahkan `-InstallDependencies`. Flag `-Integrated` menyalin komponen bridge dari working tree ke runtime kompatibel, termasuk perbaikan pengikatan data; snapshot `original-4dad614` tetap utuh. Berkas sumber bridge berada di `digitalrimba/invitation/themes/adat/kenangan/warm-narrative/src/app/rimba/page.tsx`.

Pada environment Laravel lokal, origin default adalah `http://127.0.0.1:3101`. Override dengan `RIMBA_WARM_NARRATIVE_RENDERER_URL` jika port/origin berubah, kemudian jalankan `php artisan config:clear`. Pada produksi tidak ada origin default: wajib konfigurasi origin HTTPS renderer yang benar. Server Next.js produksi harus menentukan `NEXT_PUBLIC_STUDIO_ORIGINS` sebagai daftar origin Laravel yang tepat, dipisahkan koma. Gunakan subdomain pada situs yang sama agar cookie media privat tetap bekerja pada preview; deployment lintas situs memerlukan penanganan media privat tersendiri. URL lokal komputer tidak berlaku untuk browser ponsel/hosting.

Penilaian arah visual: Warm Narrative mempertahankan karakter romantis klasik, tipografi serif, kertas hangat, dan ornamen sakura. Website katalog tetap memakai identitas minimalis Rimba. Label teks bawaan undangan asli masih berbahasa Indonesia; pilihan bahasa tidak menerjemahkan seluruh teks statis komponen React. Pengujian HTTP, typecheck, protokol, akses dan penyimpanan telah dilakukan; belum ada screenshot/tes browser baru untuk seluruh interaksi pada tahap ini.

### Preview versi asli sebelum perubahan integrasi

Sumber tujuh tema dari commit awal `digitalrimba` **`4dad61451ea70792d2e561dc67f5c74db0414066`** telah dipisahkan di `storage/app/private/theme-previews/original-4dad614/invitation/themes/`. Ini versi Git yang tersedia sebelum perubahan integrasi; bukan pemulihan dari arsip lain sebelum folder dipindahkan. Working tree integrasi tetap dipertahankan.

Dua sampul yang memang sudah tersedia dalam commit asli dapat dibuka langsung:

- Soft Bloom: `http://127.0.0.1:8000/assets/original-previews/soft-bloom.jpg`
- Warm Narrative: `http://127.0.0.1:8000/assets/original-previews/warm-narrative.jpg`

Berkas JPG tersebut disalin langsung dari Git dan cocok byte per byte dengan sumbernya; keduanya merupakan gambar sampul tersimpan, bukan screenshot hasil render baru. Lima tema lain belum mempunyai screenshot katalog tersimpan.

Launcher `Start-OriginalTheme.ps1` menyiapkan snapshot awal, memeriksa hash konfigurasi, halaman, layout, manifest, dan lockfile dengan normalisasi line ending Git, kemudian menjalankan tema Next.js terpisah pada localhost. Tidak ada data akun/pembayaran pelanggan yang dipakai oleh preview asli. Pemeriksaan `-PrepareOnly` telah berhasil untuk tujuh tema:

```powershell
.\Start-OriginalTheme.ps1 -Theme soft-bloom -PrepareOnly
.\Start-OriginalTheme.ps1 -Theme soft-bloom -InstallDependencies
```

Untuk Soft Bloom, perintah kedua memerlukan **Bun 1.3.5** sesuai `digitalrimba/package.json` serta koneksi internet. Instalasi memakai lockfile asli dengan `--frozen-lockfile --ignore-scripts`, mengikuti [dokumentasi Bun](https://bun.com/docs/pm/cli/install); manifest dan versi dependensi tidak dinaikkan. Setelah terpasang, jalankan `.\Start-OriginalTheme.ps1 -Theme soft-bloom` tanpa flag instalasi. Preview baru tersedia di `http://127.0.0.1:3101/?to=Nama+Tamu` setelah Next.js berhasil dijalankan. Gunakan `-Theme noir-vow`, `insang-kencana`, `warm-narrative`, `prada-melati`, `pavilion-romance`, atau `twilight-castle` untuk tema lain dan `-Port` untuk port lain.

Sesuai permintaan memakai NPM, **Warm Narrative** mendukung pilihan `-PackageManager npm`. NPM 11.6.2 sudah tersedia pada lingkungan yang diperiksa. Pemeriksaan log terbaru menemukan bahwa lockfile asli cocok dengan manifest, tetapi kombinasi paketnya mengandung konflik peer: **Next.js 16.2.5** tidak memenuhi persyaratan **`@opennextjs/cloudflare@1.20.0`: `>=15.5.18 <16 || >=16.2.6`**. NPM pengguna berhenti dengan `ERESOLVE`; baris `throw` pada PowerShell meneruskan kegagalan NPM tersebut.

Launcher kini membuat runtime terpisah pada `storage/app/private/theme-previews/npm-compatible-4dad614/`. Pada runtime ini saja, `next` dan `eslint-config-next` disesuaikan menjadi **16.2.6**. Source tampilan, snapshot asli, serta manifest aslinya tidak diubah. Instalasi pertama memakai `npm install --ignore-scripts` untuk menghasilkan lockfile yang kompatibel; instalasi ulang dari lockfile runtime yang selesai memakai `npm ci`. Tidak memakai `--force` atau `--legacy-peer-deps`. Penanda keberhasilan ditulis hanya setelah package manager berhasil, sehingga direktori instalasi parsial tidak dianggap siap.

```powershell
.\Start-OriginalTheme.ps1 -Theme warm-narrative -PackageManager npm -InstallDependencies
```

Pilihan `Auto` menggunakan jalur runtime NPM tersebut apabila lockfile NPM asli tersedia dan Bun untuk tema lainnya. Percobaan `npm ci` awal dari lingkungan agen gagal dengan `EACCES`; percobaan pengguna berikutnya mengungkap konflik `ERESOLVE` di atas. Penyiapan lockfile dari agen juga sempat terhenti pada metadata `eslint-config-next`. Setelah pemasangan melalui terminal pengguna, Warm Narrative berhasil berjalan. Empat tes khusus verifikasi manifest lulus; source tampilan awal disalin dari snapshot. Flag `-Integrated` kemudian menambahkan pengikatan data dan perbaikan komponen pada runtime, sedangkan snapshot asli tetap utuh.

**Riwayat penyiapan awal:** unduhan npm dari lingkungan agen ditolak (`EACCES`) dan cache tidak memuat dependensi lengkap. Setelah instalasi melalui terminal pengguna dan perbaikan konflik versi, runtime Warm Narrative sudah berjalan di 3101, terhubung ke Laravel, serta lulus typecheck. Status instalasi enam tema lain belum berubah. Soft Bloom, Noir Vow, dan Insang Kencana memiliki ornamen lokal; tema lain bergantung pada CDN asli yang belum seluruhnya diverifikasi. Launcher menggunakan ornamen lokal jika tersedia dan konfigurasi CDN asli jika tidak tersedia. Font Google dan foto eksternal source asli juga membutuhkan koneksi.

### Preview mandiri Minimalist / Noir Vow tanpa perubahan desain

Folder `digitalrimba/invitation/themes/minimalist` saat diperiksa berisi satu tema: `kenangan/noir-vow`. Tema ini memiliki 13 section, palet monokrom, amplop pembuka, nama tamu melalui `?to=`, countdown, kontrol musik, peta, tautan kalender, formulir RSVP dan salin rekening. README di dalam tema masih menyebut Soft Bloom; teks dokumentasi warisan tersebut tidak dipakai sebagai identitas runtime dan tidak diubah pada pekerjaan preview ini.

```powershell
.\Start-OriginalTheme.ps1 -Theme noir-vow -CurrentSource -Port 3105
```

Buka `http://127.0.0.1:3105/?to=Nama+Tamu`. Flag `-CurrentSource` memakai isi working tree saat ini, berbeda dari preview snapshot Git awal. Launcher menyalin kode, konfigurasi dan aset apa adanya ke runtime privat, memakai Webpack dan memakai ulang graph dependensi identik yang sudah terpasang pada runtime Warm Narrative. Next.js 16.2.6 hanya berlaku pada runtime kompatibel; manifest serta file sumber tema tetap utuh. Tidak ada template yang dipulihkan ke database/katalog dan tidak ada data pelanggan yang diubah. Flag ini khusus Noir Vow, tidak digabung dengan `-Integrated`/`-Build`, dan memerlukan runtime Warm Narrative yang sudah siap. Server mandiri ini belum masuk pengawasan `Start-Rimba.ps1`; jalankan kembali setelah komputer dinyalakan ulang.

Verifikasi 4 November 2026: 79 file kode/konfigurasi/aset pada runtime cocok byte per byte dengan sumber; seluruh 29 aset gambar/video lokal dan MP3 lokal merespons HTTP 200. Sebanyak 100 tes JavaScript aplikasi, 33 tes kontrak tema dan typecheck lulus. Pengujian Chrome terisolasi memeriksa buka amplop, countdown, buka/tutup peta dan isian RSVP; tidak ditemukan exception JavaScript atau overflow horizontal pada lebar 320, 390, 768 dan 1440 px. Screenshot disimpan di `storage/screenshots/noir-vow-*.png`.

Batas preview mengikuti sumber: RSVP demo dapat diisi tetapi tombol kirim dinonaktifkan sampai ada undangan terbit; tidak ditampilkan keberhasilan simpan palsu. Font Bodoni Moda/Jost/Imperial Script dari Google Fonts, foto Unsplash, musik katalog CDN dan isi peta membutuhkan akses eksternal. Dalam lingkungan pengujian, font asli gagal diunduh, foto eksternal belum termuat dan musik CDN belum dapat diverifikasi; font cadangan yang muncul bukan perubahan pada sumber desain. Video lokal sudah dapat diputar. Aset eksternal tidak diganti dengan aset lain, dan MP3 lokal tidak menggantikan lagu CDN yang dipilih konfigurasi.

### Lokasi master internal dan pemindahan dari arsip

**Lokasi aktif mulai 4 November 2026:** master undangan berada di `resources/invitations`, bukan lagi di folder monorepo `digitalrimba`.

```text
resources/invitations/
  _shared/                         # bridge, slideshow dan komponen bersama
  themes/
    adat/kenangan/warm-narrative/
    adat/kenangan/lentera-xi-scroll/
    adat/kenangan/prada-melati/
    adat/kenangan/insang-kencana/
    dongeng/kisah/twilight-castle/
    minimalist/kenangan/noir-vow/
    minimalist/kenangan/modern-editorial-slideshow/
    minimalist/kenangan/minimalis-burgundy/
    minimalist/kenangan/ivory-bloom-scroll/
    elegant/kenangan/olive-vow-scroll/
    elegant/kenangan/sage-amour-scroll/
    floral/kenangan/soft-bloom/
    floral/kenangan/pavilion-romance/
public/assets/renderers/           # hasil build browser + sampul katalog
```

Pemindahan mencakup **690 file / 152.287.338 byte**, termasuk kode, manifest/config, aset dan komponen bersama. Semua checksum SHA-256 sebelum/sesudah cocok. Windows menolak pemindahan direktori themes sekaligus, sehingga berkas disalin, diperiksa satu per satu, lalu dipindahkan ke salinan tujuan yang identik. Tidak ada file master tersisa di lokasi lama. Penghapusan direktori kosong ditolak peninjauan persetujuan otomatis; direktori kosong tersebut tidak digunakan. Bagian lain folder monorepo lama dipertahankan sebagai arsip lokal dan diabaikan Git melalui `/digitalrimba/`.

`WorkspaceThemeCatalog` sekarang membaca konfigurasi, manifest dan aset dari `resource_path('invitations/...')`. Jalur compiler, impor bridge Floral, helper preview lokal serta seluruh pengujian sumber mengikuti lokasi baru. Jalur impor relatif di dalam master tetap sama, sehingga semua file master dapat dipindahkan tanpa perubahan byte. Katalog, dashboard admin, editor pelanggan, penyimpanan, publikasi dan RSVP tetap memakai ID tema yang sama; tidak dilakukan perubahan data undangan/pesanan atau migrasi database.

Nilai metadata database `template_package.source = digitalrimba` dipertahankan untuk kompatibilitas. Nilai tersebut adalah penanda format master lama, **bukan lokasi filesystem**, dan tidak membuat aplikasi memerlukan folder lama. Jangan mengganti nilainya secara manual pada database pelanggan.

**Untuk hosting Laravel:** sertakan struktur aplikasi Laravel biasa, `resources/invitations` dan hasil build `public/assets/renderers`. Document root server tetap `public`, sehingga sumber master di resources tidak dipublikasikan sebagai file web. Folder `digitalrimba`, snapshot/cache pengembangan di `storage/app/private/theme-previews`, serta node_modules pengembangan tidak diperlukan untuk melayani katalog dan undangan yang sudah dibangun. Tetap sertakan storage unggahan aplikasi yang memang diperlukan oleh undangan pelanggan/import ZIP. Pembangunan bundle dapat dilakukan lokal sebelum upload; perintahnya tetap `node resources/js/build/build-renderers.mjs` dan saat ini memakai dependensi yang sudah terpasang dalam cache build lokal.

Preview historis opsional melalui `Start-OriginalTheme.ps1` kini memakai snapshot privat yang sudah tersedia, tanpa membaca Git/folder monorepo lama. Pemeriksaan integritas file terlindungi tetap dilakukan dengan membandingkan byte terhadap `original-source.tar`; mode historis berhenti jika snapshot tidak tersedia atau telah diubah. Mode sumber terbaru/renderer terintegrasi menyalin source aktif dari resources. Pemeriksaan PrepareOnly Noir Vow dan Warm Narrative berhasil tanpa referensi folder monorepo. Snapshot historis bukan kebutuhan hosting.

Verifikasi akhir: **359 tes PHP / 3.224 assertion**, **118 tes JS**, formatter dan build tujuh master beserta dua demo sumber lulus. Preview, renderer dan sampul ketujuh tema serta endpoint aset Soft Bloom merespons HTTP 200. Bukti checksum dan HTTP: `storage/framework/testing/master-relocation-result.json` dan `master-relocation-http.json`. Penyebutan lokasi lama pada bagian riwayat di bawah menggambarkan kondisi sebelum pemindahan ini.

### Sampul katalog sesuai master dan proporsi penuh

Pembaruan 4 November 2026 mengganti sampul generik pada katalog tujuh master dengan **render statis komponen pembuka asli setiap template**. Ini bukan gambar baru hasil ilustrasi atau screenshot yang diklaim tanpa pengambilan browser. Warna, huruf, ornamen dan susunan sampul berasal dari source masing-masing; contoh Insang Kencana tetap memakai aset/palet hijau-emasnya sendiri, berbeda dari Soft Bloom. Font dan warna situs utama tetap dipertahankan.

- Kartu memakai proporsi **390:844**, menggantikan 3:4 yang memotong bagian bawah gambar lama. Sampul diskalakan utuh memakai ukuran kartu, tanpa pembesaran hover yang memotong tepi. Susunan tetap empat kolom di desktop dan dua di mobile/tablet.
- Halaman katalog memiliki tinggi minimum viewport setelah memperhitungkan header desktop/mobile. Gambar biasa yang diunggah melalui sistem impor memakai `object-fit: contain` agar seluruh sampul terlihat.
- Build menghasilkan `public/assets/renderers/{key}/catalog-cover.html` dari komponen source dan CSS renderer asli. Tidak ada runtime React, script, RSVP atau musik di dalam sampul. Noir Vow memakai video latar aslinya dalam keadaan tidak autoplay, dengan preload metadata untuk frame awal; video tidak diputar sebagai animasi kartu.
- Sampul disajikan sebagai iframe statis berukuran 390x844, diskalakan oleh `public/assets/catalog-covers.js`. Iframe diberi sandbox tanpa izin script, tidak menerima pointer/fokus keyboard dan tidak mengambil alih tautan kartu. Sampul pertama eager; sisanya lazy. Jika gambar gagal dimuat, keterangan singkat menyarankan membuka undangan untuk mencoba kembali.
- `Theme::catalogCoverUrl()` menunjuk artefak sesuai ID master dengan versi waktu build. Gambar lama tetap menjadi fallback ketika artefak belum dibangun. Sumber gambar template, konten pelanggan, pengaturan admin, harga dan hak paket tidak diubah. Tombol dan konteks kembali dari preview tetap mengikuti perilaku katalog sebelumnya.

Bangun ulang sampul bersamaan dengan renderer melalui `node resources/js/build/build-renderers.mjs`. CDN asli dan Google Fonts tetap memerlukan jaringan. Verifikasi: **358 tes PHP / 3.207 assertion**, **117 tes JS**, formatter dan lint Taste Skill untuk perubahan katalog lulus. Katalog, tujuh sampul dan aset lokal yang dirujuk merespons HTTP 200; artefaknya berbeda dan tidak memuat script/audio. Hasil HTTP ada di `storage/framework/testing/catalog-cover-http.json`.

Batas pemeriksaan: Chrome/Edge pada sesi ini gagal menginisialisasi proses grafis, sehingga tidak tersedia screenshot baru untuk menilai tampilan pada tiga viewport. Pengujian render/ukuran/HTTP tidak dianggap sebagai pemeriksaan visual browser. `npm run build` juga belum dapat berjalan karena Vite belum terpasang di node_modules root; aplikasi lokal saat ini memakai fallback CSS/JS dari `public/assets` yang sudah diverifikasi melalui HTTP. Dependensi tidak diubah atau dipasang ulang.

### Integrasi master Floral ke katalog, admin dan pelanggan

**Status terbaru (4 November 2026):** Soft Bloom dan Pavilion Romance telah diaktifkan kembali atas permintaan pengguna. Keduanya kini memakai master versi `1.0.0` yang sama pada katalog, preview admin, editor pelanggan dan undangan terbit. Pemulihan dijalankan secara terbatas untuk dua ID tersebut; tanda penghapusan desain lain tetap dipertahankan. Data undangan pelanggan yang sudah ada tidak diganti.

| Template | Preview terintegrasi | Sumber dekorasi |
| --- | --- | --- |
| Soft Bloom | `http://127.0.0.1:8000/preview/soft-bloom?to=Nama+Tamu` | 28 gambar lokal asli |
| Pavilion Romance | `http://127.0.0.1:8000/preview/pavilion-romance?to=Nama+Tamu` | CDN asli `assets-themes.rimba.io/floral/kenangan/pavilion-romance` |

- Admin mengelola keduanya melalui **Desain Undangan**: nama, kategori, status tampil dan preview mengikuti sistem yang sudah ada.
- Pelanggan memilihnya melalui **Edit Undangan > Template Undangan > Terapkan Template**. Nama lengkap/panggilan, orang tua, foto mempelai, Instagram, judul, kutipan, salam/penutup, tanggal, lokasi, galeri, musik dan rekening mengikuti data editor. Username Instagram ditampilkan singkat dan dapat ditekan untuk membuka profil.
- Salam dan penutup dapat diedit dari accordion **Salam & Penutup** untuk kedua Floral dan Prada Melati; nilai awal Floral mengikuti tulisan asli tanpa mengubah JSON contoh. Foto mempelai terpisah dari galeri. Foto yang belum diisi tidak menghasilkan atribut sumber kosong maupun permintaan ke akar CDN.
- Hak fitur tetap memakai snapshot paket Laravel: cerita/dresscode/resepsi mengikuti `story`, video mengikuti `video`, sedangkan palet/font/animasi/rundown/turut mengundang mengikuti `custom_style`. Folder sumber Kenangan tidak menentukan hak fitur pelanggan. Aset bunga dan komposisi asli tidak diganti; pilihan palet menyesuaikan permukaan dan wash dekoratif sekaligus. Pilihan animasi mengatur kelopak asli serta mengikuti preferensi perangkat ketika tidak ada pilihan eksplisit.
- Preview editor membuka isi langsung agar amplop tidak menghalangi pengeditan. Preview katalog dan undangan tamu mempertahankan amplop pembuka. Perubahan memakai bridge yang memeriksa origin, jendela pengirim dan channel; penyimpanan dan RSVP tetap melalui Laravel. RSVP contoh/privat tidak mengirim jawaban. Formulir publik menunggu konfirmasi simpan sebelum menampilkan sukses dan menampilkan kegagalan bila ditolak.
- Pavilion tetap memakai CDN sesuai persetujuan pengguna. Catatan kecil yang dapat dibuka muncul bila dekorasi CDN gagal dimuat, termasuk pada renderer terintegrasi. Ketersediaan gambar tersebut tetap bergantung layanan CDN; tidak dibuat gambar pengganti.

Bundle produksi berada di `public/assets/renderers/{key}/` dengan `kind: integrated`. Demo sumber lama tetap ada di `/preview-asli/{key}` pada lingkungan lokal/testing; bundlenya dipisahkan ke `public/assets/renderers/{key}/source/` dengan `kind: source-demo`, sehingga data contoh tidak menggantikan data pelanggan. Build tanpa argumen sekarang mencakup **tujuh master**, dan membuat dua bundle demo sumber Floral tambahan:

```powershell
node resources/js/build/build-renderers.mjs
# Hanya membangun ulang dua master Floral beserta demo sumbernya:
node resources/js/build/build-renderers.mjs soft-bloom pavilion-romance
# Pemulihan terbatas yang sudah dijalankan pada database lokal:
php artisan rimba:themes-sync --theme=soft-bloom --theme=pavilion-romance --restore --no-interaction
```

Server Node terpisah tidak diperlukan untuk membuka keduanya. Dependensi aplikasi/paket sumber tidak diubah. Loader build kini menolak kesalahan sintaks TSX agar kode rusak tidak diterbitkan sebagai bundle parsial. Pemeriksaan integrasi mencakup katalog/admin, pemilihan template, kesamaan preview sebelum/sesudah simpan, publikasi, RSVP, isolasi akun dan tiga kombinasi hak paket. Tes frontend menjalankan komponen asli untuk teks, foto kosong, video, preferensi animasi dan respons RSVP, bukan hanya memeriksa teks file sumber. Typecheck kedua entrypoint Floral tidak memiliki diagnostic. Pemeriksaan visual browser langsung belum tersedia; hasil HTTP/render React tidak dianggap sebagai screenshot.

Verifikasi akhir integrasi Floral: **357 tes PHP / 3.134 assertion**, **114 tes JS aplikasi** dan **33 tes kontrak Soft Bloom** lulus; kedua entrypoint Floral lolos typecheck tanpa diagnostic. Build tujuh master dan dua demo sumber berhasil. HTTP katalog, preview tujuh template, JS dan CSS semuanya 200. Ketiga puluh satu aset publik asli cocok byte demi byte pada bundle terintegrasi maupun demo sumber. Sinkronisasi database lokal menambahkan tepat dua desain.

### Review dan preview sumber Floral (riwayat sebelum integrasi)

Permintaan review subfolder `digitalrimba/invitation/themes/floral` menghasilkan dua preview sumber lokal yang terpisah dari katalog:

| Sumber | Preview | Aset publik lokal |
| --- | --- | --- |
| `kenangan/soft-bloom` | `http://127.0.0.1:8000/preview-asli/soft-bloom?to=Nama+Tamu` | 28 gambar, ikon dan MP3; 30 file |
| `kenangan/pavilion-romance` | `http://127.0.0.1:8000/preview-asli/pavilion-romance?to=Nama+Tamu` | Ikon; 28 referensi dekorasi memakai CDN asli |

Folder Floral `kisah` dan `warisan` hanya berisi README, belum ada template yang dapat dipreview. Pengguna telah diberi tahu bahwa Pavilion tidak memiliki kit gambar lokal, lalu memilih **memakai CDN asli dengan catatan jika gambar gagal dimuat**. Preview Pavilion menangkap kegagalan gambar `assets-themes.rimba.io` dan menampilkan catatan yang dapat dibuka tanpa mengganti atau menyembunyikan bagian lain dari undangan. Catatan ini milik pembungkus preview, bukan perubahan komponen/asset sumber.

Seluruh **167 file sumber** dipertahankan persis: Soft Bloom 103 file dan Pavilion Romance 64 file; checksum agregat sebelum/sesudah sama. Seluruh 31 aset publik hasil salin juga cocok dengan sumber. Source template, konfigurasi, dokumentasi dan manifest paketnya tidak diedit. Kedua preview memakai `InvitationExperience` dan data contoh `invitation.config.json` masing-masing; terdapat 13 section, opening gate, countdown, musik, galeri, peta dan salin rekening sebagaimana sumber. RSVP contoh tetap tidak mengirim jawaban karena sumber tidak mempunyai slug undangan terbit. Tidak ada pengganti foto/ornamen/musik yang dibuat.

Soft Bloom menggunakan alias aset khusus di build preview untuk menyajikan file lokal dari `public/assets/renderers/soft-bloom/images/`; berkas resolver asli tidak diubah. Pavilion mempertahankan URL `https://assets-themes.rimba.io/floral/kenangan/pavilion-romance`. Foto contoh Unsplash, Google Fonts dan musik katalog pada konfigurasi asli tetap bergantung jaringan. Font sumber kedua template adalah Cormorant Garamond/Jost/Imperial Script. Render halaman Next.js/konfigurasi Cloudflare tidak digunakan untuk demo ini; bundle browser memakai dependensi React yang sudah terpasang tanpa mengganti versi paket sumber.

```powershell
node resources/js/build/build-renderers.mjs soft-bloom pavilion-romance
```

Build tanpa argumen tetap hanya membangun lima template katalog aktif. Metadata Floral diberi `kind: source-demo`; `BundledInvitationRenderer::available()` tidak memilih bundle demo untuk undangan pelanggan. Rute `/preview-asli/{key}` hanya tersedia pada lingkungan `local`/`testing`; `/renderers/soft-bloom` dan `/renderers/pavilion-romance` tetap 404. Tidak dijalankan sinkronisasi/pemulihan template: Soft Bloom/Pavilion Romance tetap terhapus dari katalog dan belum dihubungkan ke editor/admin. Langkah pengaktifan katalog, pengeditan data pelanggan dan penyaringan fitur paket harus dibahas terpisah sebelum dilakukan.

Hal yang perlu dipertahankan/diperiksa sebelum integrasi lanjutan: referensi file Pavilion yang masih bernama `Kisah` adalah penamaan warisan yang sengaja dipertahankan menurut dokumentasi sumber; kedua template berada di folder Kenangan tetapi contoh mengaktifkan 13 section, sehingga hak fitur harus disaring sistem paket ketika nanti diintegrasikan. Nilai harga pada README kategori bukan sumber harga aplikasi; harga Rimba tetap berasal dari paket admin. Tidak ada perubahan otomatis pada nama tier, file aset, harga, hak paket atau endpoint produksi.

Verifikasi: 348 tes PHP / 2.899 assertion, 106 tes JS aplikasi/build/notice dan 33 tes kontrak Soft Bloom lulus; build kedua demo berhasil. Render React asli menghasilkan seluruh 13 section, pasangan dan nama tamu yang benar, tanpa atribut sumber gambar kosong. Kedua halaman dan JS/CSS/ikon merespons HTTP 200; checksum aset/source utuh. Tes route membuktikan tidak ada record tema/undangan baru, demo tidak menjadi pilihan katalog, path yang tidak dikenal ditolak dan rute demo tidak tersedia di produksi. Pemeriksaan browser visual/interaksi langsung baru belum tersedia pada sesi ini; render React/HTTP bukan verifikasi screenshot. Hasil HTTP tersimpan di `storage/framework/testing/floral-preview-http-results.json`.

### Pemulihan preview seluruh template melalui Laravel

**Konfigurasi terbaru:** tujuh template aktif sekarang disajikan langsung oleh Laravel menggunakan bundle produksi komponen React/CSS aslinya. Preview katalog, preview desain admin, editor pelanggan dan undangan terbit tidak lagi memerlukan server Node pada port 3101–3105. PHP/Laravel dan MySQL tetap perlu berjalan seperti biasa. Penjelasan renderer Next.js terpisah pada bagian sebelumnya/di bawah dipertahankan sebagai riwayat dan jalur pengembangan opsional.

| Template | Preview katalog |
| --- | --- |
| Warm Narrative | `http://127.0.0.1:8000/preview/warm-narrative` |
| Prada Melati | `http://127.0.0.1:8000/preview/prada-melati` |
| Insang Kencana | `http://127.0.0.1:8000/preview/insang-kencana` |
| Twilight Castle | `http://127.0.0.1:8000/preview/twilight-castle` |
| Noir Vow | `http://127.0.0.1:8000/preview/noir-vow` |
| Soft Bloom | `http://127.0.0.1:8000/preview/soft-bloom` |
| Pavilion Romance | `http://127.0.0.1:8000/preview/pavilion-romance` |

Masing-masing halaman memakai iframe origin Laravel yang sama pada `/renderers/{templateId}`. Data pelanggan tetap melewati bridge dengan pemeriksaan origin/parent/channel/template; RSVP tetap disimpan Laravel dengan CSRF dan pembatasan paket/pemilik. Endpoint renderer menyajikan kerangka publik, bukan isi undangan pelanggan. Tidak ada template terhapus yang dipulihkan, dan tidak ada data pelanggan MySQL yang diubah pada perbaikan ini.

```powershell
# Bangun semua template setelah mengubah kode sumber
node resources/js/build/build-renderers.mjs

# Atau hanya template tertentu
node resources/js/build/build-renderers.mjs prada-melati insang-kencana
```

Script lama `node resources/js/build/build-noir-renderer.mjs` tetap tersedia sebagai pembungkus untuk Noir Vow saja. Build memakai paket yang telah terpasang pada runtime privat Warm Narrative; tidak ada dependensi baru. Entry React, shim gambar/navigasi dan proses build dipakai bersama, sedangkan setiap bundle tetap mengimpor komponen, CSS, variabel warna, body class dan font template masing-masing. Gambar berukuran `fill` mempertahankan posisi dan ukuran relatifnya tanpa memerlukan optimizer Next.js. Google Fonts dimuat dinamis; import font dari CSS Prada dipisahkan tanpa memotong titik koma dalam URL. Tailwind membaca sumber template dan komponen bersama yang aktual.

File pada `public/assets/renderers/{templateId}/` wajib ikut diunggah saat hosting. Node dibutuhkan hanya ketika membangun ulang frontend, bukan untuk melayani preview. Konfigurasi default `RIMBA_BUNDLED_RENDERERS=true`; pengelola runtime kini mengekspor hanya layanan `web`. `RIMBA_BUNDLED_RENDERERS=false` mengaktifkan kembali jalur renderer Next.js terpisah. `RIMBA_BUNDLED_NOIR_VOW=false` tetap dapat menonaktifkan bundle Noir Vow secara khusus bila diperlukan. Setelah perubahan ini, muat ulang halaman katalog/editor lama agar iframe tidak lagi memakai alamat port lama.

Seluruh **100 file aset publik lokal** cocok byte per byte dengan sumber: Warm Narrative 2, Prada Melati 34, Insang Kencana 32, Twilight Castle 1 dan Noir Vow 31. Prada tetap memakai kit SVG lokal yang memang tersedia pada sumber, Insang/Noir memakai kit lokalnya, sedangkan gambar Warm Narrative/Twilight Castle tetap menunjuk CDN asli karena tidak ada kit lokalnya. Gambar/font/musik eksternal tetap memerlukan akses ke sumber tersebut; tidak dibuat aset pengganti. Aturan CSP khusus renderer menambahkan hanya domain CDN tema asli; aturan akun/admin tidak dilonggarkan.

Verifikasi: **344 tes PHP / 2.874 assertion**, **104 tes JavaScript aplikasi/build**, build kelima bundle, typecheck, serta pengujian render master Prada (9), Insang (40 termasuk kontrak) dan Twilight (7) lulus. Typecheck Warm Narrative juga lulus. Enam tes integrasi baru menguji kelima template dengan konfigurasi renderer Node kosong: katalog/admin menggunakan template yang sama, pelanggan dapat menyimpan/publikasi, RSVP tersimpan dan akses pelanggan lain ditolak. Seluruh lima endpoint preview dan renderer merespons 200 ketika port 3101–3105 tidak tersedia; JS/CSS/chunk lokal juga diperiksa. Hasil HTTP disimpan di `storage/framework/testing/all-bundled-preview-results.json`.

Catatan pemeriksaan tambahan: empat pemeriksaan spesifikasi lama di `prada-melati/scripts/__tests__/scene-kelir.test.mjs` masih gagal karena mengharuskan komposisi lama berada di `page.tsx` dan penggunaan `backgroundImage`, sedangkan master yang sudah ada mendelegasikan render ke `MasterInvitation` dan komponen gambar. File yang diperiksa oleh keempat assertion tersebut tidak diubah pada pemulihan ini; tes tidak dihapus/dilemahkan. Sembilan tes render master yang aktual lulus. Inspeksi visual browser baru belum dapat dijalankan dalam lingkungan sesi ini; keberhasilan HTTP/build/render/test tidak dinyatakan sebagai verifikasi screenshot baru.

### Noir Vow pada katalog, admin dan editor pelanggan

**Pembaruan pemulihan preview:** Noir Vow kini disajikan langsung oleh Laravel melalui `/renderers/noir-vow`. Katalog, admin, editor dan undangan terbit memakai bundle React/CSS dari komponen master yang sama di `public/assets/renderers/noir-vow/`. Node/port 3105 tidak diperlukan untuk menampilkan template ini. Pengujian HTTP dilakukan saat port 3105 benar-benar tidak tersedia: halaman preview, renderer, JS/CSS, video dan logo tetap merespons 200. `rimba:runtime-config` tidak lagi menjadwalkan proses Noir Vow selama bundle tersedia.

Jika mengubah komponen template, bangun ulang sekali dari root proyek:

```powershell
node resources/js/build/build-noir-renderer.mjs
```

Build memakai Webpack/TypeScript/PostCSS/Tailwind/Terser yang **sudah terpasang** pada runtime privat; tidak ada dependensi baru. File hasil build dan 31 aset salinan disimpan di `public/assets/renderers/noir-vow/` dan harus ikut diunggah ketika hosting Laravel. Browser menjalankan bundle produksi tanpa server Next.js atau kompilasi saat request; font Google dimuat secara dinamis agar kegagalannya tidak menghalangi handshake. Pilihan font/warna asli dipertahankan. Ke-31 aset hasil salin cocok byte per byte dengan sumber.

Penghubung tetap memeriksa asal, parent, channel dan ID template; endpoint renderer hanya menyajikan kerangka/kode publik, tanpa isi undangan pelanggan. Akses data dan RSVP tetap melalui halaman Laravel yang berwenang. CSP khusus halaman renderer mengizinkan domain font/foto/musik/peta asli secara terbatas; `script-src` tidak memakai `unsafe-eval`, dan `frame-ancestors 'self'` tetap berlaku. Header halaman akun/admin tidak dilonggarkan.

Gunakan `RIMBA_BUNDLED_NOIR_VOW=false` hanya jika sengaja kembali ke renderer Next.js terpisah dengan `RIMBA_NOIR_VOW_RENDERER_URL`. Penjelasan port 3105 di bawah adalah riwayat implementasi sebelumnya. Template lain masih memakai renderer masing-masing. Pada pemeriksaan insiden, pengelola lokal berhenti meskipun Laravel masih berjalan; status `ready` pada sesi sebelumnya tidak membuktikan proses akan tetap hidup setelah sesi berakhir.

Verifikasi perbaikan: **338 tes PHP / 2.732 assertion**, 101 tes JavaScript aplikasi, 37 tes render/kontrak Noir Vow, typecheck dan build produksi bundle lulus. Tes mencakup preview tanpa Node, fallback legacy yang dipilih eksplisit, handshake/RSVP pada origin Laravel, penolakan origin/window palsu dan pembatasan akses/paket. Pemeriksaan visual browser baru belum berhasil dijalankan dalam lingkungan sesi ini; verifikasi runtime yang tersedia adalah HTTP/aset, build, render React dan pengujian bridge. Tidak ada akun, pesanan, template aktif atau data undangan yang diubah untuk pemulihan ini.

Integrasi **4 November 2026**: nama tetap **Noir Vow**, sesuai pilihan pengguna. Master `noir-vow` v1.0.0 tersedia melalui `http://127.0.0.1:8000/preview/noir-vow`, pengelolaan desain admin dan pilihan template editor pelanggan. Hanya Noir Vow dipulihkan secara eksplisit dari daftar penghapusan; Soft Bloom/Pavilion Romance tetap dihapus, Puspa/Minimalis Interaktif tetap tersembunyi. Katalog lokal kini menawarkan lima master aktif: Warm Narrative, Prada Melati, Insang Kencana, Twilight Castle dan Noir Vow. Undangan pelanggan yang ada tidak diganti otomatis.

Bridge memakai penghubung terverifikasi yang sama dengan master lain, memeriksa origin/parent/channel/ID template. Pelanggan dapat mengedit judul, mempelai/foto/Instagram, salam/penutup, acara, galeri, musik dan konten sesuai paket. Preview privat langsung membuka isi; mode katalog/privat tidak menyimpan RSVP. Undangan terbit mengirim RSVP ke Laravel dengan CSRF. Kalender menerima tanggal ISO Laravel; tanggal belum diisi tidak menghasilkan `Invalid Date`; iframe kosong dan sumber gambar kosong tidak dirender. Warna/font/animasi memakai hak paket yang disaring Laravel, termasuk tidak memutar lagu fallback ketika musik belum diizinkan/dipilih.

Alur scroll, monokrom, amplop dan semua **31 file aset publik asli** dipertahankan checksum. Sampul katalog `public/assets/original-previews/noir-vow.jpg` adalah tangkapan preview aktual, bukan pengganti aset sumber. README template yang semula menyebut Soft Bloom telah dikoreksi menjadi Noir Vow; identitas folder/CDN tetap stabil. Catatan 79 file identik pada tahap preview mandiri di atas merupakan verifikasi **sebelum** penambahan bridge/editor ini.

```powershell
.\Start-OriginalTheme.ps1 -Theme noir-vow -Integrated -PrepareOnly -Port 3105
.\Start-Rimba.ps1
```

`Start-Rimba.ps1` sekarang memantau renderer Noir Vow di port 3105 dan dapat memulihkannya ketika berhenti. Preview mandiri lama yang tidak merespons telah dihentikan; keenam layanan lokal akhirnya berstatus `ready`. Override origin menggunakan `RIMBA_NOIR_VOW_RENDERER_URL`. Renderer Noir Vow lokal masih memakai Next.js/Webpack **mode pengembangan**; build produksi belum diverifikasi dan font Google asli belum berhasil diunduh di lingkungan pengujian. Hosting membutuhkan origin HTTPS, daftar `NEXT_PUBLIC_STUDIO_ORIGINS`, font kustom aplikasi pada `/fonts`, serta ketersediaan aset eksternal asli. Batas foto/musik/Google Fonts yang tercatat pada preview mandiri tetap berlaku; file eksternal tidak diganti diam-diam.

Verifikasi integrasi: **336 tes PHP / 2.713 assertion**, 100 tes JavaScript aplikasi, 37 tes kontrak/render Noir Vow, typecheck dan Pint lulus. Setelah penyaringan musik kosong diperketat, empat tes render integrasi diulang dan lulus. Browser Chrome terisolasi memeriksa handshake katalog, amplop pembuka, isi desktop/mobile, tanpa overflow atau atribut sumber kosong; endpoint katalog/preview dan sampul merespons 200. Pemilihan template, preview sebelum/sesudah simpan, publikasi, RSVP, penolakan akses pelanggan lain serta pembatasan paket diuji dengan SQLite terpisah. Tidak ada akun, pesanan atau konten pelanggan MySQL yang diubah untuk pengujian.

## Noir Vow sinematik — 7 November 2026

Master minimalis Noir Vow memakai video detail pernikahan cincin/tangan yang diberikan pengguna (15.065 detik) sebagai latar pembuka dan panel desktop. File lokal `resources/invitations/themes/minimalist/noir-vow/public/images/couple-film.mp4` disalin tanpa perubahan (871.828 byte). Konfigurasi `coverVideo`/`demoVideo` sekarang menunjuk ke video Noir Vow sendiri; preview Warisan sebelumnya mewarisi video contoh Minimalis Burgundy. Video pelanggan dari bridge diprioritaskan, dengan foto cover/galeri sebagai cadangan jika video/autoplay gagal. Pemutaran mengikuti gerbang pembuka, visibilitas panel/tab, tombol jeda dan Reduced Motion.

Profil mempelai memakai potret tegak, kisah disusun dalam bab editorial, galeri tetap dapat digeser/diperbesar, acara menampilkan tanggal/waktu/lokasi serta tautan arah/kalender langsung, dan dresscode memakai swatch berlabel. Heading, form, rekening dan susunan acara dibuat lebih tenang dengan sudut tegas. Penutup tetap terakhir setelah section tambahan. Entrance sekali per elemen memakai ritme berbeda: cover 560ms, salam 460ms, potret 600ms, kisah/album 520ms, kelompok informasi 460ms dan penutup 560ms, dengan stagger maksimal 180ms. Wrapper section tidak ikut bergerak; fokus keyboard menampilkan target/leluhur langsung dan membatalkan transisi yang berjalan. Reduced Motion tetap terbaca, RSVP hanya memakai fade singkat tanpa animasi field, dan perubahan teks countdown tidak mengulang entrance. Foto demo utama kini berada pada folder Noir sendiri; mat cerita yang gagal memuat foto dilipat dan pulih ketika sumber berubah. Palet monokrom, font, data editor, penghubung admin/pelanggan, aset asli dan hak paket dipertahankan. Preview: `http://127.0.0.1:8000/preview/noir-vow?to=Nama+Tamu`. Lihat [catatan master Noir Vow](./resources/invitations/themes/minimalist/noir-vow/README.md) untuk sumber video dan batas pemeriksaan visual.

Verifikasi Noir Vow: **366 tes JavaScript aplikasi, 37 tes kontrak/render tema, 6 tes integrasi PHP SQLite / 66 assertion, dan typecheck 46 file / 0 error lulus**. Dua belas tes sinematik memeriksa motion/media, fokus langsung, Reduced Motion, DOM editor, cleanup, pemulihan foto dan aset lokal. Bundle produksi JS 366.634 byte dan CSS 55.070 byte dibangun/terparse; thumbnail tetap 1080 x 1350. Review Chrome melalui CDP pada 390x844, 320x780 dan desktop 1440x900 membuktikan 14 section preview tanpa target bersarang, overflow horizontal, foto rusak atau exception JavaScript; shell tiga kolom dan iframe 498x832 tetap utuh. Gerak per section terlihat berjalan lalu menetap, klik foto membatalkan transisi album yang sedang berlangsung, dialog/Escape/fokus/scroll horizontal bekerja, dan field RSVP tetap diam serta dapat diketik. Reduced Motion menghasilkan nol transform/pending dan video latar berhenti. Aset foto preset kini lokal dan checksum video tetap sama. Google Fonts dan Maps diblokir ERR_NETWORK_ACCESS_DENIED oleh lingkungan review tanpa bypass; ponsel fisik belum diuji. Bukti after-*.png serta laporan runtime berada di storage/screenshots/noir-motion-review.

## Footer Noir Vow — 9 November 2026

Footer putih menampilkan logo Rimba hitam 48 × 48 px; filter inversi yang membuat logo putih pada putih diperbaiki. Teks pendamping diperkecil menjadi 14 px dan ruang bawah disediakan bagi kontrol musik. Turut Mengundang dan Terima Kasih terhubung dengan gradasi lapisan latar yang memiliki warna/opacity sama pada batas section. Penutup tetap memiliki gradasi mandiri jika Turut Mengundang tidak bersebelahan. Font, video, paket dan data pelanggan dipertahankan. Sebanyak 49 tes tema/Noir, build dan parsing JS/CSS lulus; stylesheet/logo merespons HTTP 200. Browser otomatis gagal pada proses GPU/`Page.enable`, sehingga pemeriksaan visual terbaru belum selesai. Bundle terbaru: JS 366.634 byte dan CSS 56.232 byte.

## Cover kategori minimalis - 9 November 2026

Halaman pembuka sebelum cover asli kini memakai satu komposisi Noir Vow untuk keempat master minimalis: Noir Vow, Minimalis Burgundy, Modern Editorial dan Ivory Bloom. Foto memenuhi layar dengan lapisan latar agar teks terbaca; nama/tanggal berada di kanan pada desktop dan di bawah area foto pada mobile. Foto berasal dari cover pelanggan atau foto pertama galeri, termasuk Ivory Bloom yang sebelumnya memakai still-life vas. Font Playfair Display SC/Mazzard, palet masing-masing master dan pilihan font pelanggan tetap digunakan. Cover asli di dalam renderer tetap memiliki desain masing-masing.

Foto cover pelanggan didahulukan; URL tidak valid atau gambar gagal dimuat menghasilkan cover tipografi yang tetap dapat dibuka. Nama pasangan, tamu dan tanggal memakai data undangan, sementara preview katalog tetap memberi keterangan data ilustratif Warisan. Tombol 52 px menunggu renderer siap; entrance singkat, Reduced Motion, alur pembuka ke cover asli, kontrol audio, isolasi pesan, serta bypass editor privat tetap dipertahankan. CSS komposisi letterpress/editorial/ivory yang tidak lagi digunakan telah dihapus. Perubahan berada pada komponen Blade dan aset induk `public/assets/react-invitation.*`, sehingga tidak memerlukan rebuild renderer. URL stylesheet induk memakai versi waktu perubahan agar browser memuat revisi terbaru.

Validasi penyatuan pembuka: **13 tes PHP / 410 assertions dan 30 tes JavaScript terkait lulus**, serta Pint. Database lokal memiliki tiga master minimalis aktif: Noir Vow, Minimalis Burgundy dan Ivory Bloom. Modern Editorial belum tercatat pada database lokal saat pemeriksaan; implementasinya diuji melalui fixture tanpa menambahkan kembali desain yang pernah dihapus. Screenshot desktop/mobile terbaru belum terverifikasi karena kendala Chrome pada `Page.enable` yang dicatat pada tahap sebelumnya.

## Galeri kategori minimalis - 9 November 2026

Wireframe `Section foto kategori minimalis.png` diterapkan pada Noir Vow, Minimalis Burgundy, Modern Editorial dan Ivory Bloom melalui komponen bersama `resources/invitations/_shared/components/MinimalistGallery.tsx`. Satu foto utama berasio 3:2 berada di atas deretan thumbnail persegi dengan empat slot terlihat sekaligus. Thumbnail tambahan dapat digeser horizontal; jumlah foto yang sedikit tidak diisi gambar contoh tambahan. Memilih thumbnail atau swipe pada foto utama mengganti foto aktif; mengetuk foto utama membuka lightbox bersama dengan navigasi, Escape dan pengembalian fokus. Arrow/Home/End juga tersedia pada pemilih foto.

Sudut tegas, jarak 8-12 px, penanda foto aktif dan fade 240 ms mengikuti warna/font tema serta Reduced Motion. Foto gagal dimuat mendapat fallback tanpa mengganti aset pelanggan. Galeri kosong, penggantian data, foto duplikat dan seluruh foto yang diizinkan tetap ditangani. Isian dashboard, penyimpanan media, hak paket dan konfigurasi admin tetap memakai alur yang sama. Tema Modern Editorial tidak ditambahkan kembali ke database lokal.

Styling bersama berada di `_shared/styles/minimalist-gallery.css` dan diimpor ke CSS setiap master agar sumber template dan bundle Laravel memakai komposisi yang sama. Builder mengubah jalur impor CSS relatif menjadi jalur sumber saat kompilasi melalui runtime privat; hasil publik tetap menggunakan URL aset website. Tidak ada dependensi atau migrasi baru.

Validasi: **371 tes JavaScript dan 19 tes PHP / 552 assertions lulus**. TypeScript komponen bersama beserta impor, build keempat renderer, serta parsing CSS/keberadaan komponen pada bundle final lulus. Preview, iframe renderer dan stylesheet ketiga tema minimalis aktif lokal merespons HTTP 200. Pemeriksaan visual desktop/mobile langsung belum terverifikasi karena kendala browser pengujian yang dicatat sebelumnya; hasil HTTP dan tes interaksi bukan pengganti screenshot runtime.

## Cover dan footer kategori Elegan - 9 November 2026

Sage Amour, Olive Vow dan Twilight Castle memakai pembuka `data-opening-style="elegant"`: potret 4:5 dengan tipografi terpusat, komposisi dua kolom desktop dan satu kolom mobile. Sage memakai eucalyptus asli lokal, Olive memakai bingkai lengkung dan daun zaitun asli, sedangkan Twilight memakai bingkai gelap/emas dan pembatas geometris. Foto cover pelanggan, palet/font terpilih, nama/tanggal/penerima serta data ilustratif preview tetap digunakan. Gambar gagal dimuat atau tidak tersedia menghasilkan komposisi tipografi; ilustrasi tidak mengunci tombol pembuka.

Audit find-animation-opportunities/improve-animations dan review-animations diterapkan secara terarah. Identitas masuk 240 ms dari 8 px, sambutan tertunda 50 ms; perpindahan keluar memakai 12 px / 240 ms dengan opacity 180 ms. Reduced Motion perangkat dan pengaturan animasi mati memakai fade 150 ms tanpa pergeseran. Fokus keyboard menampilkan kontrol langsung. Pembuka tetap menunggu renderer terpercaya, lalu menyiapkan cover asli walaupun URL sebelumnya menunjuk ke section lain; kategori lain mempertahankan alurnya. Footer/logo tidak dianimasikan dan tidak ada efek dekorasi berulang.

Footer Sage/Olive memakai komponen bersama `ElegantBrandFooter.tsx` dan CSS terpisah: bar penuh berwarna aksen, teks Dibuat oleh/Created by, logo asli 38 px, safe area, serta alur dokumen setelah isi penutup agar tidak menimpa pesan panjang. Mask alpha logo mengikuti `--on-accent` yang sudah dihitung tema, sehingga palet terang/gelap tetap terbaca. PNG asli Twilight disalin tanpa perubahan ke kedua folder master dan dicatat pada manifest aset. Footer Twilight sendiri dipertahankan sebagai acuan.

Validasi: **379 tes JavaScript dan 21 tes PHP / 604 assertions lulus**, beserta Pint, TypeScript footer, parsing CSS/JS, dua build renderer dan checksum logo. Ketiga preview/iframe serta logo/ornamen lokal merespons HTTP 200. Pemeriksaan komposisi/motion langsung di browser belum terverifikasi karena keterbatasan inspector yang dicatat sebelumnya; penilaian animasi di tahap ini berasal dari kode dan pengujian perilaku.

## Mempelai dan Kisah Kami Twilight Castle - 9 November 2026

Twilight Castle memakai potret kerajaan 4:5 dengan bingkai emas bertingkat dan folio kisah berfoto 4:3, crest SVG serta garis kronologi. Nama, keluarga, Instagram, foto dan setiap bab tetap terhubung ke isian pelanggan. Media gagal memiliki fallback/pemulihan; cerita kosong tidak menyisakan section kosong. Resolver/aset publik asli dipertahankan. Rincian desain dan kontrol gerak ada pada [README Twilight Castle](./resources/invitations/themes/elegant/twilight-castle/README.md).

Entrance baru hanya menggerakkan leaf yang benar-benar terlihat sesudah pembuka: 600 ms potret, 560 ms foto bab dan 450 ms copy. Gerak parent slide dinonaktifkan hanya pada dua section tersebut. Pengujian mencakup Reduced Motion, mode privat, fokus keyboard, tab, perubahan media, deep link dan cerita panjang. **393 tes JS dan 16 tes PHP / 447 assertions, TypeScript, build serta HTTP lulus**; pemeriksaan komposisi/motion langsung di browser belum terverifikasi.

## Penyimpanan dan hubungan data

Database disimpan oleh **server MySQL**, sedangkan phpMyAdmin adalah antarmuka pengelolaannya. Lingkungan lokal aktif menggunakan database `rimba` di `127.0.0.1:3306`; hasil pemeriksaan direktori data MySQL adalah `C:/laragon/data/mysql-8/`. Kelola melalui phpMyAdmin lokal; jangan memindahkan berkas data MySQL secara manual saat server berjalan.

Semua pelanggan memakai tabel bersama, bukan satu database untuk setiap pelanggan. `users.id` menghubungkan pesanan, undangan, dan respons tamu; query serta policy membatasi data ke pemiliknya. Tabel utama meliputi `users`, `plans`, `themes`, `orders`, `invitations`, `guest_responses`, `music_tracks`, dan `site_settings`, ditambah tabel sesi/cache/job Laravel.

| Data | Lokasi |
| --- | --- |
| Akun, pesanan, snapshot paket, konten dan referensi media | Database MySQL yang dikonfigurasi di `.env` |
| Foto/audio/video pelanggan | Disk `local`: `storage/app/private/invitations/{id}/` |
| Katalog musik admin | `storage/app/private/music/` |
| Paket template impor admin | `storage/app/private/templates/{uuid}/`; metadata pada `themes.template_package` |
| Foto hero yang diunggah admin | `storage/app/private/homepage/hero/`; referensi aktif pada `site_settings.homepage_hero` |
| Font, logo, preview tema, CSS/JS dan QR dummy | `public/assets/` |
| Log aplikasi | `storage/logs/` |
| Cadangan lokal dan hasil pemeriksaan | `storage/app/private/backups/` dan `storage/screenshots/`, diabaikan Git |

Unggahan tidak disimpan sebagai gambar biner di tabel. Media draf hanya dapat dibuka pemilik melalui controller; media undangan publik mengikuti status pembayaran/publikasi/masa aktif. Saat foto hero diganti, referensi database diperbarui dan file lama dihapus setelah penyimpanan berhasil. Jika pencatatan unggahan gagal, file baru dibersihkan.

Batas unggahan aplikasi: hero 2 MB, foto galeri 5 MB/file (maksimal 20 foto per permintaan, tetap mengikuti kuota paket), satu potret per mempelai masing-masing maksimal 5 MB, audio 10 MB, video 20 MB. `Start-Rimba.ps1` mengatur PHP menjadi 25 MB per file, POST 150 MB, dan 24 file per permintaan, agar 20 foto galeri + 2 potret + musik + video (maksimal 140 MB isi berkas ditambah overhead formulir) dapat diterima bersama. Batas aplikasi dan hak paket tetap diperiksa di server. Lakukan backup **database dan direktori unggahan**, karena keduanya diperlukan untuk pemulihan.

Editor membaca batas PHP yang sedang aktif dan memeriksa ukuran per file, perkiraan total multipart (termasuk cadangan overhead), serta jumlah file sebelum pengiriman. Jika terlalu besar, pesan tampil dekat tombol Simpan; isian/file tetap berada di formulir dan tombol tidak terkunci. Tanpa JavaScript atau jika permintaan masih melampaui batas, Laravel mengembalikan HTTP 413 dengan penjelasan dan tautan kembali; API menerima JSON. Pada tahap tersebut PHP belum menerima isi formulir secara utuh, sehingga perubahan terakhir tidak dapat dipulihkan oleh server.

Jika server sudah berjalan dengan batas lama, hentikan **terminal server Laravel** memakai Ctrl+C, lalu jalankan `./Start-Rimba.ps1`. Menjalankan `php artisan serve` biasa dapat memakai batas bawaan `C:\php\php.ini` (pada pemeriksaan lokal: POST 8 MB, file 2 MB, 20 file). Skrip tidak mengubah php.ini global. Server hosting/proxy perlu mempunyai batas unggahan yang memadai juga.

Renderer Warm Narrative tidak merender foto mempelai/cerita dengan sumber kosong; mempelai memakai inisial dan cerita tetap terbaca tanpa bingkai foto kosong. Galeri menyaring sumber kosong sebelum menentukan lima foto pertama. Pesan pengembangan Motion tentang Reduced Motion bukan kegagalan penyimpanan.

Ukuran tipografi dan bingkai pada sepuluh section Warm Narrative memakai lebar kolom undangan (`cqw`), sehingga kolom desktop tidak lagi memakai lebar seluruh layar untuk menentukan ukuran isi. Panel editor menampilkan preview ponsel maksimal 400 px dengan rasio 400:760; tautan versi tersimpan tetap menyediakan tampilan desktop. Perbedaan ukuran layar/tinggi viewport tetap mengikuti desain responsif.

Editor mengikuti arah taste-skill **Framed Sheet**, seed **169553130**, dengan palet dan font brand dipertahankan. Pertanyaan utamanya adalah apakah profil kedua mempelai sudah lengkap dan tampil benar. Ciri tampilannya adalah dua profil bernama dengan foto potret, kolom terkelompok, latar bingkai hijau abu-abu, lembar kerja putih tanpa bayangan, dan preview di sampingnya; profil menumpuk pada layar sempit. Kontrol 44 px dipakai agar nyaman disentuh. Tidak ada redraw arah atau data pelanggan nyata yang dibuat untuk desain ini.

**Data dan foto mempelai:** nama panggilan, nama lengkap, orang tua, potret, dan username Instagram tersedia untuk kedua mempelai pada semua template. Data teks tetap berada dalam JSON `invitations.details`; foto tersimpan privat pada direktori undangan dengan jenis media `bride_photo` dan `groom_photo`. Kedua slot potret terpisah dari jenis `photo` pada galeri dan tidak mengurangi kuota galeri. Mengganti potret membersihkan file potret lama setelah transaksi penyimpanan berhasil, dengan pemeriksaan direktori pemilik. Foto galeri lama tetap menjadi galeri dan tidak dipindahkan/dihapus otomatis; unggah potret pada Data Pasangan untuk mengisi profil. Warm Narrative menampilkan seluruh foto galeri yang diperbolehkan snapshot paket, tanpa pemotongan tetap lima foto.

**Instagram:** masukkan username seperti `@sari.dewi`; server menyimpan `sari.dewi` dan membentuk tautan profil HTTPS Instagram yang benar. Tautan Instagram lama yang valid dapat dinormalisasi, sedangkan URL domain lain, skema berbahaya, dan karakter yang tidak sesuai ditolak. Undangan menampilkan label singkat `@username` yang dapat ditekan. Kolom lama `instagram` dipertahankan sebagai fallback data lama; mengosongkan username per mempelai tidak memunculkan kembali fallback tersebut. Potret serta media draf tetap hanya dapat diakses pemilik.

**Palet dan font:** hak `custom_style` tetap mengikuti snapshot pesanan. `config/rimba.php` menyediakan `invitation_palettes` (Asli template, Sage, Rose, Ivory, Forest, Dusk) dan `invitation_fonts` (Asli template, Playfair Display SC, Mazzard, Georgia, Times New Roman, Arial, serta ID Modern untuk kompatibilitas data lama). Palet mengubah latar/permukaan dan kombinasi warna tema yang sesuai, sedangkan font berlaku pada judul/nama pasangan. Pilihan lama `accent` tetap dapat dibaca pada undangan lama; editor memakai `theme_palette`, bukan input warna teks. Contoh font ditampilkan di editor dan perubahan dikirim ke preview. Template impor dengan CSS mandiri perlu memakai variabel tema undangan agar kontrol palet/font diterapkan pada seluruh desainnya.

Untuk menambahkan font, daftarkan ID/label/family di `invitation_fonts`, sediakan berkas yang diperlukan di `public/assets/fonts`, dan deklarasikan `@font-face` untuk halaman Laravel serta `digitalrimba/invitation/themes/adat/kenangan/warm-narrative/src/app/globals.css` bila font bukan font sistem. Jalankan `Start-OriginalTheme.ps1 -Theme warm-narrative -PackageManager npm -Integrated -PrepareOnly` untuk menyalin komponen dan font lokal ke runtime renderer; berkas font dengan nama aman dan ekstensi TTF/OTF/WOFF/WOFF2 disalin otomatis. Ini registry konfigurasi, belum merupakan fitur unggah font dari dashboard admin.

**Notifikasi editor:** pesan sukses/gagal simpan pada halaman editor hilang setelah 5 detik. Pesan di dekat kolom, penanda bagian bermasalah, nilai yang sudah diketik, dan peringatan perubahan belum disimpan tetap tersedia. Pemeriksaan ukuran sebelum kirim juga menutup pesan ringkas setelah 5 detik sambil mempertahankan pesan di dekat unggahan. Pilihan file lokal mempunyai thumbnail potret sementara; file baru masuk ke preview undangan setelah disimpan.

Pada editor Warisan yang memakai renderer ini, **Personalisasi → Animasi undangan** mempunyai tiga pilihan: **Ikuti pengaturan perangkat** (nilai `null`, pilihan awal), **Aktifkan animasi dan bunga jatuh** (`true`, pilihan eksplisit mengaktifkan Framer, parallax, dan animasi CSS meskipun perangkat meminta Reduced Motion), dan **Tanpa animasi** (`false`). Pengaturan mengikuti perangkat tidak lagi berubah menjadi mati saat disimpan. Nilai mati yang sudah tersimpan tetap dipertahankan; pilih Aktifkan dan simpan untuk mengubahnya. Bunga dijeda di luar layar dan disembunyikan ketika animasi mati; kelopak SVG cadangan digunakan jika gambar kelopak CDN gagal dimuat. Perilaku default demo tetap mengikuti perangkat. Pilihan ini tidak mengubah hak paket atau preferensi sistem operasi.

Section video, susunan acara, dan turut mengundang pada renderer Warm Narrative memakai komponen `PersonalSections.tsx`: bingkai Sakura dari `sceneFrame`/`ParallaxScene`, tekstur kertas, tipografi template, animasi masuk, dan delapan kelopak jatuh per section yang dijeda saat di luar layar. Bingkai bunga tetap dirender ketika gerakan dinonaktifkan. Video mempunyai bingkai landscape, kontrol pemutaran, dan tidak autoplay; susunan acara ditampilkan sebagai daftar, sedangkan nama/teks pelanggan mempertahankan baris baru dan di-escape oleh React. Section tanpa isi tidak membuat halaman kosong. Rundown dan turut mengundang memakai renderer section bersama agar jalur tema tidak kembali memakai blok teks generik. Data tetap disaring menurut snapshot pesanan: video mengikuti `video`, rundown/turut mengundang mengikuti `custom_style`.

Tailwind 4.3.1 pada runtime tema memindai `src` secara eksplisit dan mengecualikan berkas tes. Pemindaian otomatis sebelumnya dapat menghasilkan class CSS dari berkas di luar komponen dan menyebabkan error parsing/HTTP 500. Setelah pembatasan sumber, renderer kembali merespons HTTP 200.

## Struktur kode dan sumber aset

| Lokasi | Fungsi |
| --- | --- |
| `routes/web.php` | Rute publik, akun, pembayaran, editor, RSVP, dan admin |
| `app/Http/Controllers/`, `Requests/`, `Middleware/`, `Policies/` | Alur HTTP, validasi, autentikasi, dan pembatasan akses |
| `app/Services/` | Midtrans, simulasi, presentasi paket, dan siklus foto hero |
| `app/Models/`, `database/migrations/`, `database/seeders/` | Data, perubahan schema, dan katalog awal |
| `resources/views/` | Blade pelanggan/publik; `admin/` untuk pengelolaan |
| `public/assets/rimba.css`, `public/assets/rimba.js` | Sumber styling/interaksi bersama yang juga dapat dilayani langsung |
| `public/assets/invitation.css`, `public/assets/invitation-editor.js` | Tampilan template/kontrol editor dan preview sementara; dimuat langsung pada halaman yang memerlukannya |
| `resources/css/app.css`, `resources/js/app.js` | Entrypoint Vite yang mengimpor sumber bersama; CSS juga memuat Tailwind dan token |
| `tests/Feature/`, `tests/Unit/`, `tests/*.test.mjs` | Pengujian PHP dan interaksi JavaScript |

Entrypoint Vite dan aset publik sengaja saling terhubung, bukan dua implementasi terpisah. Layout memakai `@vite` jika `public/hot` atau `public/build/manifest.json` tersedia; jika keduanya tidak ada, CSS/JS publik dipakai sebagai fallback. Jangan menyalin perubahan yang sama ke dua versi CSS/JS. Jangan menghapus migrasi yang sudah berjalan, aset sumber, skill proyek, atau file backup hanya karena tidak dipanggil oleh halaman.

## Keamanan yang diterapkan — 31 Oktober 2026

Acuan review adalah `../security.md` di folder induk proyek. Daftar di bawah mencatat hasil penerapan pada aplikasi ini; dokumen acuan tidak ditandai selesai seluruhnya. Bagian QRIS statis/konfirmasi manual tidak diterapkan karena Rimba memakai Midtrans dan simulasi lokal, tanpa unggahan bukti transfer atau tombol admin untuk menandai pembayaran nyata lunas.

- [x] Password di-hash, email diverifikasi sebelum checkout/editor, role tidak dapat diisi dari pendaftaran, dan akses pesanan/undangan dibatasi policy pemilik. ID pada checkout/editor wajib berupa bilangan tunggal, bukan array.
- [x] Login dibatasi per akun dan IP: 5 percobaan per akun/IP dan 20 percobaan total per IP per menit, untuk pelanggan maupun admin. Register, pemulihan akun, pesan verifikasi, pembayaran dan RSVP tetap memiliki pembatasannya sendiri.
- [x] Permintaan yang membawa unggahan dibatasi 10 per menit per akun/guard; permintaan tanpa login memakai IP sebagai kunci. Penyuntingan teks tanpa file tidak ikut memakai kuota unggahan ini.
- [x] Perubahan kata sandi menyebabkan sesi lama pada guard terkait ditolak pada permintaan berikutnya. Fingerprint password memakai mekanisme `AuthenticateSession` Laravel; invalidasi tidak menghapus sesi guard lainnya. Login/logout tetap merotasi ID sesi dan token CSRF.
- [x] Sesi admin berakhir setelah 30 menit tidak aktif. Aktivitas pelanggan tidak memperpanjang sesi admin; sesi pelanggan mengikuti `SESSION_LIFETIME` (contoh 120 menit).
- [x] Halaman akun/admin dan respons pengguna yang sudah masuk memakai `Cache-Control: no-store, private`. CSP memakai nonce per respons, membatasi script ke sumber sendiri, memblokir object/embed, membatasi form ke sumber sendiri dan frame ke origin sendiri. Preview di editor tetap dapat digunakan.
- [x] `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, dan `Permissions-Policy` diterapkan pada respons aplikasi, termasuk error. QR gambar Midtrans diizinkan secara khusus; koneksi Vite/HMR hanya diizinkan dalam environment lokal saat dev server terdeteksi. `style-src` masih mengizinkan inline style untuk warna undangan dan style aplikasi; script inline tanpa nonce tidak diizinkan.
- [x] Pada produksi, debug dipaksa nonaktif dan cookie sesi dipaksa Secure/HttpOnly dengan SameSite Lax atau Strict. Host dibatasi ke hostname `APP_URL`; dengan `APP_URL=https://...`, HTTP diarahkan ke alamat kanonis melalui 308. HSTS satu tahun diberikan hanya pada respons HTTPS produksi, tanpa otomatis mencakup subdomain. Localhost HTTP tetap bekerja.
- [x] Tautan editor hanya menerima HTTPS Google Maps/Instagram dari host dan path yang didukung di `config/rimba.php`; userinfo, port khusus, domain tiruan dan traversal path ditolak. Tautan lama yang tidak memenuhi aturan disembunyikan saat undangan dirender, tanpa mengubah data pelanggan di database.
- [x] Unggahan memeriksa MIME dan ekstensi, memakai nama acak, disimpan privat, dan mengikuti ukuran/kuota paket. Foto dibatasi maksimal 6000 × 6000 piksel. PHP, HTML, SVG, dan berkas dengan isi palsu tidak diterima sebagai foto. Format musik/video yang sudah didukung tetap dipertahankan.
- [x] Pembacaan/penghapusan media memeriksa path sebenarnya dengan `realpath` di bawah direktori yang diizinkan. Referensi `../`, backslash, null byte, atau symbolic link yang mengarah keluar tidak dapat dipakai untuk membuka file pelanggan lain. Kepemilikan diperiksa sebelum akses/penghapusan.
- [x] Mode akses tanpa pembayaran dan simulasi dibatasi `local`/`testing`. Di produksi, mematikan flag pembayaran tidak membuka fitur berbayar atau membuat undangan belum lunas menjadi publik; checkout baru ditolak selama pembayaran dinonaktifkan.
- [x] Harga/snapshot dihitung server, webhook memakai verifikasi signature dan sinkronisasi provider, serta status lunas tidak diturunkan oleh notifikasi lama. HTTP client Midtrans/Google tidak mengikuti redirect, sehingga permintaan berkredensial tetap pada endpoint yang ditentukan.
- [x] CSRF diuji pada form pelanggan/admin dalam environment yang mengaktifkan pemeriksaan nyata. Pengecualian hanya untuk webhook Midtrans yang memiliki pemeriksaan signature. Nama, nama tamu, dan ucapan diuji terhadap XSS; tampilan tetap memakai escaping Blade.
- [x] Login gagal dicatat hanya dengan guard dan ID pengguna bila tersedia. Perubahan tema, musik dan kontak turut diaudit, melengkapi log harga, konten, publikasi serta verifikasi admin yang sudah ada; password, email login, dan token tidak dimasukkan ke payload audit tersebut.
- [x] Notifikasi perubahan kata sandi masuk antrean setelah commit, dengan payload job terenkripsi. Reset password tetap berhasil bila pengiriman ke antrean gagal; kegagalan dilaporkan ke log. Jalankan worker dan siapkan SMTP untuk pengiriman nyata.
- [x] Varian `.env.*` serta direktori kredensial `.aws`/`.ssh` diabaikan Git; `.env.example` tetap dapat dilacak. `APP_KEY` dan kredensial yang sudah ada tidak diganti pada penguatan ini. `APP_DEBUG=false` dan rotasi log harian 14 hari diterapkan lokal.

Transport email dummy sekarang **`MAIL_MAILER=array`**: email tidak dikirim dan tautan verifikasi/reset tidak ditulis ke log. Verifikasi pelanggan lokal tetap melalui admin. `MAIL_MAILER=log` bukan konfigurasi yang aman untuk produksi karena isi email dapat memuat token/tautan autentikasi. Log lama dipertahankan sebagai riwayat; perlakukan sebagai data privat dengan akses terbatas.

Untuk notifikasi antrean setelah SMTP siap, jalankan worker di terminal/proses terpisah:

```powershell
php artisan queue:work --tries=3 --timeout=60
```

Hal yang **belum aktif atau belum terverifikasi**:

- [ ] TLS/domain produksi, firewall/WAF, pembatasan file pada server hosting, trusted proxy untuk terminasi TLS, pemantauan dan alert. Konfigurasikan proxy/domain secara tepat agar HTTPS tidak berulang atau hostname yang sah ditolak. Server pengembangan PHP bukan server produksi.
- [ ] 2FA admin dan CAPTCHA; membutuhkan alur pendaftaran/pemulihan atau penyedia yang dipilih. URL `/admin` tetap dipertahankan; keamanan mengandalkan autentikasi, role, sesi dan otorisasi, bukan kerahasiaan alamat.
- [x] Perlindungan metadata foto pada endpoint media diterapkan 17 November 2026 melalui salinan JPEG/PNG/WebP tanpa metadata pribadi, dengan mempertahankan orientasi dan profil warna. Pemrosesan container ini tidak membutuhkan GD/Imagick dan tidak menggantikan validasi unggahan atau pemindaian malware.
- [ ] Backup otomatis terenkripsi, uji restore, retensi data pelanggan, ekspor/penghapusan akun, serta kebijakan privasi/syarat layanan. Tidak ada penghapusan data pelanggan atau backup otomatis dalam perubahan ini.
- [ ] Riwayat versi/autosave undangan dan halaman error kustom beridentitas Rimba. Saat ini error memakai halaman generik Laravel tanpa stack trace di produksi; penyuntingan masih memerlukan Simpan.
- [ ] Audit kerentanan dan pembaruan dependensi belum selesai: pada 17 November 2026 akses Packagist/npm masih gagal dari lingkungan agen. Lockfile npm sudah tersedia. Pemeriksaan advisori resmi telah dilakukan, tetapi Laravel 13.39.0 dan Next.js 16.2.5/16.2.6 belum diperbarui dan tidak dinyatakan bebas kerentanan. Lihat catatan eksekusi audit terbaru di atas.
- [ ] Pengujian browser untuk pelanggaran CSP dan alur end-to-end produksi, build Vite, serta suite MySQL terisolasi. Tes HTTP dan simulasi konfigurasi produksi tidak membuktikan TLS/proxy/server hosting sudah aman.

Hasil penguatan: **206 tes PHP / 1.512 assertion dan 35 tes JavaScript lulus**. Pemeriksaan HTTP lokal memastikan header pada halaman publik/login/error, halaman akun tidak disimpan cache, dan `/.env`, `/.git/config`, `/composer.lock` merespons 404. Tidak dilakukan transaksi uang nyata, pengiriman email nyata, deployment, penggantian kunci aplikasi, atau perubahan data akun pelanggan.

## Menjalankan lokal di Windows

Prasyarat: PHP/Composer sesuai lockfile, Node yang kompatibel dengan Vite 8, dan MySQL. Dari folder proyek:

```powershell
composer install
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
    php artisan key:generate --no-interaction
}
```

Siapkan database dan pengguna aplikasi dengan hak terbatas, lalu isi `DB_*` di `.env`. Jangan menimpa `.env` atau mengganti `APP_KEY` instalasi yang sudah berjalan. Pada **instalasi baru**:

```powershell
php artisan migrate --seed --no-interaction
npm install
npm run build
.\Start-Rimba.ps1
```

Seeder memasang katalog awal, tanpa akun demo. Jangan menjalankan seed ulang pada data aktif tanpa meninjau `CatalogSeeder`: nilai paket/tema yang telah diubah admin dapat tertimpa.

Untuk memperbarui instalasi yang sudah ada:

```powershell
.\Start-Rimba.ps1 -Stop
php artisan migrate --no-interaction
php artisan config:clear
.\Start-Rimba.ps1
```

MySQL Laragon harus menyala. `Start-Rimba.ps1` memeriksa koneksi database, lalu menjalankan **satu pengelola latar belakang untuk Laravel dan renderer lokal Warm Narrative/Prada Melati/Insang Kencana/Twilight Castle** yang diaktifkan pada `config/rimba.php`. Konfigurasi diekspor melalui `php artisan rimba:runtime-config`; kredensial database tidak disalin ke profil proses. Command hanya tersedia pada environment `local`/`testing`. Dependensi renderer perlu disiapkan dahulu melalui launcher tema; pengelola tidak melakukan instalasi NPM otomatis.

```powershell
.\Start-Rimba.ps1              # Mulai; tunggu seluruh layanan siap
.\Start-Rimba.ps1 -Status      # Periksa kesiapan dan kepemilikan proses
.\Start-Rimba.ps1 -Stop        # Hentikan hanya proses milik pengelola
.\Start-Rimba.ps1 -Foreground  # Pilihan debugging dengan terminal tetap terbuka
```

Pada mode biasa, terminal launcher boleh ditutup. Menjalankan launcher kembali tidak menggandakan layanan. Perubahan port/origin memerlukan `-Stop`, lalu mulai kembali. Server sehat yang sudah berjalan dari terminal lain diberi status `external` dan tidak dihentikan oleh `-Stop`. Port milik aplikasi lain tidak direbut. Origin renderer HTTPS dicatat sebagai layanan jarak jauh dan tidak diluncurkan oleh pengelola lokal.

Pemeriksaan kesiapan berjalan setiap 5 detik: Laravel harus mengembalikan header identitas pada `/up`, sementara `/rimba` harus memuat penanda tema yang benar. Renderer yang berhenti dijalankan kembali dengan jeda bertahap; maksimal lima percobaan dalam lima menit untuk menghindari putaran crash. Proses yang tidak sehat diberi waktu awal 120 detik dan tiga pemeriksaan gagal sebelum dimulai ulang. Kegagalan persiapan dilaporkan sebagai `failed`; periksa dependensi/log, lalu hentikan dan mulai kembali.

Di Windows, pembungkus `Run-RimbaService.ps1` menempatkan layanan beserta proses turunannya dalam [Windows Job Object](https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects). Penutupan pembungkus/pengelola membersihkan proses miliknya; koneksi kontrol ke pengelola dipisahkan dari input layanan. Kontrol status/stop memakai named pipe lokal dan token privat, tanpa membuka port administrasi HTTP baru. Profil, state, dan log tersimpan di `storage/app/private/runtime/`; log kejadian harian dibatasi sekitar 4 MiB. File ini tidak boleh dipublikasikan atau dimasukkan ke Git.

Pengelola ini mengatasi renderer lokal yang berhenti, **bukan layanan hosting atau autostart Windows**. Komputer dan MySQL tetap harus hidup; setelah komputer dinyalakan ulang, jalankan launcher lagi. Untuk produksi, Laravel dan renderer memerlukan layanan server yang diawasi platform hosting. MySQL tidak dinyalakan/dihentikan otomatis oleh skrip ini.

Gunakan `-Port 8001` untuk port web lain. Untuk pengujian QR dari ponsel pada alamat yang saat ini tertanam di PNG:

```powershell
.\Start-Rimba.ps1 -HostAddress 192.168.18.90 -Port 8001
```

Untuk pengembangan frontend, jalankan `npm run dev` di terminal terpisah setelah dependensi tersedia. `MAIL_MAILER=array` menonaktifkan pengiriman dummy tanpa mencatat tautan email; konfigurasi SMTP diperlukan untuk pengiriman nyata. Google tetap nonaktif melalui `GOOGLE_LOGIN_ENABLED=false`.

## Pengujian dan hasil audit

**Penghapusan desain dan sinkronisasi, 4 November 2026:** 332 tes PHP pada suite penuh dan 31 tes terfokus penghapusan/workspace lulus, termasuk regresi desain yang muncul kembali, slug yang diganti admin, sinkronisasi satu tema, pemulihan eksplisit, seeder yang menghormati penghapusan, serta undangan lama pada desain tersembunyi. Pint dan pemeriksaan HTTP katalog selesai. Lima nama yang dikonfirmasi pengguna sudah ditangani: tiga desain tidak terpakai dihapus, dua desain yang masih dipakai disembunyikan; tidak ada perubahan isi undangan pelanggan atau file aset sumber. Tidak menjalankan seeder/reset pada database pelanggan.

**Master Dongeng / Twilight Castle, 4 November 2026:** 327 tes PHP / 2.624 assertion, 99 tes JavaScript aplikasi dan 7 tes render master Twilight lulus; typecheck serta build produksi Next/Webpack berhasil. Pengujian meliputi preview katalog/admin, edit–simpan–publikasi, isolasi akun, RSVP, hak paket, navigasi, data kosong, penjagaan URL CDN serta hash aset asli. Suite penuh sempat menemui kegagalan sementara izin rename ZIP pada fixture Windows; tes impor terfokus dan pengulangan suite penuh kemudian lulus tanpa perubahan kode impor. Tidak ada reset database pelanggan. Sinkronisasi registry yang sudah tersedia mendaftarkan empat desain yang belum ada dan mempertahankan tiga desain lama. Gambar/font/musik dari CDN belum dapat diverifikasi tersedia karena koneksi keluar gagal; keberhasilan build dan HTTP halaman tidak membuktikan kelengkapan aset eksternal. Tidak ada screenshot/inspeksi DOM baru. Startup empat renderer pengembangan bersamaan sempat menyebabkan kehabisan memori; pengelola kini memulai satu renderer dan menunggu health check siap sebelum memulai yang berikutnya. Tes regresi memastikan startup bergiliran tanpa meniadakan pemulihan otomatis.

**Master Insang Kencana, 4 November 2026:** 323 tes PHP / 2.575 assertion dan 97 tes JavaScript aplikasi lulus. Renderer Insang memiliki tujuh tes render/interaksi dan 33 tes kontrak yang lulus; typecheck serta build produksi Next/Webpack berhasil. Alur tambahan mencakup preview katalog/admin, versi master, edit–simpan–publikasi pelanggan, RSVP publik, isolasi akun, hak paket dan ekspor konfigurasi proses. Seluruh 28 ornamen serta dua font lokal diperiksa HTTP 200. Inspector taste-skill gagal pada `Page.enable`, sehingga tidak ada screenshot atau klaim verifikasi visual desktop/mobile baru. Pemeriksaan render bukan pengganti uji browser. Runtime sempat memulihkan renderer setelah timeout pemeriksaan saat kompilasi pengembangan. Sinkronisasi kemudian diperbaiki agar hanya menyalin berkas yang berbeda; penyalinan ulang shared files yang identik sebelumnya memicu kompilasi tema lain. Tes regresi membuktikan waktu modifikasi berkas yang sama dipertahankan dan perubahan isi tetap diterapkan. Pemeriksaan HTTP sesudahnya berhasil. Database pelanggan tidak direset; sinkronisasi registry menambah lima desain workspace yang belum ada dan mempertahankan dua desain yang sudah terhubung.

**Pengelola runtime terpadu, 4 November 2026: 319 tes PHP / 2.530 assertion dan 96 tes JavaScript aplikasi lulus**, termasuk 12 tes pengawasan proses. Cakupan baru meliputi konfigurasi tanpa kredensial, lingkungan produksi yang ditolak, identitas health check, pemulihan crash, batas percobaan, port asing, proses eksternal yang dipertahankan, kegagalan persiapan/penghentian, serta proses nyata dengan turunan yang dibersihkan ketika pembungkus atau koneksi induknya berhenti. Pengujian lokal juga memastikan launcher berulang mempertahankan PID yang sama, dan Prada Melati kembali siap otomatis setelah pembungkus milik pengelola sengaja dihentikan. Preview katalog, kedua renderer, dan CSS visibilitas teks diperiksa melalui HTTP; belum ada inspeksi screenshot/DOM browser baru. Database pelanggan tidak direset atau di-seed ulang.

**Pembaruan editor profil dan tampilan, 3 November 2026: 312 tes PHP / 2.470 assertion, 78 tes JavaScript aplikasi, dan 5 tes render React lulus.** Cakupan baru meliputi profil/Instagram per mempelai, pemisahan dan kuota galeri/potret, penggantian potret dan perlindungan direktori pelanggan lain, normalisasi serta pengosongan akun lama, hak paket untuk palet/font, kesamaan preview dan hasil simpan, pratinjau potret lokal, seluruh foto galeri yang diizinkan, serta masa tampil notifikasi 5 detik dengan pesan kolom yang tetap terlihat. Typecheck runtime, Pint, dan pemeriksaan whitespace lulus. Lint taste-skill pada CSS editor dan HTML fixture: 0 FAIL / 0 WARN. CSS editor, font lokal renderer, dan route renderer merespons HTTP 200. Browser/DevTools aktif tidak tersedia pada sesi ini, sehingga tidak ada screenshot atau skor visual baru; tes render React mensimulasikan observasi viewport. Fixture memakai database SQLite in-memory, bukan database pelanggan. Build Vite root belum diverifikasi ulang; aplikasi lokal memakai aset statis dan tidak ada perubahan dependensi.

**Perbaikan tiga section Warisan, 3 November 2026:** 9 tes integrasi PHP / 133 assertion, 21 tes JavaScript protokol/preview/pengaturan animasi/runtime, dan 4 tes render komponen React lulus. Tes render memakai React DOM server dengan observasi viewport disimulasikan; memeriksa bingkai Sakura/kelopak pada ketiga section, kontrol video tanpa autoplay, bingkai statis saat animasi mati, data kosong, dan escaping teks pelanggan. Tes PHP memastikan konten section yang disimpan tersedia pada preview/publik dan tetap disaring ketika hak paket tidak mencakupnya. Typecheck runtime, Pint, dan pemeriksaan whitespace lulus. Halaman preview Laravel dan renderer Next.js merespons HTTP 200 setelah perbaikan pemindaian Tailwind. Tidak ada screenshot browser baru; suite penuh 302 tes pada riwayat berikut tidak dijalankan ulang untuk perubahan ini.

**Perbaikan presisi preview dan animasi Warisan, 3 November 2026: 302 tes PHP / 2.373 assertion dan 69 tes JavaScript aplikasi lulus.** Pengujian memastikan pilihan mengikuti perangkat/aktif/mati bertahan setelah Simpan dan saat membuka kembali editor, serta konfigurasi layout/data dan gaya tetap sama antara preview sementara, versi tersimpan, dan versi publik. Tiga tes baru memeriksa keputusan animasi termasuk pengaktifan eksplisit pada perangkat Reduced Motion. Pint, pemeriksaan whitespace, dan typecheck runtime Warm Narrative lulus; perubahan disinkronkan ke runtime terintegrasi. Pemeriksaan visual lewat browser belum tersedia pada sesi ini; tidak ada klaim kesamaan pixel dari screenshot. Tes kontrak tema/loader terpisah tidak dijalankan ulang.

**Perbaikan unggahan dan sumber gambar kosong, 3 November 2026: 301 tes PHP / 2.321 assertion dan 66 tes JavaScript aplikasi lulus.** Typecheck runtime Warm Narrative dan Pint lulus. Kasus baru mencakup respons HTML/JSON 413, tautan kembali internal pelanggan/admin, batas file/POST/jumlah file, unggahan 20 foto + musik + video, koreksi pilihan file, tombol Simpan/peringatan perubahan setelah unggahan diblokir, dan normalisasi sumber gambar kosong. Tes kontrak tema dan loader terpisah pada angka riwayat berikut tidak dijalankan ulang pada perbaikan ini. Build Vite belum dapat dijalankan karena executable `vite` belum tersedia pada dependensi root; tidak ada `public/hot` atau build manifest, sehingga aplikasi lokal memakai aset statis yang diperbarui. Tidak ada pemeriksaan visual browser baru. Server Laravel yang sudah berjalan perlu dijalankan ulang memakai `Start-Rimba.ps1` untuk memakai batas PHP baru.

**Riwayat integrasi renderer, 3 November 2026: 297 tes PHP dan 215 tes JavaScript lulus.** Angka JavaScript terdiri dari 59 tes aplikasi/preview, 135 kontrak tema, dan 21 tes integrasi loader/RSVP/router. Typecheck TypeScript runtime Warm Narrative juga lulus. Pengujian baru mencakup renderer asli pada katalog/admin/pelanggan, data edit sementara, persistensi profil/RSVP, pemeriksaan origin/window/channel, CSRF, cache/CSP editor `srcdoc`, pembaruan preview tanpa reload, format tanggal kalender, tujuh tema dari pemilihan sampai publikasi, sinkronisasi idempoten, konflik slug, serta hak paket dan akses privat. Suite penuh pada tahap tersebut memiliki 2.300 assertion; pemeriksaan terfokus setelah penambahan judul sampul mencakup 15 tes / 119 assertion dan tujuh tes protokol pesan.

Ketujuh preview dan sampul merespons HTTP 200 pada aplikasi/MySQL lokal; renderer `/rimba` di 3101 dan preview Warm Narrative di website utama juga merespons 200. Sinkronisasi pertama menambahkan tujuh desain; pengulangan mempertahankan desain yang sudah terhubung. Pint dan kompilasi Blade lulus. Suite PHP memakai SQLite in-memory. Suite MySQL terisolasi belum lulus karena instance lama 3307 tidak tersedia dan akun aplikasi aktif tidak mendapat akses database `rimba_testing` pada 3306; konfigurasi tes lama tetap dipertahankan. Database pelanggan tidak dipakai untuk `RefreshDatabase`.

Percobaan menjalankan Brave headless untuk screenshot adaptasi tema ditolak pemeriksaan persetujuan otomatis oleh kebijakan lingkungan. Tidak ada klaim verifikasi visual baru atau production build/typecheck React pada tahap ini; pemeriksaan browser berhasil pada 2 November berikut tidak mencakup adaptasi tujuh tema yang baru.

**Riwayat preview langsung, 2 November 2026: 270 tes PHP / 2.008 assertion dan 44 tes JavaScript lulus.** Cakupan tambahan meliputi preview tanpa menyimpan, hak paket berdasarkan snapshot, pembayaran/masa aktif/kepemilikan, escaping nama pasangan/tamu, template impor, penolakan template tersembunyi, serta penanganan permintaan lama, kegagalan jaringan, validasi, dan pembatalan saat menyimpan. Tes penghapusan mencakup desain bawaan/impor, undangan draf/terbit, pembatasan admin, direktori tidak valid, dan aset bersama.

Browser headless berhasil memeriksa pengetikan, preview nama tamu, hasil HTML dalam iframe dengan CSP, dan tab preview ponsel pada lebar **1440 dan 390 px**, tanpa overflow atau exception JavaScript. Pemeriksaan ini memakai respons HTML dari pengujian PHP terisolasi yang dicegat pada browser; tidak memakai sesi pelanggan nyata dan tidak menggantikan uji end-to-end login, pembayaran merchant, atau database MySQL produksi. Artefak lokal berada di `storage/screenshots/live-preview/`, termasuk `browser-results.json` dan screenshot; folder ini tidak disertakan Git. Pemeriksaan visual konfirmasi hapus juga telah dilakukan pada 1440, 390, dan 320 px menggunakan data uji.

Pada tahap 2 November, Pint, pemeriksaan sintaks JavaScript, dan pemeriksaan whitespace pada perubahan terkait lulus. Mutation check mengonfirmasi tes mendeteksi pembalikan kondisi yang melindungi preview dari respons lama. Suite PHP memakai SQLite in-memory; pengujian MySQL terisolasi dan production build tetap mengikuti kebutuhan lingkungan di bawah.

Catatan berikut merupakan riwayat pemeriksaan sebelumnya; cakupan dan kendala masing-masing tahap dicatat terpisah.

Pemeriksaan adaptasi Minimalis Interaktif, **2 November 2026**: **242 tes PHP / 1.861 assertion dan 38 tes JavaScript lulus**. Cakupan tambahan: impor ZIP hasil adaptasi, aktivasi dan tampilan katalog, thumbnail/CSS, penggantian template dan pengeditan data pelanggan, batas paket, serta penyimpanan RSVP ke database. HTTP pada MySQL lokal mengonfirmasi katalog, preview, CSS dan PNG merespons 200. Pint dan pemeriksaan whitespace selesai. Thumbnail telah diperiksa secara visual, tetapi screenshot halaman desktop/mobile belum tersedia karena inspector kembali timeout pada `Page.enable`; tidak ada klaim verifikasi visual menyeluruh.

Pemeriksaan integrasi ekspor WordPress, **2 November 2026**: **240 tes PHP / 1.814 assertion dan 38 tes JavaScript lulus**. Tes baru mencakup gambar/CSS lokal, URL dan jalur relatif, penanda data pelanggan dan escaping, batas akses admin, unduhan serta impor contoh, UTF-8 BOM/folder pembungkus, pemindahan inline style, dan penolakan script/PHP/aset hilang. Seluruh suite lama tetap lulus. Pint, validasi Composer dan pemeriksaan whitespace selesai. Tidak memasang WordPress/plugin, tidak menghubungi server sumber, dan tidak memigrasikan template pelanggan nyata karena sumbernya belum tersedia. Pemeriksaan visual browser tetap memiliki kendala DevTools yang tercatat di bawah.

Pemeriksaan setelah review screenshot form impor, **2 November 2026**: **234 tes PHP / 1.744 assertion dan 38 tes JavaScript lulus**. Tes tambahan mencakup error tanpa notifikasi ganda, pemulihan isian setelah gagal, feedback sukses di editor, pesan struktur/ukuran ZIP, serta pemilihan file dan pemulihannya melalui riwayat browser. Pint, pemeriksaan sintaks JavaScript, dan `git diff --check` lulus. CSS khusus dan HTML kondisi awal/error lolos lint taste-skill tanpa temuan. Aset CSS/JS lokal merespons 200; form admin tetap memerlukan login. Screenshot pengguna sudah ditinjau; pada tahap tersebut screenshot hasil perubahan belum dapat diambil karena inspector kembali timeout pada `Page.enable`.

Pemeriksaan perubahan Desain Undangan, **2 November 2026**: **225 tes PHP / 1.686 assertion dan 35 tes JavaScript lulus**. Cakupan baru meliputi daftar/filter, akses admin, penyimpanan/edit, format contoh ZIP, duplikasi alamat, batas ekstraksi, path/symlink, HTML/CSS berbahaya, pembersihan saat gagal, penggunaan data pelanggan dan hak paket, serta undangan lama pada desain tersembunyi. Pint dan validasi Composer selesai; HTTP lokal beranda/katalog/CSS merespons 200 dan halaman impor/contoh menolak akses tanpa login admin.

Review taste-skill memakai arah aplikasi **Framed Sheet**, mempertahankan font/palet dan memisahkan daftar dari form. Pemeriksaan statis pada CSS khusus serta empat HTML hasil render tidak menemukan FAIL; satu peringatan tanda pisah dihitung lint secara gabungan dari semua halaman. Pemeriksaan screenshot belum berhasil: inspector berhenti pada `Page.enable`; Chrome dan Edge headless gagal pada proses GPU. Tidak ada skor visual atau klaim verifikasi desktop/mobile dari screenshot. Build Vite tetap belum tervalidasi karena dependensi frontend belum tersedia.

```powershell
php artisan test --compact
node --test tests/*.test.mjs
php vendor/bin/pint --dirty --format agent
composer validate --no-check-publish
npm run build
```

Hasil audit umum 31 Oktober 2026, sebelum penguatan keamanan di atas:

- 175 tes PHP dan 35 tes JavaScript lulus; mencakup pemisahan sesi admin/pelanggan, kepemilikan data, paket, publikasi, pembayaran, simulasi, konten, unggahan, dan interaksi yang memiliki tes.
- Composer valid dan pemformatan Pint selesai.
- HTTP lokal: beranda, katalog, login/daftar, pemulihan kata sandi, login admin, portal demo, CSS/JS, dan gambar QR berhasil; verifikasi email tanpa sesi mengarah ke login.
- Migrasi `2026_10_31_145811_widen_invitation_expiration_to_datetime` sudah diterapkan pada database lokal aktif; tipe kolom diperiksa sebagai `datetime`.
- Pemeriksaan hash pada 167 file kode dan aset tidak menemukan file yang identik secara isi; 99 aturan CSS usang dibuang dan delapan kelompok selector diringkas berdasarkan referensi runtime. CSS sebelum perubahan dicadangkan di `storage/app/private/backups/code-review-20261031/`.
- `npm run build` belum berhasil: dependensi frontend belum terpasang dan executable Vite tidak tersedia. Fallback aset lokal tetap berjalan; build Tailwind/Vite belum tervalidasi.
- Pemeriksaan visual melalui browser/DevTools tidak tersedia pada sesi audit ini. Tes HTTP dan JavaScript tidak menggantikan pemeriksaan tampilan menyeluruh di desktop/mobile.

Pengujian MySQL terpisah:

```powershell
php vendor/bin/phpunit --configuration phpunit.mysql.xml
```

`phpunit.mysql.xml` sengaja masih menunjuk instance pengujian lama `127.0.0.1:3307`, database `rimba_testing`, terpisah dari aplikasi aktif di 3306. Saat audit server tes tersebut tidak merespons; database tes juga tidak ditemukan pada instance aktif. Siapkan instance/database tes dan kredensialnya sebelum menjalankan suite ini. **Jangan arahkan `RefreshDatabase` ke database pelanggan `rimba`.** Tes tanggal 100 tahun lulus di SQLite; pengujian publikasi tersebut di MySQL terisolasi masih menunggu lingkungan tes siap.

Migrasi tanggal memiliki pengaman rollback: penyempitan kembali ke `TIMESTAMP` ditolak jika ada tanggal di luar rentang aman, agar data tidak terpotong. Pertahankan `DATETIME` atau lakukan perbaikan maju bila sudah ada undangan berumur panjang.

## Master slideshow Prada Melati — 3 November 2026

Blueprint `C:\Users\Acer\Rimba\RIMBA_Blueprint_Master_Template_Slideshow_v1.0.md` sudah ditinjau. Prada Melati dipakai sebagai pembuktian master pertama sesuai permintaan terbaru. Karakter kelir Jawa, gunungan, kain sogan, melati, dan emas dipertahankan; halaman gulir diubah menjadi satu slide aktif. Laravel tetap menangani akun, pesanan, hak paket, editor, media privat, dan penyimpanan RSVP. Renderer menerima data presentasi melalui bridge yang memeriksa origin, window, dan channel; token CSRF tetap berada di Laravel.

- Manifest `digitalrimba/invitation/themes/adat/kenangan/prada-melati/template.manifest.json` mendefinisikan identitas, versi `1.0.0`, preset, kemampuan, status aset, dan registry slide. Versi ini ikut dikirim dalam konfigurasi preview Laravel.
- Mesin bersama berada di `digitalrimba/invitation/_shared/components/SlideshowEngine.tsx`. Navigasi menyediakan Buka Undangan, sebelumnya/berikutnya, swipe horizontal, keyboard, progres aktual, dan tautan `#slide=gallery`. Form, galeri, peta, dan video tidak mengambil alih gesture/keyboard slide. Konten panjang digulir di dalam slide. Kontrol memakai safe area dan tinggi viewport dinamis.
- Slide yang sudah dikunjungi mempertahankan state saat berpindah. Live edit berbagi kembali data yang tidak berubah dan memakai memo per bagian agar perubahan nama tidak mengulang galeri. Fitur video, kisah, susunan acara, turut mengundang, warna/font, jumlah foto, serta animasi tetap mengikuti snapshot paket pelanggan. Harga admin tidak diubah mengikuti contoh harga dalam blueprint.
- Galeri mendukung pembesaran foto melalui dialog, navigasi foto, dan Escape. Foto mempelai tetap terpisah dari galeri; Instagram memakai profil yang aman. Data kosong tidak menghasilkan URL gambar/peta kosong, kalender palsu, atau countdown NaN. Musik baru diputar setelah tindakan tamu. RSVP katalog/private tidak dapat menyimpan atau mengaku berhasil; undangan terbit memakai endpoint Laravel yang ada.
- Kit asli Prada Melati belum tersedia di folder sumber dan CDN tidak dapat diambil dari lingkungan ini. Tersedia **34 ornamen SVG lokal pengganti**, bukan klaim reproduksi kit asli. Manifest menandainya `local-vector-fallback`. Folder `public` sebelumnya diabaikan Git; aturan Prada Melati kini memberi pengecualian khusus untuk SVG ornamen agar kit pengganti ikut tersimpan. Sebagian bentuk memakai keluarga motif pengganti yang sama; detail aset asli perlu dicocokkan kembali ketika tersedia. Foto demo tetap berasal dari URL contoh sumber. Font tema Marcellus/Lora/Inter dapat dimuat browser dari Google Fonts, dengan fallback sistem ketika offline; pilihan pelanggan Playfair Display SC dan Mazzard memiliki file lokal.

Jalankan preview terintegrasi dari folder proyek:

```powershell
.\Start-OriginalTheme.ps1 -Theme prada-melati -Port 3102 -Integrated
```

Preview mandiri: `http://127.0.0.1:3102/?to=Nama+Tamu`. Setelah MySQL Laragon aktif dan `Start-Rimba.ps1` berjalan, buka `http://127.0.0.1:8000/preview/prada-melati` atau gunakan Preview Prada Melati pada katalog/admin. Pelanggan memilih desain yang sama melalui editor yang sudah ada; tidak dibuat akun, proyek, atau database baru untuk setiap undangan. Tema ini sudah termasuk registry tujuh desain workspace; bila registry belum disinkronkan, admin dapat memakai sinkronisasi workspace yang tersedia.

`RIMBA_PRADA_MELATI_RENDERER_URL` menunjuk origin renderer (default lokal port 3102). Produksi memerlukan origin HTTPS yang nyata, ditambah `NEXT_PUBLIC_STUDIO_ORIGINS` saat build renderer. Runtime preview privat memakai salinan terpisah dari snapshot Git asli. Dependensi NPM dapat dipakai ulang dari runtime Warm Narrative **hanya jika kedua dependency graph identik**; helper memeriksa manifest/lockfile dan lokasi sebelum membuat junction. Tidak ada dependency aplikasi utama yang diganti. Jika runtime Warm Narrative belum terpasang, siapkan dependensinya lebih dahulu melalui launcher yang sama. Build pemeriksaan dapat memakai `RIMBA_VALIDATE_BUILD=1` agar output masuk `.next-validation` dan terpisah dari preview yang berjalan.

Catatan blueprint yang masih terbuka: arsip release dan penguncian renderer per versi undangan di database belum dibuat; versi manifest saat ini adalah identitas release yang aktif, **bukan jaminan bahwa undangan lama kebal terhadap pembaruan source**. Sepuluh tema, custom domain/TLS, deployment renderer, dan pengujian screenshot lintas perangkat juga belum selesai. Catatan blueprint tentang source Laravel/adapter yang belum tersedia sudah tidak sesuai dengan keadaan proyek ini. Tidak ada perubahan pada file blueprint di folder induk.

Audit lanjutan menemukan tiga pembatas (`PembatasLung`, `PembatasTruntum`, `PembatasModang`) yang belum ada; pemeriksaan awal hanya menjangkau aset cover. Ketiganya ditambahkan dan tes sekarang merender setiap bagian pada urutan template untuk memeriksa keberadaan asetnya. Semua 34 ornamen lokal telah diperiksa melalui HTTP dan merespons 200. Kit asli, foto contoh eksternal, dan font Google yang memerlukan jaringan tetap dibedakan dari aset lokal ini.

Editor pelanggan Prada Melati kini memiliki bagian **Salam & Penutup**: judul/isi salam, judul/pesan penutup, dan sumber kutipan. Default berasal dari konfigurasi tema; perubahan divalidasi dan disimpan dalam `details`, diteruskan ke preview serta undangan terbit, dan kolom yang dikosongkan kembali memakai teks bawaan template (aturan diperbarui 6 November 2026). Memo render diperbarui agar perubahan salam/penutup diterima. Runtime terintegrasi ikut menyalin `invitation.config.json`, sehingga default server dan renderer sesuai. Pilihan bagian pada navigasi slideshow memungkinkan lompat langsung ke slide yang aktif menurut paket. Potret kosong atau gagal dimuat memiliki keterangan yang jelas; pemuatan media privat memakai gambar langsung tanpa proxy optimasi.

Perbaikan teks tidak terlihat: aturan lama `.scene-reveal > *` memberi `opacity: 0`, sementara master slideshow sudah tidak memasang `RevealController` lama. Override pada pembungkus saja tidak membuat anaknya terlihat, sehingga pemeriksaan HTML/SSR sebelumnya melewatkan masalah ini. Konten kini terlihat secara bawaan, termasuk panel desktop dan ketika animasi dimatikan; animasi perpindahan tetap ditangani panel slideshow. Tes regresi CSS terlebih dahulu mereproduksi aturan yang menyembunyikan teks, lalu lulus bersama delapan tes render lainnya setelah perbaikan. Server preview sempat menyajikan CSS Turbopack lama meskipun file sudah diperbarui dan server dimulai ulang. Launcher `-Integrated -Theme prada-melati` kini memakai **Webpack**, sama dengan build produksi. CSS yang benar-benar disajikan pada port 3102 sudah diperiksa dan memuat `opacity: 1`.

Verifikasi audit lanjutan: 314 tes PHP / 2.513 assertion, 84 tes JavaScript aplikasi, 8 tes render React Prada Melati, typecheck, Pint, dan build produksi Next/Webpack lulus. MySQL serta server Laravel sudah aktif pada pemeriksaan lanjutan; preview katalog pada port 8000 dan renderer pada port 3102 merespons HTTP 200. Pengujian simpan/preview/publikasi memakai SQLite terpisah, tidak mengubah akun atau isi undangan pelanggan yang sedang digunakan. Belum ada akses inspeksi DOM/screenshot Brave pada sesi audit ini; hasil render dan HTTP bukan pengganti verifikasi visual lintas perangkat.

## Master Insang Kencana — 4 November 2026

Folder `digitalrimba/invitation/themes/adat/kenangan/insang-kencana` sudah ditinjau dan dihubungkan ke master versi `1.0.0`. Sumber memiliki 28 gambar WebP lokal, logo serta musik demo; dokumentasi awal masih menyebut Soft Bloom karena tema berasal dari scaffold tersebut. README/DESIGN_SPEC tema kini menjelaskan implementasi aktif dan membedakan arsip lama. Warna hijau hutan–emas, motif kain, bingkai, burung dan kelopak dipertahankan. Lapisan putih pada latar diubah mengikuti warna tema agar teks ivory terbaca. File Prata/Work Sans/Alex Brush tidak tersedia lokal dan Google Fonts tidak dapat diakses; font aktif memakai Playfair Display SC/Mazzard lokal dan Georgia sebagai aksen.

- `template.manifest.json` mendefinisikan identitas, versi, kemampuan, 14 jenis slide dan preset horizontal 600 ms. `MasterInvitation.tsx` memakai mesin slideshow bersama: satu bagian aktif, tombol Buka, sebelumnya/berikutnya, pemilih bagian, swipe, keyboard, progres dan gulir internal untuk konten panjang.
- Katalog, preview admin, editor pelanggan dan undangan publik memakai renderer serta kontrak data yang sama. Judul, salam, penutup, profil/potret, Instagram, acara, galeri, rekening, kisah, video, rundown dan turut mengundang mengikuti isian yang diizinkan snapshot paket. Galeri bisa diperbesar; data tanggal/foto/peta kosong aman. Musik demo lokal mulai setelah tindakan tamu; musik pelanggan tetap memakai katalog/unggahan yang dipilih.
- Laravel tetap menjadi otoritas autentikasi, kepemilikan, kuota, paket, penyimpanan dan RSVP. Mode katalog/privat tidak menyimpan RSVP; halaman `/` renderer hanya demo. Tidak ada proyek/database baru per pelanggan. Admin memakai halaman Desain Undangan yang sudah ada untuk mengubah metadata, status katalog dan membuka preview.
- `RIMBA_INSANG_KENCANA_RENDERER_URL` menentukan origin (default lokal `http://127.0.0.1:3103`). Origin produksi harus HTTPS dan renderer perlu `NEXT_PUBLIC_STUDIO_ORIGINS` yang tepat. `Start-Rimba.ps1` ikut mengawasi layanan ini; setelah mengganti konfigurasi, gunakan `-Stop` lalu mulai lagi. Dependensi dipakai ulang hanya bila graph identik dengan runtime Warm Narrative; tidak ada dependensi aplikasi utama yang ditambah/diubah.

```powershell
.\Start-OriginalTheme.ps1 -Theme insang-kencana -Port 3103 -Integrated -PrepareOnly
.\Start-Rimba.ps1
```

Preview katalog: `http://127.0.0.1:8000/preview/insang-kencana`. Demo mandiri: `http://127.0.0.1:3103/?to=Nama+Tamu`. Proyek sumber dan snapshot sebelum integrasi tetap terpisah dari runtime privat. Foto serta musik contoh perlu ditinjau hak distribusinya sebelum produk dijual; keberadaan konfigurasi Cloudflare lama tidak menyatakan hosting/domain sudah aktif.

## Master Dongeng / Twilight Castle — 4 November 2026

Subfolder `digitalrimba/invitation/themes/dongeng` saat ini hanya memiliki `kisah/twilight-castle`. Template tersebut kini menjadi master v1.0.0 untuk katalog, editor pelanggan, undangan terbit dan preview admin. Gaya Twilight Royal, gerbang dua lapis, ornamen kerajaan, susunan galeri polaroid, warna serta keluarga font asli dipertahankan. Gerbang memakai konteks gulir internal mesin slideshow bersama agar efek zoom tetap bekerja; navigasi, swipe, keyboard, pemilih slide dan progres mengikuti master yang sudah ada.

**Aset tidak diganti.** Folder sumber hanya memiliki `public/icon.png`; checksum logo dan isi `src/lib/assets.ts` dijaga tes. Dunia istana dan ornamen lain tetap memakai URL CDN asli `https://assets-themes.rimba.io/dongeng/kisah/twilight-castle/`. Pengguna mengonfirmasi tidak memiliki salinan lokal dan CDN belum dapat dijangkau dari lingkungan ini. Tema memakai gradien/efek kode asli jika gambar gagal dimuat, tanpa gambar pengganti baru. Font default tetap Cinzel, Cormorant Garamond dan Plus Jakarta Sans; stylesheet aslinya diminta oleh browser, dengan fallback sistem bila tidak terjangkau. Pemilihan font platform yang diizinkan paket memakai salinan berkas Rimba yang sudah ada di runtime privat, tanpa menimpa aset sumber Twilight.

Judul, salam/penutup, profil dan potret mempelai, Instagram, tanggal/lokasi, galeri, cerita, busana, rekening, video, rundown dan turut mengundang mengikuti data editor yang disaring Laravel. Hak paket tetap berasal dari snapshot pesanan; folder `kisah` bukan penentu otorisasi. Mode katalog/privat tidak menyimpan RSVP, sedangkan undangan publik memakai callback Laravel dengan sesi/CSRF. Halaman `/` renderer merupakan demo dan tidak mengambil tenant dari header pengunjung. Halaman admin Desain Undangan yang sudah ada mengatur metadata/status serta preview; tidak dibuat aplikasi admin baru.

```powershell
.\Start-OriginalTheme.ps1 -Theme twilight-castle -Port 3104 -Integrated -PrepareOnly
.\Start-Rimba.ps1
```

Prada Melati, Insang Kencana dan Twilight Castle dijalankan oleh pengelola dari build Next yang dioptimalkan (`next start`) untuk menurunkan penggunaan memori; Warm Narrative mempertahankan mode pengembangan yang sudah ada. Persiapan menghitung fingerprint kode/aset/origin Laravel dan memeriksa BUILD_ID; build dipakai ulang hanya jika masih sesuai. Origin bridge dimasukkan saat build, sehingga hasil build lokal tetap terhubung ke editor. Startup renderer bergiliran dan waktu tunggu launcher menyesuaikan jumlah layanan, sampai 600 detik. Pengeditan isi undangan tidak membutuhkan build ulang. Pemeriksaan akhir menunjukkan Laravel dan keempat renderer berstatus siap; preview katalog, demo Twilight, endpoint `/rimba`, CSS, logo dan font platform merespons HTTP 200. Logo yang disajikan tetap memiliki checksum asli. Ini tidak memverifikasi gambar atau font dari CDN eksternal.

Preview katalog: `http://127.0.0.1:8000/preview/twilight-castle`. Demo mandiri: `http://127.0.0.1:3104/?to=Nama+Tamu`. Origin diatur melalui `RIMBA_TWILIGHT_CASTLE_RENDERER_URL`; pengelola lokal ikut memantau dan memulihkan proses. Produksi memerlukan origin HTTPS, `NEXT_PUBLIC_STUDIO_ORIGINS` yang tepat dan aset asli yang dapat dijangkau. Dependensi identik dipakai ulang dari runtime Warm Narrative; tidak ada paket aplikasi utama yang ditambah/diubah. Detail sumber dan batas preview dicatat juga dalam README kategori/tema. Dokumentasi Soft Bloom lama ditandai sebagai arsip, bukan dasar membuat aset baru.

## Yang masih perlu diselesaikan sebelum hosting

- Instal dependensi frontend dan pastikan production build berhasil; uji tampilan serta alur end-to-end pada browser desktop/mobile.
- Tentukan domain/hosting, HTTPS, document root `public/`, hak tulis `storage`/`bootstrap/cache`, backup terjadwal, dan pemantauan log.
- Gunakan `APP_ENV=production`, `APP_DEBUG=false`, URL/domain serta cookie sesi yang sesuai; simpan kredensial hanya di environment server.
- Gunakan mode pembayaran nyata, nonaktifkan demo/akses langsung, konfigurasi merchant dan endpoint HTTPS `/payments/midtrans`, lalu uji sandbox sampai settlement sebelum live.
- Siapkan SMTP untuk verifikasi/pemulihan akun. Verifikasi manual oleh admin saat ini khusus dummy lokal dan tidak tersedia di produksi.
- WhatsApp bantuan memakai tautan biasa. **Blast, reminder RSVP, dan pengiriman WhatsApp otomatis belum diimplementasikan**; label paket yang menyebutnya harus disesuaikan sebelum penjualan nyata.
- Finalisasi template/aset produk, testimoni asli berizin, kebijakan privasi dan syarat layanan; halaman kebijakan terpisah belum tersedia.

## Modern Editorial - master baru, 4 November 2026

Master **Modern Editorial 1.0.0** (`modern-editorial-slideshow`, schema v1) mengikuti prompt master Warm Narrative dan gambar acuan pengguna: amplop burgundy bersiegel, ivory stationery, bunga garis orisinal dan foto cetak. Source berada di `resources/invitations/themes/minimalist/modern-editorial-slideshow`; bundle lokal di `public/assets/renderers/modern-editorial-slideshow`. Tema telah didaftarkan melalui sinkronisasi terpilih ke database lokal dan terhubung ke katalog, admin, editor pelanggan dan undangan terbit.

Preview lokal: http://127.0.0.1:8000/preview/modern-editorial-slideshow?to=Nama+Tamu. Panduan lengkap, schema, pemetaan editor dan asal aset: [README master](./resources/invitations/themes/minimalist/modern-editorial-slideshow/README.md). Website katalog tetap memakai identitas warna/font yang sudah ada.

Slideshow horizontal menggunakan shared engine: opening amplop 700 ms, transisi 520 ms, swipe/keyboard/pemilih slide/progres, label ID/EN, reduced motion, galeri semua foto terotorisasi dengan lightbox/swipe, kalender/countdown, RSVP dengan acknowledgement server, musik setelah gesture dan video yang berhenti saat slide ditinggalkan. Tiga gambar orisinal lokal total 287.106 byte; tidak menyalin aset/musik Warm atau memakai Insang Kencana sebagai referensi. Foto demo tidak di-merge ke undangan nyata.

Harga, alur pembayaran dan hak snapshot paket tidak diubah. Wishes mengirim ucapan melalui RSVP ke dashboard pasangan; feed publik termoderasi, DNS/custom domain dan WhatsApp otomatis belum diimplementasikan. Tidak diperlukan folder digitalrimba atau Node server untuk melayani bundle saat hosting. Toolchain build existing masih berasal dari runtime privat terpasang; checkout bersih memerlukan persiapan dependensi sebelum membangun ulang.

QA: **367 tes PHP / 3.378 assertions, 131 tes JavaScript, typecheck 14 file / 0 error, build produksi dan Laravel Pint lulus**. Preview/katalog/renderer/thumbnail/aset lokal merespons HTTP 200. Seluruh 62 file Warm Narrative tetap cocok dengan baseline checksum awal tugas. Screenshot/perangkat nyata belum terverifikasi: Chrome terisolasi gagal menjalankan GPU process dengan 0xC0000022; sandbox tetap diaktifkan.

## Minimalis Burgundy - preview Warisan, 5 November 2026

Master baru **Minimalis Burgundy 1.0.0**, ID `minimalis-burgundy`, memakai source baru di `resources/invitations/themes/minimalist/minimalis-burgundy`. Acuan visual pengguna diterapkan melalui amplop wine, bunga calla transparan, segel lilin, nameplate ivory, bingkai emboss dan galeri polaroid. Noir Vow hanya menjadi referensi kontrak teknis; aset/musik dari ZIP tidak dipakai. Modern Editorial dan desain lama tetap tersedia.

Buka **http://127.0.0.1:8000/preview/minimalis-burgundy?to=Nama+Tamu**. Preview katalog/admin menggunakan seluruh fitur presentasi Warisan: cerita, resepsi, busana/swatch, rekening dan alamat kado contoh, galeri, musik sintetis lokal, film ilustratif lokal, rundown/turut mengundang, warna/font dan bagikan tautan. RSVP demo adalah simulasi dalam memori, tanpa request/database; private preview tidak menerima respons, sedangkan public RSVP memakai acknowledgement Laravel.

Editor pelanggan kini menyediakan swatch busana Kisah/Warisan serta nama/alamat/catatan pengiriman kado Warisan untuk master ini. Update divalidasi dan data legacy tidak berhak disaring server. Hak tetap mengikuti snapshot pesanan; query demo tidak membuka fitur pelanggan. Harga, pembayaran, satu undangan per akun dan aturan upgrade tidak diubah. Shared engine menghormati posisi/disabled video, dengan fallback lama yang kompatibel.

Panduan, schema, aset, cara build dan hasil QA: [README Minimalis Burgundy](./resources/invitations/themes/minimalist/minimalis-burgundy/README.md). Hasil akhir **378 tes PHP / 3.577 assertions dan 143 tes JavaScript lulus**; typecheck 18 file / 0 error, build renderer dan Laravel Pint lulus. HTTP preview/media baru serta tujuh preview existing yang diperiksa: 200. Pemeriksaan native VP8/WAV bukan klaim playback browser; screenshot/viewport nyata masih terhambat Chrome GPU 0xC0000022. Reminder/WhatsApp otomatis, feed ucapan publik termoderasi dan mapping domain belum diimplementasikan oleh master.

## Ivory Bloom - master scroll, 5 November 2026

Master baru **Ivory Bloom 1.0.0**, ID `ivory-bloom-scroll`, mengikuti gambar minimalis kedua pengguna dan panduan teknis Warm Narrative. Instruksi scroll pengguna menggantikan slideshow horizontal pada default panduan. Visual ivory/taupe, Playfair Display SC/Mazzard lokal, vas bunga putih, still life kertas, fotografi monokrom dan ornamen garis dibuat dalam source baru. Source desain lama tidak ditimpa.

Preview: **http://127.0.0.1:8000/preview/ivory-bloom-scroll?to=Nama+Tamu**. Source di `resources/invitations/themes/minimalist/ivory-bloom-scroll`; panduan, kontrak, aset dan batas QA pada [README master](./resources/invitations/themes/minimalist/ivory-bloom-scroll/README.md). Kartu tampil di katalog halaman kedua mengikuti urutan admin.

Reader memakai scroll vertikal kontinu, header sticky/menu jangkar, progres baca dan reveal ringan tanpa mengambil alih wheel/keyboard form. RSVP/galeri tetap memiliki state saat edit; galeri menampilkan seluruh foto yang diizinkan. Preview katalog/admin memakai contoh Warisan lengkap dan RSVP simulasi lokal; undangan terbit menyimpan respons melalui Laravel. Swatch busana kini tetap tampil meskipun deskripsi opsional kosong. Hak paket, harga, pembayaran, masa aktif dan aturan akun tidak diubah.

**390 tes PHP / 3.781 assertions dan 155 tes JavaScript lulus**; typecheck 20 file / 0 error, build dan Pint lulus. Preview, renderer, thumbnail, font dan enam media baru: HTTP 200. Preview Warm Narrative, Minimalis Burgundy dan Noir Vow juga merespons 200. URL lama Modern Editorial merespons 404 pada data lokal; sinkronisasi hanya menambah ID baru dan tidak memulihkan/mengganti status atau slug desain lama. Verifikasi screenshot/perangkat nyata tetap terhambat kegagalan GPU Chrome 0xC0000022. Infrastruktur reminder/WhatsApp/domain dan feed ucapan publik termoderasi tetap mengikuti status platform.

## Olive Vow - master elegan scroll, 5 November 2026

Master baru **Olive Vow 1.0.0**, ID `olive-vow-scroll`, memakai acuan elegan olive/ivory pengguna dan panduan Warm Narrative. Cover foto dengan monogram/kartu musik, daun cat air lokal, agenda vertikal berikon, tepi kertas sobek, RSVP, informasi tamu dan penutup foto lengkung disusun dalam **scroll kontinu**. Font tetap Playfair Display SC/Mazzard lokal. Data ilustratif Warisan hanya untuk katalog/admin; data pelanggan dan batas fitur tetap mengikuti snapshot pesanan.

Preview: **http://127.0.0.1:8000/preview/olive-vow-scroll?to=Nama+Tamu**. Source di `resources/invitations/themes/elegant/olive-vow-scroll`; [README master](./resources/invitations/themes/elegant/olive-vow-scroll/README.md) memuat panduan, manifest/schema, provenance aset dan batas QA. Build dilayani Laravel, tanpa folder digitalrimba/server Node saat hosting. Pendaftaran lokal hanya menambah ID baru tanpa memulihkan desain lama yang dihapus admin.

Pelanggan memilih **Edit Undangan → Template Undangan → Olive Vow → Terapkan Template**. Informasi transportasi/penginapan dan pengingat tanggal RSVP opsional ditambahkan ke editor Warisan, disimpan di JSON detail existing, divalidasi server dan dihapus dari presentasi paket yang tidak berhak. Deadline tidak menutup formulir otomatis. Cover dan header berbagi satu audio dengan seek/mute/play/pause; tidak memuat rekaman berhak cipta dari gambar referensi atau membuat QRIS palsu. Reader scroll diekstrak ke komponen shared dengan prefix kompatibel untuk Ivory Bloom.

**406 tes PHP / 4.032 assertions dan 170 tes JavaScript lulus**; typecheck Olive Vow 21 file/Ivory Bloom 20 file tanpa error, build dan Pint lulus. Lint taste-skill 0 FAIL, 9 WARN dengan alasan di dokumentasi desain. Inspector Chrome dan Edge gagal `CDP timeout: Page.enable`; screenshot/perangkat nyata belum diverifikasi. WhatsApp/reminder/domain, feed ucapan publik termoderasi dan version pinning tetap mengikuti keterbatasan platform yang terdokumentasi.

## Sage Amour - master elegan scroll, 5 November 2026

Master baru **Sage Amour 1.0.0**, ID `sage-amour-scroll`, mengikuti gambar elegan ketiga pengguna dan panduan teknis Warm Narrative. Monogram besar, eucalyptus cat air, lembar ivory, foto taman bertepi sobek dan agenda bersapuan sage membentuk scroll kontinu. Font tetap Playfair Display SC/Mazzard lokal. Foto, daun, wash, musik sintetis dan video demo berada dalam source/bundle lokal; tidak menyalin nama/logo/foto/rekaman dari referensi.

Preview: **http://127.0.0.1:8000/preview/sage-amour-scroll?to=Nama+Tamu**. Source di `resources/invitations/themes/elegant/sage-amour-scroll`; [README master](./resources/invitations/themes/elegant/sage-amour-scroll/README.md) menghubungkan panduan, schema, manifest aset/provenance, integrasi dan QA. Kartu ditemukan pada katalog halaman kedua. Pelanggan memilih **Edit Undangan → Template Undangan → Sage Amour → Terapkan Template**; admin mengelola desain melalui halaman existing. Sync aktual hanya menambah ID baru tanpa memulihkan desain lama yang dihapus.

Akad dan resepsi memiliki tautan peta terpisah; URL resepsi dibatasi host HTTPS tepercaya dan hak `story`. Catatan tamu opsional ditambahkan pada editor Warisan bersama transport/penginapan/deadline existing; data disimpan dalam JSON detail dan disaring server. Tidak membuat seat allocation atau adults-only bawaan. Reader/audio memakai komponen shared dengan kompatibilitas master lama. Tidak mengubah harga, pembayaran, batas akun atau snapshot paket.

**426 tes PHP / 4.322 assertions dan 187 tes JavaScript lulus**, typecheck Sage Amour/Olive Vow/Ivory Bloom tanpa error, build dan Pint lulus. Preview, renderer, cover, font dan tujuh media: HTTP 200. Lint taste-skill 0 FAIL/6 WARN dengan alasan terdokumentasi. Inspeksi visual otomatis gagal `CDP timeout: Page.enable`; screenshot/perangkat nyata belum diverifikasi. Layanan eksternal dan version pinning tetap mengikuti keterbatasan platform.

## Lentera Xi - master adat scroll, 5 November 2026

Master baru **Lentera Xi 1.0.0**, ID `lentera-xi-scroll`, mengikuti acuan bernuansa pernikahan Tionghoa dari pengguna dan panduan teknis Warm Narrative. Cover merah, ivory/emas, lampion, plum, foto gerbang bulan, agenda diamond dan panel RSVP membentuk scroll kontinu. Font tetap Playfair Display SC/Mazzard lokal; foto dan ornamen baru bersifat ilustratif/orisinal, tanpa menyalin logo/teks/QR/foto poster.

Preview: **http://127.0.0.1:8000/preview/lentera-xi-scroll?to=Nama+Tamu**. Source di `resources/invitations/themes/adat/lentera-xi-scroll`; [README master](./resources/invitations/themes/adat/lentera-xi-scroll/README.md) menghubungkan panduan, schema, manifest aset dan QA. Kartu ditemukan pada katalog halaman kedua. Pelanggan memilih **Edit Undangan → Template Undangan → Lentera Xi → Terapkan Template**; admin mengelolanya di Desain Undangan existing. Sync aktual hanya menambah ID baru tanpa memulihkan desain lama yang dihapus.

Nama upacara utama/resepsi dapat diubah agar tidak selalu memakai label Akad Nikah. Label resepsi dan peta terpisah mengikuti hak acara kedua existing. Pesan berbagi WhatsApp dapat diedit pada Warisan; tautan asli ditambahkan otomatis dan pengiriman dilanjutkan pengguna. Quote, profil, foto, agenda, busana, musik/video, hadiah, catatan tamu dan RSVP mengikuti data pelanggan/snapshot pesanan. Shared helper agenda/contrast dipakai ulang oleh reader yang ada. Tidak mengubah harga, pembayaran, batas akun atau data pesanan.

**450 tes PHP / 4.645 assertions dan 207 tes JavaScript lulus**; typecheck empat master tanpa error, build/Pint lulus. Preview, renderer, cover, font dan delapan media lokal: HTTP 200. Lint taste-skill 0 FAIL/7 WARN dengan alasan terdokumentasi. Inspeksi visual browser masih gagal `CDP timeout: Page.enable`; screenshot/perangkat nyata belum diverifikasi. QR berbagi dinamis, ICS langsung, blast/reminder, domain/TLS, feed ucapan termoderasi dan version pinning tidak diklaim selesai oleh master ini.

## Scroll dan galeri swipe untuk semua master - 5 November 2026

Seluruh 13 master menggunakan scroll vertikal tanpa kewajiban menekan Buka, Berikutnya, atau Sebelumnya untuk membaca undangan. Lima master yang sebelumnya slideshow memakai reader bersama `SectionScrollEngine`; nama modul `SlideshowEngine` dipertahankan sebagai alias kompatibilitas. Urutan, pilihan section, konten pelanggan dan ID template tetap sama. Section dianimasikan saat masuk layar; preferensi Reduced Motion dan pengaturan animasi tetap dihormati. Panduan navigasi slideshow lama di bawah adalah catatan historis dan digantikan oleh perilaku ini.

Semua galeri memakai `PhotoLightbox` bersama: swipe kiri/kanan pada layar sentuh, drag dengan mouse, tombol foto dan panah keyboard saat galeri difokuskan. Semua foto yang diizinkan paket tetap tersedia tanpa pemotongan jumlah. Scroll vertikal undangan tidak dicegat oleh galeri. Ketuk foto untuk memperbesar; Escape/tombol tutup dan pemulihan fokus tersedia.

Katalog dan preview admin menggunakan profil Warisan dari `CatalogPreviewProfile`: fitur yang didukung master diaktifkan, dilengkapi media contoh lokal, video, musik, kisah, agenda, turut mengundang dan hadiah bertanda DEMO. RSVP preview adalah simulasi tanpa endpoint penyimpanan. Mode editor/publik tetap menggunakan snapshot paket pembeli, media dan endpoint RSVP milik undangannya; data demo tidak dimasukkan ke akun pelanggan. Musik menunggu interaksi pengguna sesuai kebijakan browser. Desain yang dihapus atau dinonaktifkan admin tidak dipulihkan.

Verifikasi: **452 tes PHP / 5.138 assertions dan 213 tes JavaScript lulus**; enam typecheck master tanpa error, build semua renderer dan Pint lulus. HTTP dan pemeriksaan bundle dilakukan setelah build. Inspector browser kembali gagal `CDP timeout: Page.enable`; tampilan visual desktop/mobile dan gesture pada perangkat nyata belum terverifikasi. Status layanan platform seperti blast/reminder, domain/TLS dan feed ucapan termoderasi tetap mengikuti keterbatasan yang sudah tercatat.

## Perapian Warm Narrative - 5 November 2026

RSVP diperbarui **7 November 2026** dengan satu form balasan ivory/copper yang sama untuk undangan publik dan simulasi preview. Preview memakai pemberitahuan singkat bahwa respons tidak dikirim/disimpan; keberhasilan simulasi juga dibedakan dari konfirmasi yang benar-benar diterima. Form memakai label terkait, radio Hadir/Tidak Hadir, pilihan 1-10 tamu termasuk pengisi, nama maksimal 100 karakter dan ucapan opsional maksimal 1000 karakter. Kontrol sentuh minimal 48px dan input 16px; seluruh form mengikuti scroll halaman tanpa panel scroll tersendiri. Validasi menunjuk kolom yang bermasalah, kegagalan mempertahankan isian untuk dicoba kembali, dan pesan berhasil menyesuaikan jawaban hadir/tidak hadir. Guard permintaan mencegah pengiriman ganda sebelum React sempat menggambar ulang; callback publik dapat bekerja tanpa slug, sedangkan fallback HTTP hanya menerima status 201 sebagai keberhasilan. Header/kertas masuk sekali, tanpa animasi saat mengetik; umpan balik memakai opacity 180ms dan menerima fokus setelah commit, sementara submit tidak valid tetap memfokuskan kolom pertama. Sudut Sakura memakai aset lokal yang sudah ada.

Penyempurnaan video dan kisah **7 November 2026**: "Cerita dalam Gerak" memakai mat ivory dengan garis copper dan sudut Sakura lokal di luar area video/kontrol. Pemutar native mempertahankan controls, playsInline dan preload metadata, memakai fallback 16:9 lalu mengikuti rasio video asli, maksimal 58svh dan object-fit contain. Foto poster opsional membaca foto khusus section video; poster kosong/tidak aman tidak diganti dengan foto galeri. "Kisah Kami" menjadi album editorial berurutan: judul section jelas, tahun, nomor bab, foto penuh warna pada mat bergantian dengan rotasi cetak sekitar 1 derajat, serta judul/deskripsi tetap tegak dan bebas dibaca. Copy asli dipertahankan, foto kosong tidak menghasilkan bingkai kosong, dan daftar bab kosong tidak menghasilkan section kosong. Lebar foto mengikuti kolom tanpa minimum 260px; dekorasi memakai ulang aset watercolor yang sudah ada.

Galeri **7 November 2026** mengikuti wireframe `Android Compact - 2.png`: dua baris horizontal dengan pola lebar/sempit/sempit/lebar dan pola kebalikannya. Baris atas mulai saat galeri terlihat sesudah gerbang terbuka; baris bawah mengikuti 800 ms kemudian dengan arah berlawanan dan kecepatan 22 px/detik. Gerak berhenti saat keluar viewport, tab tersembunyi, hover pointer presisi, fokus, interaksi drag atau lightbox terbuka. Setelah sentuhan/drag dan scroll native berhenti selama 1,2 detik, gerak kembali otomatis dari posisi terakhir. Fokus keyboard menahan gerak sampai fokus keluar. Teks petunjuk dan tombol galeri dihapus; foto tetap dapat diperbesar dengan klik/ketuk, tanpa merebut scroll vertikal. Reduced Motion tetap menyediakan drag/keyboard, dan satu foto atau baris yang muat penuh tidak dibuat bergerak. Semua foto dan teks alternatif asli dipertahankan, salinan loop tidak masuk urutan Tab/aksesibilitas, dan klik salinan membuka foto asli dengan fokus kembali ke tombol aslinya. Dialog bersama mempertahankan Escape, swipe, panah, tombol tutup 44 px dan foto penuh dengan `object-fit: contain`.

Bingkai foto menggunakan sudut Sakura watercolor baru yang dibuat melalui imagegen, lalu dioptimalkan memakai Sharp menjadi `images/motion/gallery-sakura-corner.webp` (768 × 702 px, 133.608 byte, alpha dipertahankan). Bunga cream/peach/blush, daun sage dan batang copper berada di sudut berlawanan pada bingkai ivory tipis. Berkas asli generator dipertahankan; foto pelanggan tidak diganti. Footer mengikuti komposisi Soft Bloom: “Dibuat oleh” dan ikon Rimba asli dalam pita copper/cream, tetap di alur dokumen setelah seluruh ucapan penutup. Thumbnail katalog 4:5 yang sudah ada mengikuti build terpilih Warm Narrative.

Pembaruan gerak **7 November 2026**: cover asli memulai judul/nama/tanggal setelah gerbang benar-benar menyerahkan reader. Surat menyentuh halaman dengan rotasi ringan lalu diam agar teks nyaman dibaca; potret mempelai masuk dari sisi berlawanan; foto dan judul bab bergantian arah; tanggal/lokasi Akad dan Resepsi saling mencerminkan. Album mempertahankan swipe/lightbox native, sementara foto, swatch, rundown, kartu hadiah/RSVP serta penutup mendapat urutan masuk masing-masing. Satu observer menggunakan viewport `.snap-container` dengan ambang bawah 12%, mempertahankan hasil sekali masuk saat edit/mengetik/scroll balik, dan langsung menampilkan kontrol yang menerima fokus. Transisi hanya memakai transform/opacity dengan kurva `cubic-bezier(.23,1,.32,1)`, jeda 70/140 ms, konten 560–620 ms dan dekorasi 750–860 ms. Pilihan animasi eksplisit serta Reduced Motion tetap dihormati; tab tersembunyi, gerbang tertutup dan scene jauh menjeda gerak. Parallax dibatasi 24–36 px dengan overscan dalam satuan yang sama.

Dua SVG Sakura lokal baru (`images/motion/sakura-branch.svg` dan `sakura-seam.svg`) menambahkan kelopak blush/peach, batang copper dan daun sage di tepi, dengan pusat teks tetap transparan. Aset asli dan foto pelanggan dipertahankan; dekorasi lokal ikut virtualisasi dan penutup tidak menambah sambungan setelah footer. Referensi Vino & Ivelle digunakan untuk arah susunan berlapis/bingkai, tanpa menyalin aset situs. Bundle Warm Narrative telah dibangun ulang: JS 365.448 byte, CSS 42.806 byte. Verifikasi: **336 tes JavaScript aplikasi + 6 tes render source, 30 tes PHP SQLite / 661 assertions, typecheck 46 file / 0 error**, serta render PNG SVG dengan Sharp lulus. Tujuh tes lifecycle reader dan sembilan tes filmstrip mencakup gerbang, root reader, sekali masuk, edit/penyisipan, fokus, cleanup, fallback tanpa IntersectionObserver, urutan dua baris, resume otomatis setelah scroll idle, fokus keyboard, pelepasan pointer di luar galeri, baris satu foto dan drag saat Reduced Motion. Delapan tes RSVP tambahan memakai handler UI sebenarnya untuk memeriksa simulasi tanpa jaringan, callback tanpa slug, submit ganda, validasi, status HTTP 201, kegagalan/retry dengan isian tetap utuh, kontrol sentuh dan fokus setelah commit. Pemeriksaan dijalankan serial untuk menghindari tekanan memori yang teramati pada pekerjaan sebelumnya. Parsing JS/CSS dan thumbnail 1080 x 1350 px juga terverifikasi. Pemeriksaan screenshot runtime/gestur perangkat nyata tetap belum tersedia karena inspector/CDP gagal; hasil render SVG tidak dianggap sebagai verifikasi timing browser.

Section Kenangan Terindah sekarang berupa album horizontal tanpa tombol navigasi foto. Kartu berikutnya terlihat sebagian agar arah swipe jelas; sentuhan, drag mouse, trackpad dan keyboard tetap tersedia. Perbesaran foto memakai dialog dengan tombol tutup. Semua foto sesuai hak paket tetap dirender, tanpa pembatas jumlah tambahan. Mode ini hanya diaktifkan pada Warm Narrative; master lain mempertahankan pengaturan kontrolnya.

Profil mempelai memakai potret lebih besar dan nama yang tetap tampil saat nama lengkap kosong; foto gagal diganti inisial orang yang sama dan dapat pulih ketika sumber foto berubah. Dresscode memakai swatch responsif dengan nama warna yang terbaca, tanpa label HEX teknis; data kosong tidak menghasilkan section kosong. Rundown memisahkan acara utama/resepsi dan menjaga lebar kolom waktu agar judul acara tidak terhimpit. Footer berada dalam alur dokumen, tidak memotong nama/pesan panjang dan tidak lagi menampilkan label paket Kisah. Penutup membaca data tersimpan; nilai kosong kembali memakai preset master sesuai pembaruan 6 November 2026. Fallback font Warm diperbaiki agar memakai variabel font yang tersedia pada bundle. Aset dekorasi, palet, font pilihan dan batas paket dipertahankan.

**453 tes PHP / 5.151 assertions dan 220 tes JavaScript lulus**, termasuk regresi kelima section, foto gagal/pulih, pemetaan konten serta simpan/hapus teks penutup. Typecheck komponen Warm dan shared dependency tanpa error; build seluruh renderer, Pint serta lint taste-skill untuk empat komponen yang dirombak lulus. Full JS dijalankan dengan `--test-concurrency=1`; tes pemulihan proses yang sempat kehabisan waktu saat build paralel lulus saat diuji ulang tanpa mengubah ambang atau melewati tes. Preview, renderer dan CSS/JS Warm merespons HTTP 200, dengan profil Warisan dan RSVP simulasi. Inspector sebelum/sesudah masih gagal `CDP timeout: Page.enable`; screenshot/perangkat nyata belum diverifikasi.

Preview Warisan kini selalu menempatkan section penutup/footer paling akhir. Section tambahan seperti rundown, turut mengundang dan video tetap berada sebelum penutup; urutan relatif section lainnya dipertahankan. Perbaikan ini menangani penambahan section premium yang sebelumnya terjadi setelah penutup pada konfigurasi contoh. Tes regresi mencakup seluruh 13 master dan kesamaan preview katalog/admin.

## Roseraie - master floral scroll, 5 November 2026

Master baru **Roseraie 1.0.0**, ID `roseraie-scroll`, membawa jumlah master terdaftar menjadi **14**. Source berada di `resources/invitations/themes/floral/roseraie-scroll`; [README master](./resources/invitations/themes/floral/roseraie-scroll/README.md) menghubungkan arah desain, schema, aset/prompt, integrasi dan QA. Preview: **http://127.0.0.1:8000/preview/roseraie-scroll?to=Nama+Tamu**. Tersedia pada kategori Floral, dashboard admin dan pemilih template pelanggan. Pendaftaran aktual hanya menambah satu ID baru tanpa memulihkan desain yang dihapus.

Struktur konten referensi Vino & Ivelle Katsudoto ditinjau; detail visual/animasi browser referensi belum berhasil diverifikasi. Roseraie memakai ilustrasi taman mawar dan rose spray baru, empat foto pasangan fiktif, ivory/biru/sage serta font Playfair Display SC/Mazzard lokal. Layout mengikuti arah taste-skill place-carries-it. Tidak menyalin foto, ornamen, data pribadi atau rekaman referensi. Aset inti berada di proyek dan bundle Laravel; folder digitalrimba/Node tidak diperlukan saat runtime.

Interaksi: scroll dengan entrance, galeri swipe/drag tanpa panah, lightbox, musik berbasis gesture, video, countdown, kalender, peta terpisah, profil/Instagram, kisah, dresscode, rundown/turut mengundang, amplop digital/alamat kado, RSVP + ucapan, informasi tamu, label acara dan pesan WhatsApp yang bisa diedit. Preview katalog/admin memakai Warisan dengan formulir simulasi; editor/publik tetap memakai konten sendiri serta snapshot paket. Pesan WhatsApp dibuka untuk dikirim manual dan bukan blast otomatis. Footer selalu berada paling akhir.

**474 tes PHP / 5.501 assertions dan 241 tes JavaScript lulus**, typecheck Roseraie 21 file / 0 error, build/Pint lulus. Lint taste-skill 0 FAIL / 4 WARN yang dijelaskan di dokumentasi. Preview, renderer, thumbnail, font dan media: HTTP 200; checksum 10 aset source cocok. Tiga preview lama juga merespons 200. Inspector browser masih gagal `CDP timeout: Page.enable`; screenshot/viewport, animasi dan playback pada perangkat nyata belum terverifikasi. Feed ucapan termoderasi, live streaming, filter Instagram, registry kado, blast/reminder otomatis, domain/TLS dan penyimpanan multi-versi tetap mengikuti status platform, tidak diklaim dibuat oleh master ini.

Penyempurnaan UX Roseraie terbaru: tema **floral dekoratif penuh taman/bunga** kini memakai 11 gambar orisinal lokal. Sesuai screenshot referensi pengguna, sisi kiri desktop menjadi bingkai taman panorama dengan judul, nama mempelai, tanggal dan penerima; reader tetap di kanan. Cover menggunakan panorama pada desktop dan taman portrait pada mobile. Kelopak blush dan daun sage jatuh dengan transform/opacity: 22 partikel desktop, maksimal 12 mobile, khusus hak Warisan/customStyle dan animasi aktif. Ada kontrol Gerak kelopak pada cover dan menu; gerak dijeda saat tab tersembunyi, Reduced Motion dihormati dan pilihan full hanya sengaja pada katalog. Data, font, palet, media pelanggan, native swipe, paket dan footer terakhir dipertahankan.

Validasi penyempurnaan terbaru: **477 tes PHP / 5.584 assertions dan 255 tes JavaScript lulus**, Roseraie typecheck 21 file / 0 error, build seluruh 14 master (serta dua source demo) berhasil, Pint lulus. Uji terfokus cover/integrasi setelah build: 26 tes PHP / 906 assertions lulus. Lima belas aset source Roseraie dicatat dengan checksum. Pemeriksaan HTTP seluruh preview/bridge dan URL aset dilakukan setelah build. Inspector terakhir tetap gagal `CDP timeout: Page.enable`; screenshot runtime, rasa gesture dan autoplay lintas perangkat belum diklaim terverifikasi. Musik diminta dalam gestur Buka Undangan untuk renderer satu origin; jika kebijakan perangkat menolak playback, kontrol musik tetap tersedia.

### Cover Buka Undangan untuk seluruh master

Permintaan terbaru pengguna pada 5 November 2026 **menggantikan instruksi lama yang menghilangkan gerbang pembuka**: semua 14 master kini memiliki cover sebelum isi. Katalog/admin dan undangan publik memakai `resources/views/components/invitation-opening.blade.php`; preview editor private tetap tanpa gate. Sampul thumbnail katalog tetap statis/noninteraktif. Cover menunggu pesan RIMBA_RENDERER_RENDERED dari origin/window/channel yang benar sebelum tombol diaktifkan; iframe inert/aria-hidden sampai dibuka. Aksi membuka segera melepas lock/fokus dan meminta musik, sementara cover keluar 700ms. Sukses RSVP tetap di Laravel; pesan submit dari renderer yang masih tertutup diabaikan.

`public/assets/react-invitation.js` mengatur cover dan gestur audio; `resources/invitations/_shared/lib/opening-bridge.ts` menerima perintah melalui origin/channel yang diperiksa, membedakan public/catalog/private, menjaga pilihan animasi dan menjeda CSS entrance sampai dibuka. `public/assets/invitation-motion.css` dipakai parent serta semua bundle. Cover mengikuti data pasangan/penerima dan palet template; tidak menggunakan nama demo untuk undangan pelanggan. Tidak ada perubahan dependency, schema database, aturan pembayaran atau paket.

Catatan HTTP database lokal: 13 URL preview master merespons 200 dengan cover dan bundle opening. Modern Editorial merespons 404 pada URL publik, sehingga tidak diklaim bisa dibuka di database aktif. Status/penanda penghapusan admin tidak dipulihkan. Source dan build Modern Editorial tetap mencakup fitur cover, serta pengujian database terisolasi memverifikasi keempat belas master. Pemeriksaan awal HTTP yang memakai variabel PowerShell berulang sempat mencetak status lama setelah 404; URL Modern Editorial diperiksa ulang dengan penanganan exception dan dikonfirmasi 404.

## Catatan perubahan

Perbaikan gorden dan cover Warm Narrative **6 November 2026**: gorden segitiga/garis CSS diganti dengan aset kain ivory transparan yang dibuat memakai skill imagegen. Lipatan, tali pengikat dan keliman melengkung berasal dari gambar; kiri/kanan memakai satu aset dengan mirror pada layer terpisah. `public/assets/invitation-curtain-ivory.webp` berukuran 768 × 1152 px / 74.364 byte, memiliki alpha nyata (sekitar 65% piksel sepenuhnya transparan), dan dioptimalkan dari keluaran asli tanpa menghapus file sumber generator. Rasio gambar dipertahankan; area atas dipotong melalui CSS agar kain dimulai dekat ikatan, tanpa garis potong segitiga atau pola garis sintetis. Ukuran responsif dan animasi tarik ke sisi luar tetap berada pada wrapper sehingga gambar tidak berubah skala atau terbalik mendadak saat Reduced Motion.

Komposisi gerbang kini juga dipakai Warm Narrative melalui komponen yang sama. Kategori tetap Adat; buket kiri/kanan memakai `SakuraTopL.webp` dan `SakuraTopR.webp` dari CDN aslinya, dengan orientasi kanan yang tidak dimirror dua kali. Nama/tanggal/tamu, gestur audio, guard origin/channel, bypass editor, kelopak sesuai hak Warisan dan fade Reduced Motion mengikuti alur yang sudah diuji. CSS bingkai Sakura lama yang tidak dipakai sudah dihapus. Tidak ada perubahan dependensi, data undangan pelanggan atau aturan paket.

Validasi: **14 tes PHP / 190 assertions dan 16 tes JavaScript terkait lulus**, Pint, parsing CSS dan HTTP lulus. Keempat preview merespons 200 dengan gerbang serta dua gambar gorden; aset lokal merespons 200 dengan MIME `image/webp`. SHA-256 aset: `c04898a8a8d87d3a73fc4b1d7969c06f01bf1f54d7c6c5247f4be1c99594424b`. Gambar aset sudah diperiksa; screenshot tata letak dan gerak browser/perangkat belum terverifikasi karena keterbatasan DevTools yang dicatat pada tahap sebelumnya. Aset final berada di folder publik proyek dan tidak bergantung pada folder generated_images saat hosting.

Cover gerbang floral **6 November 2026**: wireframe `COver desktop.png` dan `Cover mobile.png` diterapkan pada Soft Bloom, Pavilion Romance dan Roseraie. Komponen `components/floral-opening-scene.blade.php` merender dua daun gerbang SVG dengan engsel sisi luar, dua rangkaian bunga pada bagian atas dan dua gorden pada sisi bawah. Gerbang vektor dan lipatan gorden dibuat melalui SVG/CSS; buket tetap memakai aset masing-masing template (`SudutBunga`, `SwayRoseCluster`, `rose-spray`). Tidak ada penggantian file aset asli, dependency baru atau perubahan hak paket. Warisan tetap mendapat kelopak/daun sesuai entitlement. Warm Narrative serta kategori lain tidak memakai adegan gerbang baru ini.

Nama pasangan, tanggal, penerima dan tombol dipisahkan menjadi area identitas dan sambutan yang dapat membungkus teks panjang. Pada desktop gerbang berada di tengah dengan sisi dekoratif lebih lebar; pada mobile buket/gorden membingkai sisi layar dan tombol berada dalam ruang baca yang aman. Setelah renderer siap, Buka Undangan membuka dua daun, menarik gorden ke sisi luar, memudarkan teks dan menyambungkan ke reader. Fokus/akses iframe serta permintaan audio tetap dimulai pada gestur klik, dengan validasi origin/channel dan perlindungan klik berulang. Cover dibersihkan setelah 1.050 ms; Reduced Motion atau pengaturan animasi mati menggunakan fade 160 ms dan pembersihan 180 ms. Tidak ada pembuka otomatis.

Audit `find-animation-opportunities` / `improve-animations` dipakai sebelum implementasi; `review-animations` memeriksa hasil kode. Gerakan dipilih untuk ritus pembukaan pertama dan umpan balik tombol. Nama/tanggal tidak dianimasikan berulang agar dapat dibaca; parallax mouse dan pembukaan otomatis tidak ditambahkan. Motion yang sudah terpasang tetap dipakai renderer React; cover Blade cukup memakai transisi CSS, tanpa memuat runtime React tambahan.

| Lokasi / frekuensi | Tujuan | Resep gerak yang diterapkan |
| --- | --- | --- |
| Gerbang, sekali saat membuka | Konsistensi ruang dan transisi ke isi | `rotateY(±105deg)`, 900 ms, `cubic-bezier(.32,.72,0,1)`; pengecualian durasi untuk pembuka undangan pertama, bukan navigasi rutin. |
| Gorden dan rangkaian | Mengikuti arah pembukaan | Transform ke sisi luar dan opacity, kurva/durasi yang sama; mirror gambar dipisahkan dari wrapper yang berputar. |
| Tombol pembuka | Umpan balik | Skala `.97`, 160 ms, `cubic-bezier(.23,1,.32,1)`; hover bergerak hanya pada pointer halus. |
| Preferensi gerak rendah | Mencegah gerakan fisik yang tidak diinginkan | Tanpa rotasi/translasi; fade 160 ms. Posisi mirror tetap konsisten. Gerak dekoratif dapat dijeda dan berhenti ketika tab tersembunyi. |

Review kode animasi: **Approve pada batas pemeriksaan kode**—transisi menggunakan transform/opacity, tanpa animasi ukuran/layout, tanpa `transition:all`, tidak ada pembukaan ulang akibat klik ganda, serta Reduced Motion/animasi mati ditangani. Validasi: **14 tes PHP / 183 assertions dan 16 tes JavaScript terkait lulus**, Pint dan parsing CSS lulus. HTTP ketiga floral merespons 200 dengan dua daun, dua gorden, data tamu dan tombol pembuka; aset buket lokal 200. Pavilion tetap menggunakan CDN aslinya dengan fallback keterangan jika gagal dimuat. Inspector Chrome dan percobaan alternatif Edge pada 1440/390 px tetap gagal `CDP timeout: Page.enable`; proporsi visual runtime, rasa gerakan dan audio pada perangkat fisik belum diklaim terverifikasi. Komponen/CSS ini dilayani Laravel langsung, tanpa build ulang renderer React.

Penempatan fitur bersama **6 November 2026**: mengikuti pilihan pengguna, panel “Termasuk di semua paket” kembali berada di atas kartu paket. Tombol Baca panduan pemesanan dipindahkan ke dalam panel, setelah daftar manfaat; tidak ada tombol panduan ganda. Jika belum ada fitur bersama, panel tetap menyediakan panduan tanpa mengklaim fitur yang tidak tersedia. Harga, ringkasan Kenangan, kelompok manfaat Warisan, tautan desain pilihan dan swipe mobile dipertahankan. **37 tes PHP / 369 assertions**, Pint dan pemeriksaan HTTP lulus; respons lokal memastikan panel mendahului kartu dan memuat satu tombol panduan.

Paket mobile geser dan penyempurnaan review screenshot **6 November 2026**: pilihan paket di bawah 768 px kini memakai scroll horizontal bawaan browser dengan scroll snap proximity, petunjuk geser, sebagian kartu berikutnya yang terlihat, serta region yang dapat menerima fokus keyboard. Margin luar 20 px, jarak kartu 16 px, dan seluruh tinggi/manfaat tetap tersedia. Layar sempit tetap memakai header kartu bertumpuk; desktop tetap tiga kolom. Tautan panduan menjadi “Baca panduan pemesanan” dan panah navigasi internal memakai →.

Kenangan menampilkan ringkasan edit mandiri, konfirmasi/ucapan, dan peta/countdown/kalender yang diturunkan dari fitur bersama yang benar-benar tersedia. Ringkasan tidak menambahkan hak fitur baru. Paket dengan lebih dari enam manfaat pembeda dikelompokkan menjadi Personalisasi, Media & Acara, Tamu & Hadiah, serta Fitur lainnya bila diperlukan; semua teks fitur admin tetap dipertahankan, termasuk fitur khusus yang tidak dikenal pemetaan. Warisan lokal kini memiliki tiga kelompok. Daftar fitur bersama tetap lengkap setelah kartu. Pengaturan admin, nominal, hak paket dan checkout tetap mengikuti sumber yang sama.

Validasi carousel/manfaat: **37 tes PHP / 369 assertions**, Pint, parsing CSS/JSON dan HTTP lulus. Respons lokal memuat tiga harga coret, ringkasan Kenangan, tiga kelompok Warisan, petunjuk geser dan tautan checkout; manfaat tidak dimasukkan ke accordion. Inspector 390/320 px kembali gagal `CDP timeout: Page.enable`; gestur perangkat fisik dan screenshot hasil terbaru belum diklaim terverifikasi. Perubahan memakai Blade/CSS dan presentasi fitur PHP yang ada tanpa dependensi baru.

Perapian mobile paket/panduan **6 November 2026**: pada lebar di bawah 768 px, nama paket dan kelompok harga memakai dua kolom, harga sebelum diskon tetap di atas harga jual, serta masa aktif/batas foto berdampingan. Pada lebar 360 px ke bawah, header kartu kembali satu kolom agar nama/harga panjang tetap terbaca. Tombol panduan menjadi tautan baris ringan dengan target sentuh 48 px; tombol pilih paket 50 px. Isi manfaat memakai 16 px dan tetap tampil penuh. Fitur bersama dipindahkan setelah kartu agar pilihan harga muncul lebih awal, sekaligus menyamakan urutan visual dan DOM. Desktop tetap tiga kolom. Tombol cetak dan pengantar panduan juga dirapikan untuk mobile; font, warna, nominal, validasi admin dan checkout dipertahankan. Penyesuaian memakai token CSS komponen dan aset yang ada tanpa dependensi baru.

Validasi mobile paket: **35 tes PHP / 357 assertions**, Pint, parsing CSS dan JSON terjemahan lulus. HTTP beranda 200 dengan tiga kartu, tiga kelompok harga, tiga harga coret dan fitur bersama setelah kartu; tidak ada detail manfaat yang disembunyikan. Inspector 390/320 px gagal `CDP timeout: Page.enable`; belum ada screenshot runtime atau pengujian perangkat fisik yang dapat dinilai. README ini mencatat pemeriksaan struktur dan fungsi, bukan klaim verifikasi visual.

Harga paket dan Guide Book **6 November 2026**: `plans.original_price` menyimpan harga sebelum diskon yang ditampilkan dengan `<del>` di atas harga jual. Nominal yang diminta: Kenangan Rp300.000, Kisah Rp500.000, Warisan Rp700.000; harga jual database lokal tetap Rp149.000, Rp299.000 dan Rp499.000. Migrasi `2026_11_06_085446_add_original_price_to_plans_table` sudah diterapkan lokal, hanya mengisi harga acuan paket yang harga jualnya lebih rendah. Seeder instalasi baru mengikuti nominal tersebut dan tetap memakai `firstOrCreate`, sehingga tidak menimpa paket lama. Admin dapat mengosongkan harga acuan untuk menghapus coretan; nilai yang sama/lebih rendah dari harga jual ditolak. Checkout dan snapshot pesanan tetap menggunakan `price`, bukan harga coret atau nilai yang dikirim browser.

Tombol sebelum kartu paket menuju `/panduan-pemesanan`. Halaman mempunyai enam langkah awal, keterangan akses dashboard mengikuti mode pembayaran (langsung/demo/QRIS), aturan satu akun satu undangan, tautan kembali yang menjaga desain terpilih, serta tombol Cetak / Simpan PDF melalui dialog cetak browser. Judul, pengantar dan langkah dapat diubah melalui **Admin → Paket → Guide Book Pemesanan**, disimpan sebagai teks di `site_settings` key `ordering_guide`. Halaman publik dan versi cetak meng-escape teks; pengaturan hanya dapat disimpan admin. Terjemahan default Inggris ikut ditambahkan. Tidak ada unggahan PDF atau dependensi baru.

Validasi perubahan paket/panduan: **78 tes PHP / 718 assertions dan 8 tes JavaScript terkait admin lulus**, Pint, parsing CSS dan JSON terjemahan lulus. HTTP beranda memastikan ketiga pasangan harga coret/jual sesuai; panduan ID/EN merespons 200. Inspector 1440/390 px gagal `CDP timeout: Page.enable`, sehingga screenshot desktop/mobile serta hasil cetak fisik belum diklaim terverifikasi. Perubahan Blade/CSS langsung tersedia melalui fallback aset lokal; saat deployment jalankan migrasi dan build aset sesuai konfigurasi hosting.

Cover Warm Narrative **6 November 2026**: komposisi lengkung Pavilion juga diterapkan pada master adat ini menggunakan `CoverBg.webp`, `SakuraTopL/R.webp`, `SakuraCornerL/R.webp` dan kelopak `BungaJatuh1/2.webp` dari CDN asli Warm Narrative. Gaya panel kini menggunakan atribut `data-opening-style="garden"` agar kategori Warm Narrative tetap adat. Ornamen Sakura bergoyang mengikuti kontrol jeda/Reduced Motion dan berhenti saat tab tersembunyi; kelopak tetap memerlukan hak Warisan. Tombol memakai latar tinta gelap dan teks terang agar terbaca. Kegagalan CDN memiliki pesan dan tidak mengunci akses undangan yang siap. Empat tes PHP / 115 assertions dan 15 tes JavaScript, Pint serta parsing CSS lulus. HTTP keempat preview memakai cover garden dan merespons 200; tidak ada screenshot runtime baru atau konfirmasi ketersediaan CDN eksternal. Tidak diperlukan build React untuk perubahan Blade/CSS ini.

Penyelarasan cover floral **6 November 2026**: Soft Bloom, Pavilion Romance dan Roseraie kini memakai komposisi pembuka Pavilion yang sama: panel lengkung, bingkai gerbang, kanopi dan hamparan bunga. Soft Bloom menggunakan `BingkaiAtas.webp`/`MeadowStrip.webp`, Roseraie menggunakan `rose-canopy.webp`/`rose-meadow.webp`, dan Pavilion mempertahankan aset CDN aslinya. Palet, font, data pasangan/penerima, gate pembuka, bypass editor dan hak Warisan dipertahankan. Ukuran panel/jarak atas memakai token bersama; ornamen berada dalam lapisan terpotong agar tidak menambah scroll, sedangkan nama panjang tetap dapat dibaca dengan menggulir cover. Tata letak mobile menyediakan ruang safe area. Tidak ada perubahan dependensi atau bundle React: perubahan berada pada komponen Blade dan CSS yang langsung dilayani Laravel.

Validasi penyelarasan: **4 tes PHP / 103 assertions dan 15 tes JavaScript terkait lulus**, Pint dan parsing CSS lulus. Ketiga preview merespons HTTP 200 dengan gerbang/kanopi/hamparan, dan keempat aset lokal yang dipakai merespons 200. Inspector 1440/768/390 px kembali gagal `CDP timeout: Page.enable`; belum ada screenshot runtime yang dapat dinilai.

Perbaikan floral **5 November 2026**: preview Pavilion Romance gagal dirender karena pemutar musik memanggil `invitationPhoto(undefined)` saat payload Laravel tidak menyertakan sampul lagu. Sampul kini opsional dan gambar kosong tidak dirender; regresi mereproduksi error sebelum perbaikan dan lolos sesudahnya. Soft Bloom ikut diuji dengan bentuk payload yang sama.

Cover pembuka floral dibedakan menggunakan aset asli masing-masing: bingkai bunga liar lokal Soft Bloom, gerbang/kanopi taman CDN Pavilion Romance, dan taman mawar lokal Roseraie. Teks tetap memakai data pasangan/tanggal/tamu yang aktif; editor privat tetap tanpa gate. Kelopak cover Warisan memakai aset masing-masing, dapat dijeda, mengikuti Reduced Motion, dan berhenti ketika tab tersembunyi. Gambar CDN Pavilion yang gagal disembunyikan dengan pemberitahuan tanpa menghalangi tombol pembuka. CSP hanya menambahkan origin gambar CDN tema yang tetap pada halaman pembungkus renderer; tidak melonggarkan kebijakan skrip atau halaman beranda.

Validasi tahap ini: **14 tes PHP / 158 assertions**, **54 tes JavaScript terkait** (53 dalam gabungan awal dan tes tambahan kegagalan gambar pada 12 tes bridge), Pint dan build tiga renderer beserta dua source demo lulus. HTTP ketiga preview/renderer dan bingkai lokal Soft Bloom merespons 200. Pemeriksaan CDN eksternal dari lingkungan agen ditolak `EACCES`; ini tidak membuktikan CDN mati. Inspector desktop/mobile masih gagal `CDP timeout: Page.enable`, sehingga screenshot, komposisi runtime dan gesture perangkat belum diklaim terverifikasi. Tidak ada dependensi, database pelanggan atau status desain admin yang diubah.

| Tanggal | Perubahan yang tercatat |
| --- | --- |
| 9 November 2026 - Render tambahan galeri Twilight | Preview bawaan Twilight menambahkan empat render lokal Sage (pasangan, gerbang taman, cincin/buket dan taman perayaan) setelah dua gambar contoh sebelumnya, tanpa duplikasi URL. Galeri lokal khusus yang sudah tersedia tetap diprioritaskan; galeri pelanggan privat/publik tetap memakai medianya sendiri. 8 tes PHP / 631 assertions, Pint dan HTTP keenam gambar lulus. Perubahan berada pada profil preview Laravel, tanpa rebuild renderer atau perubahan aset asli. |
| 9 November 2026 - Potret/folio Twilight Castle | Potret kerajaan besar dan kisah berfoto besar dengan crest serta alur emas. Entrance per leaf mengikuti pembuka/viewport/tab, fokus dan Reduced Motion; fallback foto dan cerita kosong diperbaiki. Data pelanggan serta aset asli dipertahankan. 393 tes JS, 16 tes PHP / 447 assertions, TypeScript, build dan HTTP lulus; visual browser belum terverifikasi. |
| 9 November 2026 - Cover/footer Elegan | Pembuka Sage, Olive dan Twilight dengan potret/bingkai sesuai tema; transisi 240 ms, Reduced Motion dan fokus keyboard diperbaiki. Footer Sage/Olive mengikuti Twilight melalui komponen bersama dan logo asli yang mengikuti kontras aksen. 379 tes JS, 21 tes PHP / 604 assertions, Pint, TypeScript, dua build dan HTTP lulus; visual browser belum terverifikasi. |
| 9 November 2026 - Video latar dan footer Burgundy | MP4 pengguna menjadi latar bawaan lokal dengan loop dan prioritas unggahan pelanggan sesuai paket; video section film tetap terpisah. Footer putih memakai teks Dibuat oleh dan logo hitam seperti Noir Vow, dengan ruang untuk kontrol musik. 32 tes JS Burgundy/Noir, build, parsing aset, checksum dan HTTP lulus; playback/screenshot browser belum diverifikasi. |
| 9 November 2026 - Minimalis Burgundy tanpa navbar | Navbar internal dan bar demo dihapus; musik/video menjadi kontrol sudut bawah dan pengaturan preview menjadi panel kecil. Tinggi section memakai layar penuh, safe area dan ruang kontrol diperhitungkan. Bahasa publik mengikuti konfigurasi pelanggan. 48 tes JS terkait, build dan HTTP preview/CSS lulus. |
| 9 November 2026 - Galeri minimalis mengikuti wireframe | Empat master memakai foto utama 3:2 dan empat thumbnail persegi per tampilan, pemilihan/swipe, lightbox bersama, keyboard dan Reduced Motion. Data serta kuota foto tetap mengikuti pelanggan/paket. Komponen/CSS bersama dan impor CSS builder diperbarui. 371 tes JS, 19 tes PHP / 552 assertions, TypeScript, empat build dan HTTP lulus; screenshot runtime masih terbatas. |
| 9 November 2026 - Pembuka minimalis disatukan | Halaman sebelum cover untuk empat master minimalis memakai komposisi Noir Vow; foto/palet/font tetap mengikuti undangan. CSS varian lama dihapus dan URL stylesheet diberi versi. Cover asli dan alur buka tetap dipertahankan. 13 tes PHP / 410 assertions dan 30 tes JS terkait serta Pint lulus. |
| 9 November 2026 - Cover minimalis | Komposisi cinematic Noir, portrait Burgundy, editorial Modern dan still-life Ivory; dukungan foto/palet/font pelanggan, fallback gambar, ukuran mobile dan Reduced Motion. 13 tes PHP / 406 assertions serta 367 tes JS, Pint dan parsing aset lulus. Tiga preview lokal aktif; Modern tidak ditambahkan kembali ke database. Screenshot browser masih terhambat. |
| 6 November 2026 - Isian mengikuti master dan preset kosong | Urutan/profil/Extras mengikuti struktur template, slot foto per section sesuai renderer, foto terpisah dari galeri dengan kuota bersama dan penggantian aman, serta salam/penutup kosong memakai preset semua 14 master. Editor Warm membaca teks salam, judul/periode cerita dan label acara dapat diedit. 554 tes PHP / 6.364 assertions dan 272 tes JS, semua build master, Pint, typecheck helper dan HTTP lulus; screenshot runtime masih terhambat DevTools. |
| 6 November 2026 - Editor pelanggan per section | Satu panel isian aktif dengan navigasi desktop/pemilih mobile; Sampul, Salam, Resepsi, Cerita, Dresscode, Video, Rundown, Turut Mengundang dan Penutup dipisahkan. Pilihan bagian mengikuti template/paket; isian/file bertahan saat berpindah, error membuka panel pemilik, serta save/preview/otorisasi dipertahankan. Pemeriksaan penuh workspace: 520 tes PHP / 6.078 assertions dan 268 tes JS lulus; Pint/CSS/aset HTTP lulus, screenshot masih terhambat DevTools. |
| 6 November 2026 - Komposisi cover diteruskan ke isi | Latar taman bersama pada cover/panel isi, bunga dan gorden lebih besar, serta lapisan terang di belakang teks untuk tiga floral dan Warm Narrative. Kolom reader dan tema lain dipertahankan. 39 tes PHP / 817 assertions dan 19 tes JS terkait, Pint, CSS dan HTTP lulus; screenshot runtime masih terhambat timeout DevTools. |
| 6 November 2026 - Dekorasi floral desktop tetap tampil | Bunga asli dan gorden ivory dipertahankan pada panel kiri/kanan tiga floral serta Warm Narrative setelah cover dibuka. Varian scene bersama tidak menggandakan gerbang; fade sekali dengan Reduced Motion, ornamen tidak menangkap pointer, dan kegagalan gambar CDN tidak mengunci undangan. Seluruh 495 tes PHP / 5.853 assertions dan 262 tes JS lulus; Pint, parsing CSS serta HTTP keempat preview/aset lokal juga lulus. Screenshot runtime kembali terhambat timeout DevTools. |
| 6 November 2026 - Layout desktop seluruh master | Kerangka tamu–reader–pasangan mengikuti wireframe untuk katalog/admin/publik, otomatis dipakai master baru; mobile penuh, konfigurasi dinamis dan entrance setelah cover dengan Reduced Motion. Template native/impor terisolasi dalam reader tanpa melewati otorisasi; tes kontennya mengikuti iframe seperti browser. 494 tes PHP / 5.818 assertions dan 261 tes JS, Pint serta parsing CSS lulus. HTTP preview aktif diperiksa; screenshot runtime tetap terhambat timeout DevTools. |
| 6 November 2026 - Gorden kain dan gerbang Warm Narrative | Aset gorden ivory transparan menggantikan segitiga bergaris; gerbang diterapkan pada Warm Narrative dengan Sakura asli. 14 tes PHP / 190 assertions, 16 tes JS, Pint, CSS dan HTTP lulus. |
| 6 November 2026 - Gerbang floral dari wireframe | Dua daun gerbang, buket atas/gorden bawah, pembuka interaktif sekitar satu detik dan fade khusus Reduced Motion untuk tiga floral. Audit motion, 14 tes PHP / 183 assertions, 16 tes JS, Pint, CSS dan HTTP lulus; screenshot runtime masih terhambat. |
| 6 November 2026 - Fitur bersama di atas kartu | Panel fitur bersama dikembalikan ke atas pilihan paket dan memuat tombol panduan di dalamnya; swipe mobile tetap tersedia. 37 tes PHP / 369 assertions, Pint dan HTTP lulus. |
| 6 November 2026 - Paket mobile geser | Carousel native mobile, ringkasan Kenangan berbasis fitur tersedia, pengelompokan Warisan tanpa menyembunyikan manfaat, margin 20 px dan tautan panduan yang lebih jelas. 37 tes PHP / 369 assertions, Pint, CSS/JSON dan HTTP lulus; screenshot/gestur runtime masih terbatas. |
| 6 November 2026 - Mobile paket dan panduan | Header kartu ringkas, harga berhierarki, fakta dua kolom, tautan panduan ringan, fitur bersama setelah kartu tanpa accordion, dan penyesuaian layar sempit. 35 tes PHP / 357 assertions, Pint, CSS/JSON dan HTTP lulus; screenshot runtime masih terhambat DevTools. |
| 6 November 2026 - Harga coret dan panduan pemesanan | Harga sebelum diskon per paket, pengaturan admin, panduan publik yang bisa dicetak, isi panduan yang dapat diedit, serta perlindungan harga checkout/pesanan lama. Migrasi lokal diterapkan; 78 tes PHP / 718 assertions dan 8 tes JS, Pint serta HTTP lulus. |
| 6 November 2026 - Cover Warm Narrative | Panel lengkung, bingkai Sakura asli dan kelopak Warisan pada pembuka, dengan kategori adat tetap dipertahankan. 4 tes PHP / 115 assertions, 15 tes JS, Pint, parsing CSS dan HTTP lulus. |
| 6 November 2026 - Cover Pavilion untuk semua floral | Komposisi lengkung Pavilion diterapkan pada Soft Bloom dan Roseraie dengan kanopi/hamparan aset asli masing-masing, token panel bersama dan ruang safe area mobile. 4 tes PHP / 103 assertions, 15 tes JS, Pint, parsing CSS dan HTTP lulus; inspeksi visual tetap terhambat DevTools. |
| 5 November 2026 - Pemulihan Pavilion dan cover floral | Sampul musik opsional memperbaiki crash preview Pavilion; tiga cover floral memakai aset/komposisi sendiri dan kelopak Warisan. Kegagalan gambar CDN memiliki fallback teks, tanpa menutup akses undangan. Pengujian terkait, Pint, build dan HTTP lulus; screenshot runtime/CDN eksternal masih terbatas seperti catatan di atas. |
| 5 November 2026 - Cover semua master dan efek Warisan | Cover Buka Undangan diterapkan pada 14 master, bypass editor, origin/channel guard dan gestur audio. Roseraie mendapat panorama kiri sesuai screenshot, kelopak/daun lokal, kontrol jeda serta Reduced Motion. 477 tes PHP / 5.584 assertions, 255 tes JS, typecheck/build semua master/Pint lulus; screenshot runtime masih gagal CDP. |
| 5 November 2026 - Floral dekoratif Roseraie | Dua aset transparan orisinal, kanopi/hamparan mawar pada cover dan 12 section, tiga komposisi frame, taman pada acara/RSVP, serta sulur potret lebih besar. Sidebar tetap hanya nama. 248 tes JS, 23 tes PHP / 823 assertions, typecheck/build lulus; 12 aset/checksum tercatat dan URL aset baru HTTP 200. |
| 5 November 2026 - Koreksi preview Roseraie | Pembuka berfoto pasangan dan mawar, profil satu kolom besar, Putar/Ulangi animasi khusus katalog dengan pilihan gerak penuh eksplisit. Thumbnail memakai foto cover yang sama; isian RSVP dan preferensi publik dijaga. 247 tes JS, 23 tes PHP / 823 assertions, typecheck/build lulus; inspeksi browser masih terhambat CDP. |
| 5 November 2026 - Mobile dan motion Roseraie | Panel kiri hanya nama, reader kanan responsif, profil mobile berselang, entrance lebih singkat, menu/press/feedback beranimasi, Reduced Motion dan hover sesuai perangkat. Review design/ui-ux-pro-max dan audit dua skill animasi dicatat; 244 tes JS, 23 tes PHP / 823 assertions, typecheck/build lulus. Screenshot masih gagal CDP. |
| 5 November 2026 - UX Roseraie | Komposisi desktop luas, pembuka taman/nama, profil berpasangan, acara dan RSVP responsif, tautan cepat Acara/Galeri/RSVP. 243 tes JS dan 23 tes PHP / 823 assertions, typecheck/build lulus; lint 0 FAIL / 2 WARN. Screenshot belum tersedia karena timeout CDP. |
| 5 November 2026 - Roseraie floral | Master ke-14 dengan taman mawar cat air orisinal, potret/galeri lokal, scroll dan galeri swipe; Warisan demo, admin/editor/publik/RSVP terintegrasi. 474 tes PHP / 5.501 assertions, 241 tes JS, typecheck/build/Pint lulus; screenshot QA terhambat CDP. |
| 5 November 2026 - Urutan footer preview | Penutup selalu ditempatkan terakhir setelah semua section premium. Regresi urutan diperiksa untuk 13 master, preview admin/katalog dan HTTP Warm Narrative. |
| 5 November 2026 - Perapian Warm Narrative | Album swipe tanpa tombol, profil mempelai dengan fallback foto/nama, swatch busana terbaca, rundown per acara, footer mengikuti konten dan copy penutup tersimpan. 453 tes PHP / 5.151 assertions, 220 tes JS, typecheck/build/Pint lulus; lint empat komponen tanpa temuan dan browser QA terhambat CDP. |
| 5 November 2026 - Scroll semua master | 13 master menjadi scroll dengan entrance animation; galeri swipe/drag bersama dan preview katalog/admin Warisan lengkap memakai simulasi RSVP. Hak paket pelanggan tetap disaring server. 452 tes PHP / 5.138 assertions, 213 tes JS, typecheck/build/Pint lulus; QA visual terhambat CDP. |
| 5 November 2026 - Lentera Xi scroll | Master adat merah/ivory/emas dengan lampion/plum dan gerbang bulan, label acara editable, pesan WhatsApp Warisan, RSVP radio, shared helper dan integrasi katalog/admin/editor/publikasi. 450 tes PHP, 207 tes JS, typecheck/build/Pint lulus; QA visual terhambat timeout CDP. |
| 5 November 2026 - Sage Amour scroll | Master ivory/eucalyptus dengan monogram, foto sobek dan agenda sage; peta resepsi terpisah, catatan tamu Warisan, audio shared dan integrasi katalog/admin/editor/publikasi/RSVP. 426 tes PHP, 187 tes JS, typecheck/build/Pint lulus; screenshot QA terhambat timeout CDP. |
| 5 November 2026 - Olive Vow scroll | Master elegan olive/ivory, foto dan daun orisinal lokal, audio bersama, agenda dan guest info opsional Warisan, reader shared serta integrasi katalog/admin/editor/publikasi/RSVP. 406 tes PHP, 170 tes JS, typecheck/build/Pint lulus; browser QA terhambat timeout CDP. |
| 5 November 2026 - Ivory Bloom scroll | Master minimalis ivory/taupe baru dengan reader scroll, menu jangkar, aset orisinal lokal, preview Warisan dan editor/RSVP Laravel. 390 tes PHP, 155 tes JS, typecheck/build/Pint lulus; browser QA masih terhambat GPU. |
| 5 November 2026 - Minimalis Burgundy | Master baru dan preview Warisan lengkap, bunga/media orisinal lokal, gift shipping, swatch busana, simulasi RSVP terpisah, registry/admin/editor/publikasi terintegrasi. 378 tes PHP, 143 tes JS, typecheck/build/Pint lulus; browser QA masih terhambat GPU. |
| 4 November 2026 - Modern Editorial | Master slideshow baru burgundy/ivory dengan aset lokal, kontrak/schema v1, preview katalog/admin/editor, galeri penuh, ID/EN dan RSVP Laravel. Detail implementasi dan batas QA pada panduan master. |
| 4 November 2026 - master ke resources | 690 file master/shared dipindahkan utuh ke resources/invitations; katalog, aset, compiler, impor bridge dan pengujian diperbarui. Metadata database tetap kompatibel. Folder monorepo lama tidak diperlukan saat hosting; 359 tes PHP dan 118 tes JS lulus. |
| 4 November 2026 - sampul katalog utuh | Tujuh sampul dirender statis dari komponen asli setiap master; proporsi 390:844, empat kolom desktop dan dua mobile, serta tinggi minimum halaman. Sampul tidak memuat React/script/musik dan tetap membuka preview asli. 358 tes PHP dan 117 tes JS lulus; batas screenshot/Vite dicatat. |
| 4 November 2026 - integrasi master Floral | Soft Bloom dan Pavilion Romance dipulihkan secara terbatas ke katalog, admin dan editor pelanggan. Master versi 1.0.0 menerima data edit, batas paket, publikasi dan RSVP Laravel; demo sumber tetap terpisah. Aset asli/CDN dipertahankan dan build mencakup tujuh master. |
| 4 November 2026 — review sumber Floral | Preview lokal terpisah Soft Bloom dan Pavilion Romance disiapkan dari komponen asli tanpa memulihkan katalog. Pengguna menyetujui CDN asli Pavilion dengan catatan saat dekorasi gagal dimuat. Seluruh 167 file sumber dan 31 aset salinan cocok checksum; 348 tes PHP, 106 tes JS aplikasi dan 33 tes Soft Bloom lulus. Batas akses lokal, RSVP contoh dan kebutuhan pembahasan integrasi/paket dicatat. |
| 4 November 2026 — semua preview aktif tanpa server Node | Warm Narrative, Prada Melati, Insang Kencana, Twilight Castle dan Noir Vow memakai bundle komponen asli langsung melalui Laravel. Hanya layanan web diperlukan; kelima preview/renderer merespons 200 saat port Node mati. Seratus aset lokal utuh, 344 tes PHP dan 104 tes JS aplikasi/build lulus. Batas CDN, pemeriksaan visual dan empat assertion spesifikasi Prada lama dicatat. |
| 4 November 2026 — preview Noir Vow tanpa proses Node | Pengelola/renderer berhenti sementara Laravel tetap hidup. Noir Vow kini menggunakan bundle produksi komponen asli yang dilayani Laravel, tanpa port 3105. Aset asli utuh, font eksternal tidak memblokir boot, keamanan bridge/RSVP dipertahankan. 338 tes PHP, 101 tes JS aplikasi dan 37 tes tema/typecheck/build lulus; HTTP/aset diverifikasi dengan Node mati. |
| 4 November 2026 — Noir Vow terintegrasi | Nama Noir Vow dipertahankan. Master v1.0.0 terhubung ke katalog, admin, editor/simpan/publikasi dan RSVP pelanggan; renderer 3105 masuk pengawasan runtime. Seluruh 31 aset asli utuh, sampul aktual ditambahkan, data editor/tanggal/Instagram/font/palet/hak paket disesuaikan. 336 tes PHP, 100 tes JS aplikasi dan 37 tes tema/typecheck lulus; preview browser/HTTP diverifikasi. |
| 4 November 2026 — preview Minimalist tanpa perubahan sumber | Noir Vow berjalan mandiri di port 3105 melalui `-CurrentSource`, memakai salinan runtime privat dan dependensi identik yang sudah tersedia. Sebanyak 79 file cocok dengan sumber, 29 aset lokal/MP3 merespons 200, 100 tes JS aplikasi dan 33 tes kontrak tema/typecheck lulus. Interaksi diperiksa lewat Chrome desktop/mobile; keterbatasan font/foto/musik eksternal serta RSVP demo dicatat. Template yang dihapus tidak didaftarkan kembali. |
| 4 November 2026 — penghapusan admin dihormati | Sinkronisasi sebelumnya memasukkan ulang desain workspace yang sudah dihapus. Penanda penghapusan kini disimpan secara transaksional dan dihormati sinkronisasi/seeder; tersedia pilihan `--theme` dan pemulihan eksplisit. Soft Bloom, Noir Vow dan Pavilion Romance dihapus kembali; Puspa serta Minimalis Interaktif disembunyikan karena masing-masing masih dipakai satu undangan. Sinkronisasi ulang tidak menambah desain; 332 tes PHP penuh serta pemeriksaan terfokus/HTTP lulus. |
| 4 November 2026 — master Dongeng / Twilight Castle | Twilight dihubungkan sebagai master v1.0.0 ke katalog, editor/publikasi pelanggan, RSVP, preview admin dan pengelola runtime port 3104. Aset dan resolver CDN asli dijaga checksum; font default, gerbang dan galeri sumber dipertahankan. Gambar CDN belum dapat dijangkau dan tidak memiliki salinan lokal; tidak dibuat penggantinya. 327 tes PHP / 2.624 assertion, 99 tes JS aplikasi dan 7 tes render master lulus; typecheck/build produksi berhasil. |
| 4 November 2026 — master Insang Kencana | Tema sumber diubah menjadi master slideshow v1.0.0 dan dihubungkan ke katalog, preview admin, editor/simpan/publikasi pelanggan, RSVP dan pengelola runtime port 3103. Aset lokal dipertahankan; judul/salam/penutup, profil/Instagram, galeri lightbox, tanggal kosong, palet/font dan animasi diperbaiki. 323 tes PHP / 2.575 assertion, 97 tes JS aplikasi, 7 tes render dan 33 tes kontrak Insang lulus; typecheck dan build produksi berhasil. Batas inspeksi visual serta penggunaan font lokal dicatat. |
| 4 November 2026 — pengelola runtime terpadu | Satu launcher latar belakang mengawasi Laravel dan renderer lokal; tersedia status/stop, pemeriksaan identitas layanan, restart dengan jeda/batas percobaan, perlindungan proses eksternal, dan pembersihan turunan melalui Windows Job Objects. Pemulihan Prada diuji dengan penghentian proses nyata. Kedua preview terintegrasi memakai Webpack; 319 tes PHP / 2.530 assertion dan 96 tes JavaScript lulus. Terminal launcher biasa boleh ditutup; setelah reboot perlu dijalankan lagi. |
| 4 November 2026 — pemulihan awal preview Prada Melati | Halaman Laravel aktif, tetapi proses renderer port 3102 berhenti dan koneksinya ditolak. Renderer dinyalakan kembali melalui launcher terintegrasi Webpack; preview dan CSS diperiksa melalui HTTP. Ketergantungan pada terminal renderer pada tahap ini kemudian ditangani pengelola runtime terpadu di atas. |
| 3 November 2026 — visibilitas teks Prada Melati | Opacity bawaan anak `.scene-reveal` diperbaiki agar konten tidak bergantung pada controller gulir lama. Tes regresi CSS mereproduksi kegagalan sebelum perbaikan; sembilan tes template dan build produksi lulus sesudahnya. Runtime terintegrasi memakai Webpack. Katalog dan renderer embedded merespons 200; stylesheet HTTP tidak lagi memiliki aturan opacity nol pada konten. |
| 3 November 2026 — audit aset dan editor Prada Melati | Tiga pembatas 404 dilengkapi; seluruh 34 ornamen lokal diverifikasi HTTP. Salam/penutup menjadi isian pelanggan dengan alur preview–simpan–terbit; pilihan slide dan penanda potret kosong ditambahkan. 314 tes PHP / 2.513 assertion, 84 tes JavaScript, 8 tes render React, typecheck, Pint, dan build produksi lulus. Batas aset asli serta inspeksi browser dicatat. |
| 3 November 2026 — master slideshow Prada Melati | Blueprint ditinjau; manifest v1, mesin slideshow bersama, bridge Laravel, galeri interaktif, kit SVG pengganti lokal, dan runtime NPM privat ditambahkan. Katalog/admin/editor memakai konfigurasi dan hak paket yang sama. Rincian implementasi serta batas aset, versi, MySQL lokal, dan hosting dicatat di bagian master slideshow. |
| 3 November 2026 — editor profil dan tampilan | Editor Framed Sheet dengan dua profil, unggahan potret terpisah dari galeri, Instagram @username yang terhubung ke profil, registry palet/font sesuai paket, dan notifikasi 5 detik. Thumbnail lokal, penggantian file potret yang aman, pemulihan nilai saat gagal, serta galeri Warm Narrative yang mengikuti kuota paket ditambahkan. Server lokal disiapkan untuk POST 150 MB / 24 file. 312 tes PHP / 2.470 assertion, 78 tes JavaScript, 5 tes render React, typecheck, Pint, dan lint taste-skill lulus; belum ada verifikasi screenshot baru. |
| 3 November 2026 — komponen video, rundown, dan turut mengundang | Blok generik Warm Narrative diganti komponen berbentuk bingkai Sakura dengan tekstur, tipografi, parallax, dan kelopak. Video memakai bingkai landscape dan kontrol; section tambahan mengikuti hak snapshot pesanan. Pemindaian Tailwind dibatasi ke sumber tampilan untuk mengatasi CSS invalid/HTTP 500. Verifikasi terfokus: 9 tes PHP / 133 assertion, 21 tes JavaScript, 4 tes render React, typecheck, Pint, dan HTTP 200. |
| 3 November 2026 — presisi undangan dan animasi Warisan | Sepuluh section Warm Narrative mengikuti lebar kolom; panel preview memakai proporsi ponsel. Pilihan animasi mengikuti perangkat/aktif/mati konsisten sebelum dan sesudah simpan, dengan pengaturan bersama untuk Framer, parallax, dan kelopak; tersedia kelopak cadangan jika CDN gagal. 302 tes PHP / 2.373 assertion, 69 tes JavaScript aplikasi, dan typecheck runtime lulus. |
| 3 November 2026 — perbaikan simpan media | Batas server lokal diselaraskan menjadi POST 140 MB / 24 file; editor memeriksa unggahan sebelum kirim dengan feedback dekat Simpan; respons 413 HTML/JSON diperjelas. Foto mempelai/cerita/galeri kosong tidak menghasilkan src kosong; Reduced Motion dipertahankan. 301 tes PHP / 2.321 assertion, 66 tes JavaScript aplikasi, dan typecheck Warm Narrative lulus. Batas baru memerlukan restart server Laravel; build Vite belum tersedia pada lingkungan root. |
| 29 Oktober 2026 | Fondasi katalog, akun, checkout/snapshot, undangan, editor, RSVP, admin, dan integrasi pembayaran disiapkan. |
| 30 Oktober 2026 | Database aplikasi dipindahkan dari instance proyek port 3307 ke MySQL Laragon port 3306; admin dan halaman publik disederhanakan, dengan font/aset lokal. |
| 31 Oktober 2026 — status implementasi | Katalog grid 4/2, editor pelanggan per bagian, penggantian hero admin, autentikasi pelanggan/admin yang terpisah, QR pembayaran demo, dan verifikasi pelanggan oleh admin tersedia. |
| 31 Oktober 2026 — audit sistem | QR yang hilang setelah timeout dapat dipulihkan saat sinkronisasi; kedaluwarsa memakai DATETIME; unggahan musik dibersihkan jika pencatatan gagal; email berbentuk array ditolak sebagai validasi; cabang autentikasi mustahil, CSS lama, halaman welcome, serta ilustrasi hero usang dihapus; tes regresi dan README diperbarui. |
| 31 Oktober 2026 — penguatan keamanan | Panduan security.md ditinjau: CSP/header, HTTPS/cookie produksi, sesi password dan timeout admin, rate limit akun/IP/unggahan, validasi ID dan tautan, isolasi path media, larangan bypass pembayaran produksi, audit log, dan notifikasi password diterapkan. Debug lokal dimatikan, log dirotasi, email dummy tidak dicatat. 206 tes PHP dan 35 tes JavaScript lulus; kebutuhan infrastruktur dan audit dependensi yang belum selesai dicatat terpisah. |
| 2 November 2026 — desain undangan admin | Daftar thumbnail dengan pencarian/filter dan tambah/edit terpisah; impor ZIP Rimba dengan contoh unduhan, pratinjau sebelum penayangan, penyimpanan privat dan validasi arsip/HTML/CSS. Template impor terhubung ke katalog, dashboard dan data undangan pelanggan; hak paket dipertahankan. Migrasi metadata diterapkan lokal. 225 tes PHP / 1.686 assertion dan 35 tes JavaScript lulus; screenshot browser terhambat runtime GPU/DevTools. |
| 2 November 2026 — review form impor | Screenshot admin ditinjau: notifikasi ganda dihapus dari editor, feedback berada dekat kolom, lebar form dibatasi dan diratakan dengan area kerja, struktur ZIP wajib ditampilkan, pemilih file memakai label Indonesia serta nama/ukuran file. Pesan ZIP menjelaskan penyebab dan pemulihan; panduan responsif disesuaikan. Seluruh 234 tes PHP / 1.744 assertion dan 38 tes JavaScript lulus; screenshot hasil belum tersedia karena timeout DevTools. |
| 2 November 2026 — impor tampilan WordPress | Format ekspor HTML WordPress dengan anotasi data, konversi jalur aset lokal/CSS ke paket Rimba, source metadata, contoh ZIP yang dapat diunduh admin, serta petunjuk konversi sumber PHP ditambahkan. Sampul terhubung ke dashboard, pratinjau, pelanggan dan ketentuan paket yang sama. 240 tes PHP / 1.814 assertion dan 38 tes JavaScript lulus; kompatibilitas template nyata menunggu file sumber. |
| 2 November 2026 — Minimalis Interaktif | ZIP undangan pengguna ditinjau, sampul/gaya diadaptasi ke format Rimba dengan font lokal dan thumbnail, lalu desain diaktifkan pada katalog MySQL lokal. Data/form mengikuti backend dan paket Rimba; sumber asli dicadangkan. 242 tes PHP / 1.861 assertion dan 38 tes JavaScript lulus; fitur prototipe yang belum dipindahkan serta kendala screenshot dicatat. |
| 2 November 2026 — template dan hak edit | Tampilan template bawaan responsif, foto pertama pelanggan sebagai sampul, gambar contoh pilihan template, dan panel hak edit paket ditambahkan. Konten premium lama disaring saat render sesuai snapshot; nama tamu/pasangan di-escape. Pengujian tahap ini: 231 tes PHP dan 20 tes JavaScript lulus. |
| 2 November 2026 — hapus desain admin | Konfirmasi hapus tersedia pada daftar dan halaman edit untuk desain bawaan/impor yang tidak digunakan. Referensi undangan diperiksa dalam transaksi; akses admin, pemakaian direktori bersama, dan perlindungan berkas pelanggan diuji. Pemeriksaan terkait: 94 tes PHP dan 4 tes antarmuka admin lulus. |
| 2 November 2026 — adaptasi acuan SaaS dan preview langsung | Dokumen contoh SaaS ditinjau dengan Laravel/Blade, paket Kenangan/Kisah/Warisan, dan snapshot pesanan tetap menjadi acuan. Preview teks sementara serta percobaan nama tamu ditambahkan tanpa autosave; media baru tetap memerlukan simpan. Seluruh 270 tes PHP / 2.008 assertion dan 44 tes JavaScript lulus; interaksi browser pada 1440/390 px berhasil menggunakan respons HTTP uji terisolasi. |

Untuk perubahan berikutnya, perbarui bagian fitur/alur/konfigurasi yang terdampak dan tambahkan baris bertanggal pada catatan ini, disertai hasil pengujian serta batasannya. Jangan mencatat kredensial atau menyebut fitur yang belum diimplementasikan sebagai selesai.

Pembaruan **13 November 2026 - Celeste Amour**: master Floral/Warisan memakai cover amplop dengan penerima, segel, nama dan tanggal pada satu sumbu tengah. Enam aset baru di `resources/invitations/themes/floral/celeste-amour/public/images/refresh-v2/` memisahkan taman, clematis, mawar, zaitun, kupu-kupu dan cherub; prompt serta checksum dicatat di `assets.manifest.json`. Hero berlapis, surat sambutan, tiket resepsi, kisah per bab, palet kain, kartu tanda kasih, formulir RSVP, panduan tamu dan footer diperbarui. Garis rundown tergambar utuh dalam 2,8 detik. Animasi tampil sekali, mengikuti Reduced Motion dan dapat dijeda; hak paket serta data pelanggan tetap memakai kontrak Laravel yang sama. Build: `node resources/js/build/build-renderers.mjs celeste-amour`; pemeriksaan sumber: `node resources/invitations/themes/floral/celeste-amour/typecheck.mjs`, `node --test tests/celeste-amour-renderer.test.mjs tests/react-invitation-bridge.test.mjs`, dan `php artisan test --compact tests/Feature/CelesteAmourIntegrationTest.php`.
