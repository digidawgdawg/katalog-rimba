# Laporan Sementara Keamanan Pra-Launching — Rimba

> Catatan perubahan setelah audit: pada 25 November 2026 pemilik meminta langkah autentikator/OTP admin dihapus. Login aktif memakai email dan kata sandi dengan guard admin, pembatasan percobaan, pemeriksaan sesi dan timeout. Pernyataan MFA dalam laporan ini merekam keadaan saat audit; ketentuan MFA tersebut tidak menggambarkan konfigurasi aktif setelah perubahan ini.

Tanggal: **25 November 2026**. Lingkup: aplikasi aktif **`katalog_rimba`**, berdasarkan [panduan pengguna](<../../../cek keamanan pra launching.md>). Pengguna mengonfirmasi bahwa website **masih lokal**. Tidak dilakukan pemeriksaan terhadap domain publik.

**Status setelah perbaikan:** pengguna mengonfirmasi proses lain telah selesai, kemudian meminta temuan diperbaiki. Patch pendaftaran/Midtrans dari proses tersebut dipertahankan dan diuji bersama perbaikan MFA admin, importer WordPress, mutasi GET dan fixture tes. Suite penerimaan keamanan akhir (30 kelas): **328/328 tes PHP lulus, 2.477 assertion**. Pemeriksaan 228 berkas sumber terkait tidak menemukan perubahan selama checkpoint akhir pengujian. Build produksi, 24 tes JavaScript, delapan tampilan browser dan health SDK juga lulus. Bukti awal tetap disimpan sebagai riwayat; hasil akhir dibedakan di bawah.

## 1. Ringkasan untuk pemilik produk dan klien

**Keputusan menurut klasifikasi panduan: BOLEH LAUNCHING DENGAN CATATAN — bersyarat; belum merupakan persetujuan deployment.** Temuan kode T1–T6 sudah ditangani dan suite keamanan lokal lulus. Admin kini wajib memakai autentikator/kode pemulihan, respons pendaftaran disamakan, secret webhook terpisah didukung, impor WordPress diperbaiki dan GET pesanan tidak menulis rekening. Audit advisory belum berhasil karena koneksi registry; hosting, backup/restore, pemantauan, email nyata dan proses privasi masih harus dibuktikan sebelum layanan dibuka untuk umum.

Rekap inti setelah perbaikan: **18 LULUS · 1 GAGAL · 8 PERLU DICEK · 0 TIDAK BERLAKU = 27**. **Tujuh kriteria tambahan aktif**; X7 dan X8 tidak aktif. LULUS adalah hasil dalam lingkup lokal, bukan jaminan konfigurasi produksi.

Suite luas masih menyisakan **12 kasus tampilan/aset/fixture** di luar perbaikan keamanan. Satu kekurangan indikator proses pembayaran dan satu assertion Google disabled sudah diperbaiki serta diuji ulang. Lihat T7; hasil seluruh proyek belum hijau.

### Bahan dan bukti yang diperiksa

- Peninjauan kode/bagian yang relevan: `bootstrap/app.php`; `routes/web.php`, `routes/api.php`; `AppServiceProvider`; controller autentikasi pelanggan, admin dan Google; `BetterAuthService`, `BetterAuthStore`, worker/hasher privat; middleware sesi, admin dan security headers; policy undangan/pesanan; controller serta request checkout, editor, pembayaran dan API undangan; `MidtransGateway`, `ManualTransferPayments`, `DemoPayments`; `PrivateFilePath`, `PhotoMetadata`, `RsvpVisitor`; `TemplatePackage`, `MasterTemplatePackage`, `WordPressTemplateConverter`, `ImportedTemplateRenderer`, `TemplateAssetController`; model pengguna/undangan; konfigurasi aplikasi, autentikasi, sesi, CORS, filesystem, logging dan Rimba; view editor/dashboard; manifest dependensi, lockfile, `.gitignore`, `phpunit.xml`, `.htaccess`, `.user.ini` dan `robots.txt`.
- Pemindaian otomatis **2.553 berkas teks** pada sumber, konfigurasi, pengujian, dokumentasi dan hasil build publik. Pola token/kunci serta salinan nilai kunci lokal diperiksa oleh proses lokal; nilainya tidak dicetak. Daftar berkas sensitif dalam indeks Git juga diperiksa.
- **238 tes PHP awal** pada 19 kelas terkait keamanan, autentikasi, pembayaran, privasi foto, API dan impor; **8 tes JavaScript proxy RSVP** lulus; **3 probe diagnostik awal** mengonfirmasi perilaku yang menjadi temuan; **2 probe penerimaan terbaru** memeriksa patch pendaftaran/Midtrans; **12 pemeriksaan HTTP lokal** mengumpulkan metadata respons saja. Pemeriksaan SDK Better Auth dan penyimpanan sesinya berhasil.
- Laporan 24 November digunakan sebagai bahan historis; temuan diperiksa ulang terhadap kode sekarang. Tidak ada klaim bahwa masalah yang ditemukan baru diperkenalkan dalam sesi ini.
- Dokumentasi primer yang diperiksa: [deployment Laravel 13](https://laravel.com/framework/docs/13.x/deployment), [Access Keys Midtrans](https://docs.midtrans.com/docs/access-keys), [Composer audit](https://getcomposer.org/doc/03-cli.md#audit), [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/).

Bahan yang belum tersedia: domain/hosting produksi, konfigurasi server/proxy/TLS, izin database aktual, bukti backup dan restore, penanggung jawab serta alert pemantauan, kebijakan privasi final dan proses penghapusan, riwayat Git remote/clone lain, akses konfigurasi merchant Midtrans dan OAuth Client Google, serta hasil audit advisory yang berhasil.

**Pemeriksaan darurat:** tidak ditemukan kecocokan pola kunci atau salinan kunci lokal dalam cakupan scan, dan tidak ada file sensitif yang ditemukan dalam indeks Git. Tidak ada indikasi insiden yang dilaporkan pengguna. Ini tidak membuktikan bahwa seluruh riwayat, arsip, layanan eksternal atau komputer bebas dari kebocoran.

## 2. Profil aplikasi dan asumsi

| Aspek | Bukti saat audit |
|---|---|
| Produk | SaaS undangan digital dengan akun pelanggan/admin, pesanan, pembayaran, unggahan, publikasi undangan dan RSVP |
| Status | Masih lokal — konfirmasi pengguna; domain produksi/staging `[...]` |
| Stack aktif | PHP **8.4.15**, Laravel **13.39.0**, Blade/Vite, Node **24.11.1**, Better Auth **1.7.27** |
| Database bisnis | MySQL pada host loopback; password terkonfigurasi dan username bukan `root`. Izin efektif, backup serta enkripsi volume belum diperiksa |
| Database autentikasi | SQLite privat Better Auth di `storage/app/private/better-auth/`; identitas bisnis tetap pada pengguna Laravel |
| Sesi | Penyimpanan database, masa sesi Laravel 120 menit; cookie autentikasi HttpOnly dan SameSite Lax. `Secure=false` pada HTTP lokal merupakan konfigurasi pengembangan; produksi harus HTTPS dan Secure |
| Login | Email/password melalui Better Auth untuk pelanggan; guard admin terpisah dengan TOTP dan kode pemulihan wajib. Google belum aktif dan kredensial belum diisi |
| Pembayaran | Metode efektif **transfer manual**, pembayaran aktif. Flag demo lokal aktif; fungsi demo dibatasi lingkungan local/testing. Server Key Midtrans belum diisi, mode provider bukan produksi |
| Email | `MAIL_MAILER=array`; belum mengirim verifikasi/pemulihan kepada penerima nyata |
| Debug dan log | Debug efektif **false**, cache database; log harian lokal dengan **14 file** maksimum terkonfigurasi. Alert dan penyimpanan log terpisah belum dibuktikan |
| Data pribadi | Nama/email akun, WhatsApp pemesan, nama/foto/acara pasangan, data rekening opsional, bukti transfer serta nama/ucapan tamu |
| Pengembangan AI | Ada bantuan AI berdasarkan pekerjaan dalam percakapan; tidak ditemukan fitur LLM operasional pada alur aplikasi yang diperiksa |
| Hosting, perkiraan pengguna, petugas keamanan | `[...]` |

Pengujian PHP memakai **`APP_ENV=testing` dan SQLite `:memory:`**; pemeriksaan ini ditegaskan dalam probe diagnostik. Pengiriman email/provider dipalsukan dalam tes. Server HTTP pemeriksaan memakai document root `public/` dan driver sesi/cache array, sehingga tidak menjalankan transaksi pelanggan atau membuat sesi database pelanggan. Tidak ada pembayaran nyata, pengiriman pesan eksternal, rotasi kunci atau perubahan data bisnis yang dilakukan.

Folder `Rimba` berisi referensi UI Next.js, sedangkan `ECC`, alat agen, HP-Mirroring dan arsip di folder induk bukan paket runtime Laravel yang dinilai di sini. Tidak dinyatakan bahwa proyek-proyek tersebut siap dipublikasikan.

### Alur data yang ditinjau

| Data | Alur dan pembatasan |
|---|---|
| Password/sesi | Input tervalidasi → worker privat Better Auth → hasher Laravel; cookie SDK dibungkus cookie terenkripsi Laravel. Sesi diperiksa terhadap pemilik, masa berlaku dan fingerprint password |
| Pesanan/pembayaran | Harga dan paket diambil dari server; bukti transfer berada di storage privat; pembacaan bukti memeriksa pemilik/admin dan hubungan konfirmasinya |
| Foto | Upload tervalidasi → storage privat → pemeriksaan akses/path → salinan tampilan dengan metadata pribadi dibersihkan; publikasi mengikuti status undangan |
| Undangan/RSVP | Pemilik mengedit data dalam batas paket; payload publik disaring; pesan tamu divalidasi dan dibatasi lajunya; konteks proxy menggunakan tanda tangan server |

## 3. Checklist

Dasar bukti: **KODE**, **KONFIG**, dan **UJI-LOKAL**. UJI-LOKAL mencakup fixture serta simulasi konfigurasi produksi; bukan UJI-STAGING/UJI-PRODUKSI. Untuk kontrol runtime, hasil lokal belum memastikan perilaku hosting yang sebenarnya. Risiko pada PERLU DICEK adalah penilaian kesenjangan verifikasi, bukan bukti eksploitasi.

### 3a. 27 kriteria inti

| No | Kriteria | Status | Dasar bukti | Risiko | Bukti / alasan |
|---|---|---|---|---|---|
| 1 | Autentikasi yang benar | LULUS | KODE, UJI-LOKAL akhir | — | Respons pendaftaran lama/baru/admin sama, tanpa sesi otomatis; rollback kegagalan SDK, login/reset pelanggan dan pemisahan sesi diuji. Patch proses lain sudah masuk dalam suite lengkap. |
| 2 | Kunci API tersembunyi | LULUS | KODE, KONFIG, scan lokal | — | Nol kecocokan pola/salinan kunci pada 2.553 berkas; tidak ada berkas rahasia dalam indeks Git yang terdeteksi. Batas scan dijelaskan pada bagian 8. |
| 3 | Database aman | PERLU DICEK | KONFIG, KODE | Sedang bersyarat — O1 | MySQL loopback dan akun bukan root; ORM serta storage SDK privat tersedia. Grant, firewall produksi, backup dan restore belum dibuktikan. |
| 4 | HTTPS diwajibkan | PERLU DICEK | KODE, UJI-LOKAL simulasi | Sedang bersyarat — O1 | Redirect kanonis dan HSTS diuji dalam simulasi produksi. Website lokal memakai HTTP; sertifikat, proxy dan pembaruan sertifikat hosting belum ada bukti. |
| 5 | Hash password | LULUS | KODE, KONFIG, UJI-LOKAL | — | Cast hashed, hasher Laravel, bcrypt 12 pada konfigurasi lokal efektif; reset dan login hash lama diuji. Hash SHA-256 sesi hanya fingerprint, bukan pengganti hash password. |
| 6 | Validasi server | LULUS | KODE, UJI-LOKAL | — | Request checkout/editor/upload memakai aturan tipe, panjang, daftar field dan kepemilikan; `User` hanya menerima name/email/password secara mass assignment. |
| 7 | Perlindungan XSS | LULUS | KODE, UJI-LOKAL | — | Blade escape, JSON dengan flag HEX, sanitizer cover dan pengujian teks pelanggan/tamu. XSS berarti input berubah menjadi skrip browser; jalur uji menolaknya. |
| 8 | Log dan pemantauan | PERLU DICEK | KODE, KONFIG, UJI-LOKAL | Sedang bersyarat — O2 | Log event auth menyimpan guard/ID; retensi log harian 14 file. Alert, petugas, pengiriman log terpisah dan latihan respons belum terbukti. |
| 9 | Rute admin terkunci | LULUS | KODE, UJI-LOKAL akhir | — | Password saja belum memberi akses; TOTP/recovery wajib pada seluruh rute termasuk feed. Enkripsi, expiry, replay, kode pemulihan sekali pakai, pencabutan akses serta limiter akun lintas IP diuji. Penyiapan pemilik diperlukan saat login pertama. |
| 10 | Kueri berparameter | LULUS | KODE, UJI-LOKAL | — | Eloquent/query builder dan PDO prepared statements; tidak ditemukan pemakaian raw query dari input pengguna dalam pencarian pada `app/`. |
| 11 | Variabel lingkungan | LULUS | KONFIG, scan lokal | — | `.env` diabaikan Git; `.env.example` tanpa salinan kunci lokal; secrets tidak ditemukan pada build publik yang dipindai. Nilai konfigurasi sensitif tidak dicetak. |
| 12 | Pembatasan permintaan | LULUS — produksi belum diuji | KODE, UJI-LOKAL | — | Limiter login pelanggan/admin lintas IP, registrasi, reset, email, OTP, upload, API dan RSVP diuji. Infrastruktur cache dan proxy hosting tetap perlu verifikasi. |
| 13 | CORS dibatasi | LULUS — produksi belum diuji | KONFIG, UJI-LOKAL | — | Origin didaftar dan credentials false. Preflight origin asing tidak mendapat origin asing atau wildcard; header origin lokal tetap tidak memberi browser asing hak membaca respons. |
| 14 | Header keamanan | LULUS — produksi belum diuji | KODE, UJI-LOKAL | — | CSP nonce untuk script, nosniff, frame restriction, referrer dan permissions policy hadir pada respons aplikasi. `style-src` masih mengizinkan inline untuk gaya template; script tidak diberi `unsafe-inline`/`unsafe-eval`. Hosting perlu memeriksa aset statis dan error server juga. |
| 15 | Cookie sesi aman | LULUS — produksi belum diuji | KODE, KONFIG, UJI-LOKAL | — | Cookie sesi HttpOnly/Lax, regenerasi login, pencabutan sesi SDK dan pemulihan remember me diuji. Secure dipaksa pada produksi. Cookie XSRF-TOKEN yang dapat dibaca JS bukan cookie autentikasi. |
| 16 | CSRF / mutasi GET | LULUS | KODE, UJI-LOKAL akhir | — | GET pesanan lama tidak menulis atau menampilkan rekening yang belum dikunci. POST eksplisit ber-CSRF dan cek pemilik membekukan snapshot sekali; bukti transfer tidak diterima sebelum snapshot siap. Tantangan MFA tanpa CSRF ditolak. |
| 17 | Reset kedaluwarsa/sekali pakai | LULUS | KODE, KONFIG, UJI-LOKAL | — | Broker pelanggan, expiry 60 menit, token sekali pakai, respons generik dan penolakan sesi lama sesudah password berubah diuji. |
| 18 | Upload dibatasi | LULUS | KODE, UJI-LOKAL | — | Isi/ekstensi/ukuran/dimensi dibatasi; file sensitif privat; path terikat direktori pemilik; metadata foto dibersihkan. Batas server hosting tetap O1. |
| 19 | Harga/pembayaran | LULUS — provider nyata belum diuji | KODE, UJI-LOKAL akhir, dokumentasi primer | — | Harga/snapshot server, approval manual dan idempotensi diuji. Secret notifikasi berbeda dari Server Key diterima; yang salah ditolak dan status tetap diverifikasi dari API. Sandbox merchant nyata diperlukan sebelum aktivasi Midtrans. |
| 20 | Debug produksi mati | LULUS — produksi belum diuji | KODE, KONFIG, UJI-LOKAL | — | Debug lokal efektif false; konfigurasi/middleware produksi mematikannya. Tes error generik lulus; tidak ditemukan file `.map` pada pencarian webroot. |
| 21 | Advisory dependensi | PERLU DICEK | Lockfile, percobaan alat akhir | Sedang bersyarat — O3 | npm audit dan Composer audit --locked kembali gagal koneksi registry. Cache Composer diarahkan ke workspace; kegagalan tetap terjadi pada akses jaringan. Tidak disimpulkan bersih atau rentan. |
| 22 | Paket tak terpakai | LULUS dalam lingkup skrip proyek | Manifest, lockfile, pencarian, build | — | concurrently tidak dirujuk oleh skrip aplikasi/Composer/Vite; deklarasi dev dan lockfile dibersihkan menggunakan npm uninstall --package-lock-only --ignore-scripts --offline. Build Vite/runtime privat lulus; tidak dilakukan uninstall fisik cache node_modules. |
| 23 | File terekspos | PERLU DICEK | KODE, KONFIG, UJI-LOKAL | Sedang bersyarat — O1 | `.env`, `.git/config`, composer dan runtime auth tidak terbuka pada root uji `public/`. `.user.ini` terbaca pada server lokal; berisi batas upload, tanpa kunci. Aturan dotfile/server produksi belum diuji. |
| 24 | Riwayat Git | PERLU DICEK | Pemeriksaan Git lokal | Sedang bersyarat — O3 | Repository memiliki 0 commit; indeks dipindai tetapi tidak ada riwayat lokal untuk dinilai. Gitleaks tidak tersedia; remote/clone lain belum diberikan. |
| 25 | Rotasi kunci terkompromi | PERLU DICEK | Scan terbatas, dokumentasi | Sedang bersyarat — O3 | Tidak ada kunci terkompromi yang terkonfirmasi dalam lingkup ini. Inventaris, pemilik dan prosedur insiden/rotasi lengkap belum tersedia. Tidak ada alasan berbukti untuk merotasi kunci sekarang. |
| 26 | Review menyeluruh | PERLU DICEK sebelum produksi | KODE, UJI-LOKAL akhir | Sedang bersyarat — O1–O4 | Review auth, otorisasi, pembayaran, importer dan seluruh suite lokal selesai. Bukti hosting, advisory, restore, alert dan proses privasi tetap belum tersedia. |
| 27 | Uji dan laporan | GAGAL terbatas pada suite UI luas | UJI-LOKAL akhir, laporan | Rendah — T7 | Suite keamanan akhir 328/328 lulus, 2.477 assertion; 24 tes JS, 8 tampilan browser dan build lulus. Suite seluruh proyek 1205/1219 lulus sebelum dua koreksi terarah; 12 kasus tampilan/aset/fixture masih terbuka. |

### 3b. Kriteria tambahan

| Kode | Kriteria | Status | Dasar bukti | Risiko | Bukti / alasan |
|---|---|---|---|---|---|
| X1 | Akses antar-pengguna | LULUS | KODE, UJI-LOKAL | — | Policy pemilik, route guard dan pemeriksaan file/order/confirmation diuji. IDOR berarti mengganti ID agar bisa membaca/mengubah data orang lain; kasus lintas pemilik yang diuji ditolak. |
| X2 | Injeksi/path/SSRF/redirect | LULUS | KODE, UJI-LOKAL | — | Path privat dan ZIP dibatasi; proses memakai array argumen dengan data privat melalui stdin; URL provider tetap dan link pelanggan diizinkan per host. SSRF berarti memaksa server mengambil alamat yang tidak semestinya. |
| X3 | Infrastruktur/cloud | PERLU DICEK | KODE/KONFIG lokal | Sedang bersyarat — O1/O2 | Hosting masih `[...]`; firewall, izin cloud, DNS email dan cadangan produksi belum dinilai. Aktif sebagai prasyarat deployment. |
| X4 | CI/CD/rantai pasok | PERLU DICEK | Manifest/lockfile/build | Sedang bersyarat — O3 | Lockfile dan build privat auth tersedia. Hak deploy, pipeline, verifikasi paket/skrip instalasi serta advisory belum lengkap. |
| X5 | OAuth/SSO Google | PERLU DICEK sebelum aktivasi | KODE, UJI-LOKAL | Sedang bersyarat — O4 | State sekali pakai, PKCE, TTL 10 menit, profil terverifikasi dan penolakan pengaitan email otomatis tersedia; plugin SDK privat. Client belum disiapkan dan login Google nyata belum diuji. |
| X6 | Privasi/data pribadi | PERLU DICEK | KODE, dokumentasi yang tersedia | Sedang bersyarat — O4 | Pembatasan foto/bukti dan penyaringan payload ada. Kebijakan final, masa simpan, kontak permintaan hak pengguna dan proses penghapusan/backup belum diverifikasi. |
| X9 | Pola kode dibantu AI | PERLU DICEK | KODE, UJI-LOKAL akhir | Sedang bersyarat — O3/T7 | Gerbang keamanan lulus; advisory belum tersedia dan suite UI luas masih memiliki temuan yang perlu ditinjau. |

Tidak diaktifkan: **X7**, karena tidak ditemukan fitur AI/LLM operasional pada aplikasi yang diperiksa; **X8**, karena produk yang dinilai adalah website, bukan paket Android/iOS. Penggunaan AI dalam pengembangan dan tampilan ponsel tidak mengaktifkan kedua kategori itu.

## 4. Temuan dan perbaikan

Penilaian awal menggunakan matriks panduan; risiko di bawah menjelaskan masalah sebelum perbaikan. Pengguna kemudian meminta perbaikan dan mengonfirmasi proses lain selesai. T1–T6 ditutup pada kode yang diuji; patch T2/T3 dipertahankan dari proses lain. Pemilik pekerjaan operasional masih `[...]`.

### T1. Admin belum memiliki verifikasi dua langkah — #9, risiko awal Sedang; DITUTUP

- **Masalah/bukti awal:** `AdminAuthController.php:24` membuat sesi setelah password dan verifikasi email tanpa tantangan tambahan. `AppServiceProvider.php` membatasi per email/IP dan per IP, tanpa batas global per akun admin lintas IP. `EnsureAdminAuthenticated` sudah memeriksa role/verifikasi/idle timeout.
- **Kenapa penting:** password admin yang berhasil dicuri belum ditahan faktor kedua; akun tersebut dapat mengakses pengelolaan pelanggan dan persetujuan pembayaran.
- **Penilaian:** kemungkinan **Rendah** (memerlukan kredensial atau akses tambahan) × dampak **Tinggi** = **Sedang**.
- **Perbaikan selesai:** TOTP enam angka dan delapan kode pemulihan acak wajib sebelum sesi admin aktif. Seed/list hash dienkripsi; counter/recovery dikonsumsi di bawah row lock. Middleware memeriksa proof yang terikat password dan seed terkini, termasuk feed baca tanpa memperpanjang sesi. Limiter global per akun dan per IP diterapkan. Penyiapan browser lokal tersedia; produksi tanpa provisi terminal privat ditolak. [Panduan MFA](../admin-mfa.md) mencakup penyiapan/pemulihan.
- **Verifikasi akhir:** tes HTTP password/OTP, kode salah/expired/replay, recovery sekali pakai, pergantian password/role, expiry, regenerasi sesi, pemisahan pelanggan, CSRF, runtime gagal, provisi produksi dan feed tanpa MFA lulus. Migrasi nullable sudah diterapkan lokal; akun nyata tidak didaftarkan ke autentikator oleh agen.
- **Status:** kode dan tes selesai. Pemilik akun perlu menyiapkan autentikator dan menyimpan kode pemulihan; pemilik operasional `[...]`.

### T2. Respons pendaftaran mengungkap keberadaan email — #1, risiko awal Sedang; ditutup pada suite akhir

- **Masalah/bukti awal:** controller menggunakan `unique:users`. Probe awal menghasilkan validasi email 422 untuk alamat fixture yang sudah ada, sedangkan alamat baru menerbitkan sesi dan diarahkan ke verifikasi. Itu adalah kode sebelum patch paralel.
- **Kenapa penting:** seseorang dapat menguji apakah suatu alamat mempunyai akun Rimba. Pembatasan laju mengurangi volume tetapi perbedaan respons tetap ada.
- **Penilaian:** kemungkinan **Tinggi** (form publik) × dampak **Rendah** (informasi keberadaan akun) = **Sedang**.
- **Patch yang terlihat:** controller mengarahkan kedua kasus ke login dengan status yang sama, tanpa login otomatis. `BetterAuthService::register()` mencabut sesi SDK sementara; jalur baru tetap membuat akun dan memicu verifikasi. Penanganan race indeks unik serta timebox ditambahkan oleh proses lain.
- **Verifikasi akhir:** alamat fixture lama/baru/admin mendapat redirect/status sama, tidak mendapat sesi pelanggan atau cookie SDK. Akun lama tidak berubah, verifikasi dikirim hanya untuk akun baru; kegagalan pencabutan tiket menyebabkan rollback. AuditRemediationTest dan suite keamanan akhir lulus. Email nyata dan pengukuran timing statistik belum dilakukan.
- **Status:** patch proses lain sudah diverifikasi pada suite keamanan akhir. Pengiriman email nyata tetap menjadi pemeriksaan operasional sebelum launching.

**Catatan riwayat:** service sempat berubah setelah probe awal. Pengulangan suite lengkap kini mencakup perubahan akhirnya; O6 ditutup setelah pengguna menyatakan proses lain selesai dan checkpoint sumber stabil.

### T3. Kunci notifikasi Midtrans belum terpisah — #19, risiko awal Sedang bersyarat; ditutup pada suite akhir

- **Masalah/bukti awal:** controller menggunakan `services.midtrans.server_key` untuk tanda tangan dan konfigurasi belum menyediakan Signature Secret Key. Dokumentasi [Access Keys Midtrans](https://docs.midtrans.com/docs/access-keys) menjelaskan pemisahan kunci notifikasi dari kunci API, dengan kompatibilitas lama selama nilainya sama.
- **Konfirmasi awal:** secret signature berbeda menerima 403 sebelum status provider diperiksa; signature Server Key lolos lalu diverifikasi melalui API palsu.
- **Kenapa penting:** notifikasi pembayaran yang sah bisa ditolak setelah pemisahan/rotasi kunci. Perlindungan jumlah, status provider dan idempotensi tetap terlihat bekerja; tidak ditemukan pelolosan pembayaran palsu pada kasus yang diuji.
- **Penilaian:** kemungkinan **Sedang** (memerlukan penggunaan Midtrans/kunci terpisah) × dampak **Sedang** (sinkronisasi layanan pembayaran) = **Sedang**.
- **Patch yang terlihat:** `services.midtrans.signature_secret_key` terpisah; fallback ke Server Key dibatasi flag `allow_legacy_signature` bila signature secret belum tersedia. Perbandingan konstan dan verifikasi status server dipertahankan.
- **Verifikasi akhir:** secret terpisah yang benar diterima dan status provider tetap menjadi sumber kebenaran. Server Key ditolak sebagai signature bila secret berbeda; fallback dapat dimatikan. AuditRemediationTest dan suite pembayaran/idempotensi lulus dengan provider palsu. Konfigurasi/kunci merchant dan sandbox nyata belum diuji.
- **Pemilik:** `[...]` · **Pelaksana patch:** proses lain · **Waktu:** patch sudah masuk; konfigurasi/sandbox SEBELUM MENGAKTIFKAN MIDTRANS. Metode efektif lokal adalah transfer manual.

### T4. Konversi WordPress tidak memproses elemen bersarang — #27/X9, Rendah; DITUTUP

- **Masalah/bukti awal:** `WordPressTemplateConverter.php:86` memilih `./*[@data-rimba-field]`, dan baris 94 memilih `./*` dari body. Keduanya hanya mencakup anak langsung, sedangkan fixture/contoh menyimpan binding, gambar dan tautan di dalam elemen pembungkus. Empat tes ekspor sah gagal dengan penolakan atribut atau gambar oleh `TemplatePackage`.
- **Kenapa penting:** admin belum dapat mengandalkan impor WordPress/contohnya untuk materi tersebut. Sanitizer tetap menolak hasil yang belum dikonversi, sehingga bukti ini menunjukkan kegagalan fungsi impor, bukan keberhasilan eksekusi konten berbahaya.
- **Penilaian:** kemungkinan **Rendah** (membutuhkan akses impor admin) × dampak **Sedang** (fungsi impor tidak tersedia) = **Rendah**.
- **Perbaikan selesai:** XPath memproses seluruh turunan body untuk binding, gambar, link dan style. Allowlist sanitizer tetap aktif. Seluruh impor positif dan penolakan payload berbahaya lulus.
- **Verifikasi:** semua kasus positif `WordPressTemplateImportTest` lulus dan kasus penolakan script/URL tidak tepercaya tetap lulus.
- **Status:** perbaikan dan pengujian selesai lokal.

### T5. GET pesanan lama dapat menulis snapshot rekening — #16, Rendah; DITUTUP

- **Masalah/bukti awal:** `OrderController.php:75` memanggil `ManualTransferPayments::accountFor()` saat membaca pesanan; `ManualTransferPayments.php:23` mengisi `payment_account` bila kosong. Probe pesanan manual pending mengonfirmasi perubahan setelah GET.
- **Kenapa penting:** operasi baca dapat memicu perubahan tersimpan tanpa token perubahan; jejak pembaruan dan prinsip permintaan baca menjadi tidak jelas. Nilai yang diisi berasal dari rekening server dan tidak mengubah status lunas.
- **Penilaian:** kemungkinan **Rendah** (pemilik terautentikasi, pesanan lama/snapshot kosong) × dampak **Rendah** = **Rendah**.
- **Perbaikan selesai:** accountFor() hanya membaca. Checkout baru tetap menyimpan snapshot. Pesanan lama tanpa snapshot menampilkan tombol POST ber-CSRF untuk mengunci rekening server sekali; sebelum itu nomor rekening/form bukti belum ditampilkan. POST cek pemilik, jenis, status dan mode pesanan; rekening tersimpan tidak diganti ketika pengaturan bank berubah.
- **Verifikasi:** GET pesanan fixture kosong tidak menulis; POST yang memang membutuhkan snapshot tetap menyimpan rekening sah sekali.
- **Status:** perbaikan dan pengujian selesai lokal; tidak diperlukan penerimaan risiko untuk mutasi GET tersebut.

### T6. Dua assertion masih mengacu pada UI lama — #27, Rendah; DITUTUP

- **Masalah/bukti awal:** `SecurityHeadersTest.php:47` mengharapkan src iframe tanpa query, sedangkan `editor.blade.php:327` memasukkan `_rimba_editor=1`. `PaymentPauseTest.php:45` mengharapkan teks “Edit Undangan” pada undangan belum terbit, sedangkan dashboard memakai ajakan berdasarkan kelengkapan data.
- **Kenapa penting:** tes berhenti pada assertion tampilan tersebut, sehingga pemeriksaan sesudahnya belum dijalankan pada kasus itu. Bukti ini tidak menunjukkan bahwa pembatasan frame atau akses pembayaran telah terbuka.
- **Penilaian:** kemungkinan **Rendah** (kondisi pengujian/maintenance) × dampak **Rendah** = **Rendah**.
- **Perbaikan selesai:** expected iframe mencakup _rimba_editor=1 dan CTA menguji Lanjutkan pengisian beserta target #event. Fixture pergantian pelanggan logout terlebih dahulu agar tiket SDK akun sebelumnya tidak terbawa. Pemeriksaan header, kepemilikan, status belum lunas dan akses edit tetap dipertahankan; seluruh kasus lulus.
- **Verifikasi:** dua kasus lulus tanpa menghapus pemeriksaan header, pembayaran, kepemilikan atau status belum lunas.
- **Status:** assertion dan fixture diperbaiki; gerbang tes lokal lulus.

### T7. Temuan tambahan suite tampilan/aset/fixture — #27/X9, Rendah; MASIH TERBUKA

Suite seluruh proyek menjalankan 1219 tes: 1205 lulus, 13 gagal dan 1 error. Dua kasus kemudian ditutup lewat suite penerimaan akhir: indikator proses tombol persiapan rekening baru diperbaiki, dan tes Google dinonaktifkan diselaraskan dengan pilihan pengguna sebelumnya (tombol tetap terlihat tetapi disabled; endpoint tetap menolak tanpa menghubungi provider). Tidak ada tes dilewati, dihapus atau batas otorisasi dilonggarkan.

12 kasus berikut masih membutuhkan peninjauan tampilan/aset/ekspektasi. Asal waktunya tidak ditentukan karena tidak ada riwayat commit. Ini di luar perubahan keamanan T1–T6; tidak mengubah pintu/animasi tema atau menghapus assertion untuk membuat suite luas tampak hijau.

| Kasus | Lokasi |
|---|---|
| ChangeInvitationTemplateTest::test_customer_can_change_template_during_testing_without_changing_invitation_content | tests/Feature/ChangeInvitationTemplateTest.php:25 |
| CustomerJourneyTest::test_home_reviews_show_couple_names_and_only_ratings_actually_provided | tests/Feature/CustomerJourneyTest.php:90 |
| DeleteInvitationTemplateTest::test_delete_controls_appear_on_the_list_and_editor_only_for_unused_templates | tests/Feature/DeleteInvitationTemplateTest.php:105 |
| InvitationDesktopLayoutTest::test_botanical_side_panels_keep_their_own_bouquets_and_curtains_outside_the_opening_cover | tests/Feature/InvitationDesktopLayoutTest.php:67 |
| InvitationOpeningTest::test_floral_previews_restore_the_previously_designed_ornate_door | tests/Feature/InvitationOpeningTest.php:303 |
| InvitationOpeningTest::test_published_floral_invitations_keep_their_designed_cover_and_customer_names | tests/Feature/InvitationOpeningTest.php:303 |
| InvitationOpeningTest::test_every_adat_master_has_its_own_local_ornaments_and_motion_control | tests/Feature/InvitationOpeningTest.php:181 |
| InvitationOpeningTest::test_cover_scope_follows_the_actual_catalog_category | tests/Feature/InvitationOpeningTest.php:303 |
| InvitationSectionVisibilityTest::test_editor_offers_native_switches_for_public_sections_including_separate_ceremony_and_reception | tests/Feature/InvitationSectionVisibilityTest.php:56 |
| MelayuIntegrationTest::test_supplied_artwork_is_preserved_and_only_local_optimized_assets_are_delivered | tests/Feature/MelayuIntegrationTest.php:163 |
| TextMorphTest::test_text_motion_is_shared_by_public_and_authentication_pages | tests/Feature/TextMorphTest.php:38 |
| InvitationOpeningTest::test_only_adat_receives_new_art_while_other_categories_keep_their_existing_covers | tests/Feature/InvitationOpeningTest.php:270 |

Risiko Rendah berupa kesenjangan fungsi/gerbang UI yang diamati; review terpisah diperlukan sebelum seluruh situs dinyatakan lulus. Hasil suite lengkap bukan hasil hijau.

### Kekurangan bukti operasional

| Kode | Kesenjangan / kriteria | Penilaian risiko | Perbaikan dan cara memastikan | Pemilik · Upaya (perkiraan) · Waktu |
|---|---|---|---|---|
| O1 | Hosting/TLS, izin DB, aset statis dan backup — #3,4,23,26/X3 | Rendah × Tinggi = Sedang, bersyarat konfigurasi produksi | Arahkan root hanya ke `public/`, batasi dotfile, aktifkan HTTPS/proxy yang benar, verifikasi grant/jaringan DB dan storage. Cadangkan MySQL serta SQLite auth secara konsisten; buktikan restore ke lingkungan terpisah dengan fixture. Ulangi header/cookie/file probes pada hosting. | `[...]` · sedang · SEBELUM LAUNCHING |
| O2 | Alert/pemilik log belum terbukti — #8/X3 | Rendah × Tinggi = Sedang, bersyarat insiden | Tetapkan petugas, pengiriman log terpisah dan retensi; picu event sintetis untuk membuktikan alert sampai. Konfigurasi 14 file harian lokal belum membuktikan pemantauan aktif. | `[...]` · sedang · SEBELUM LAUNCHING |
| O3 | Advisory, riwayat, akses deploy dan runbook kunci — #21,24,25,26/X4/X9 | Rendah × Tinggi = Sedang, kesenjangan verifikasi | Ulangi audit pada jaringan tersedia, telaah hasil sesuai pemakaian; periksa repo/riwayat yang sebenarnya dengan pemindai redaksi, hak deploy dan sumber paket; dokumentasikan pemilik serta prosedur pencabutan/rotasi/insiden. Tidak ada CVE atau kebocoran yang diasumsikan. | `[...]` · kecil–sedang · SEBELUM LAUNCHING |
| O4 | Email nyata, aktivasi Google dan tata kelola privasi — #26/X5/X6 | Rendah × Tinggi = Sedang, bersyarat penggunaan publik | Siapkan email nyata untuk verifikasi/reset; uji Client Google hanya setelah callback domain tepat. Tetapkan kebijakan, masa simpan, kontak permintaan akses/hapus dan perlakuan backup sesuai proses nyata. Rincian kewajiban hukum memerlukan penilaian yang sesuai yurisdiksi. | `[...]` · sedang · SEBELUM FITUR TERKAIT DIBUKA |
| O5 | concurrently — #22 | DITUTUP | Deklarasi/lockfile dibersihkan melalui npm native offline tanpa lifecycle script. Build dan tes JavaScript lulus. | Selesai lokal |
| O6 | Perubahan bersamaan — #1,26,27 | DITUTUP pada checkpoint akhir | Pengguna menyatakan proses lain selesai; suite lengkap ditinjau dan suite keamanan/build diulang. 228 hash sumber dibandingkan tanpa perubahan. | Selesai lokal |

## 5. Skenario uji, hasil dan bukti

Jalankan tes otomatis hanya pada lingkungan fixture. Konfirmasi `APP_ENV=testing` dan SQLite `:memory:` sebelum tes yang memakai RefreshDatabase. Untuk langkah hosting, ganti `DOMAIN-ANDA` hanya dengan domain milik sendiri/yang diizinkan. Jangan membagikan password, token, cookie utuh, kunci, dump atau data pelanggan.

| Kode / kriteria | Tujuan dan langkah aman | Hasil aman / tanda masalah | Hasil dan yang perlu dilaporkan |
|---|---|---|---|
| U1 — 1,9,15,17,X1 | Suite keamanan pada fixture SQLite, termasuk MFA, auth pelanggan/admin, Better Auth, sesi, Google dan recovery | Password saja tidak memberi akses admin; sesi/reset/recovery memiliki batas yang benar | Lulus pada suite keamanan akhir; SDK health lulus. Provider Google/email nyata tetap belum diuji |
| U2 — 6,10,19,X1 | Suite OrderPayment, ManualTransferPayment dan PaymentPause dengan provider palsu dan pemilik berbeda | Harga/snapshot/status dan akses milik sendiri benar | Lulus termasuk GET tanpa penulisan, POST persiapan rekening sekali dan penolakan bukti tanpa snapshot |
| U3 — 7,18,23,X2 | Tes upload/privasi/path/import dengan data sintetis | Berkas sah diterima, skrip/URL/path tidak tepercaya ditolak | Seluruh kasus WordPress positif dan negatif lulus bersama suite perlindungan |
| U4 — 12,13,14,16,20 | Tes security headers, prelaunch, MFA dan proxy RSVP | Limiter, CSP, origin dan CSRF bekerja | Lulus; assertion iframe tetap memeriksa CSP. MFA tanpa CSRF mendapat 419 |
| U5 — 23 | HEAD lokal untuk `.env`, `.git/config`, composer, worker dan DB auth; pada hosting ulangi HEAD tanpa membaca body | 403/404 / berkas sensitif dapat diunduh | Lokal: `.env`/`.git/config`/composer/worker 404; path DB auth 403. `.user.ini` 200 dengan panjang 63, memuat batas upload saja; blokir dotfile pada server produksi. Laporkan kode status saja |
| U6 — 4,14,20 | Pada hosting sendiri, `curl.exe -I http://DOMAIN-ANDA` dan `curl.exe -I https://DOMAIN-ANDA` | Redirect ke HTTPS, sertifikat sah, HSTS/header dan error generik / HTTP terbuka, sertifikat/error/header bermasalah | Belum dijalankan pada hosting; domain `[...]`. Laporkan status, Location dan nama/nilai header yang bukan rahasia |
| U7 — 13,15 | Di staging, uji origin asing dan periksa atribut cookie saat login fixture melalui DevTools | Origin dibatasi; cookie autentikasi Secure/HttpOnly/Lax atau Strict / origin asing diterima atau flag kurang | HTTP lokal sesuai pengembangan; produksi belum diuji. Laporkan atribut boolean, bukan nilai cookie |
| U8 — 1,19,16 | Jalankan `php artisan test --compact storage/framework/testing/security-prelaunch-2026-11-25/LatestChangesProbeTest.php`; nilai GET snapshot secara terpisah | Redirect/status/sesi pendaftaran setara dan secret terpisah benar / kasus tersebut gagal | 2 probe penerimaan, 24 assertion, lulus. Tiga probe diagnostik awal merekam perilaku sebelum patch; jangan menjadikan ekspektasi lama T2/T3 sebagai gerbang penerimaan kode baru |
| U9 — 19 | Setelah T3 diperbaiki, uji sandbox Midtrans memakai dua kunci privat berbeda, replay dan jumlah salah | Notifikasi sah diproses sekali; yang salah ditolak / notifikasi sah ditolak atau pembayaran salah diterima | Provider nyata belum diuji; kredensial belum diisi. Jangan melakukan transaksi produksi untuk audit ini |
| U10 — 21 | `npm audit --json`; `composer --no-plugins --no-scripts audit --locked --format=json` | Hasil advisory berhasil diambil dan ditelaah / daftar kerentanan atau kegagalan koneksi | Keduanya exit 1 karena koneksi registry gagal; tidak ada status bersih yang dapat disimpulkan. Kirim ringkasan yang teredaksi |
| U11 — 24,25,X4 | Lengkapi riwayat Git yang sah lalu pindai seluruh ref dengan alat gratis yang meredaksi hasil; konfirmasi versi/perintah alat resmi sebelum digunakan | Tidak ada secret atau semua temuan tertangani / secret terkonfirmasi belum dicabut | Repo lokal 0 commit; Gitleaks tidak tersedia. Laporkan lokasi/jenis/penanganan, tanpa nilai |
| U12 — 3,8,25,26,X3,X6 | Restore cadangan fixture ke DB terpisah; picu alert sintetis; peragakan prosedur rotasi dan permintaan hapus tanpa memakai kunci/data produksi | Restore/alert/prosedur berjalan / gagal atau tidak ada penanggung jawab | Belum dilakukan; laporkan bukti proses, hasil, pemilik dan batasnya |

### Hasil perbaikan akhir

Pemindaian ulang setelah build memeriksa **2.565 berkas teks**, nol temuan pola/salinan kunci lokal, nol berkas rahasia terindeks, dan nol berkas kandidat melewati batas ukuran. Bukti: security-remediation-secret-scan.json. Batas scan pada bagian 8 tetap berlaku.

Percobaan suite gabungan pada batas CLI awal 128 MB berhenti mendadak tanpa hasil akhir; kasus impor yang disebut lulus saat dijalankan terpisah (15 tes, 139 assertion). Suite kemudian diulang dengan alokasi memori test runner 512 MB melalui PHP CLI. Alokasi khusus tes juga ditetapkan pada phpunit.xml dan tiga tes unit lulus dengan perintah standar. Batas memori aplikasi/produksi tidak diubah. Artefak percobaan awal security-remediation-full.log tetap disimpan; hasil suite lengkap ada pada security-remediation-full-512m.log dan security-remediation-full.xml.

**328/328 tes PHP lulus, 2.477 assertion**; **24/24 tes JavaScript**, **8/8 tampilan browser**, build Vite/runtime privat serta SDK health lulus. Angka PHP tersebut adalah suite penerimaan keamanan 30 kelas, bukan seluruh 1.219 tes proyek; hasil suite luas dan 12 temuan tersisa dijelaskan pada T7. Migrasi 2026_11_25_120000 diterapkan pada database lokal tanpa perubahan .env, APP_KEY, role, password atau data bisnis yang sudah ada. Tidak dilakukan enrolment MFA untuk akun nyata oleh agen.

Artefak tambahan di storage/framework/testing/: security-remediation-acceptance.log, security-remediation-full-512m.log, security-remediation-node.log, security-remediation-build.log, security-remediation-migration.log, security-remediation-auth-check.log, security-remediation-source-checkpoint.json dan security-remediation-source-comparison.json. Tampilan sintetis/screenshot dan hasil browser berada di admin-mfa/. Salinan laporan sebelum perbaikan berada di prelaunch-report-before-remediation.md.

### Catatan bukti lokal

Artefak berada di `storage/framework/testing/security-prelaunch-2026-11-25/` dan tidak perlu dipublikasikan:

- `secret-scan.json`: 2.553 berkas, nol temuan, nol berkas sensitif terindeks; riwayat 0 commit.
- `runtime-config.json`, `runtime-extra.json`: profil teredaksi; nilai secret tidak disertakan.
- `security-tests.log`, `security-tests-summary.json`: suite **sebelum patch paralel**, 238 tes, 232 lulus, 6 gagal, 1.630 assertion.
- `diagnostic-probes.log`: bukti awal 3 probe, 21 assertion; fixture GET sempat memakai status factory paid dan dikoreksi menjadi pending agar mencapai jalur yang dinilai.
- `latest-changes-probes.log`: 2 probe penerimaan patch terbaru, 24 assertion, lulus. `latest-source-before.json` dan `latest-source-comparison.json` mencatat hash empat file terkait dan nol perubahan selama pemeriksaan itu.
- `final-source-checkpoint.json`: checkpoint historis sembilan file inti sempat mendeteksi perubahan lagi pada `BetterAuthService.php`. Perubahan akhirnya kini tercakup suite penerimaan keamanan dan checkpoint 228 berkas yang stabil; O6 ditutup.
- `rsvp-proxy-tests.log`: 8 lulus, nol gagal/skip.
- `http-probes.json`: 12 permintaan metadata lokal; sesi/cache array dan tanpa membaca body probe file sensitif.
- `public-archives.json`: satu ZIP publik `assets/renderers/noir-vow.zip`, 38 entri, nol nama file yang cocok filter `.env`, `.git`, SQL/SQLite, PEM/key atau backup. Ini bukan audit isi seluruh arsip.
- `npm-audit.json` dan percobaan Composer: akses advisory gagal; kegagalan koneksi bukan hasil nol kerentanan.

## 6. Risiko yang diterima

**Tidak ada.** Pengguna meminta perbaikan temuan kode, yang kini sudah diuji. Ini tidak berarti menerima kekurangan bukti operasional untuk produksi. Tidak ada kunci nyata dirotasi atau akun admin nyata didaftarkan ke autentikator. Jika risiko yang belum terverifikasi akan dibawa ke produksi, catat keputusan manusia:

| Temuan | Risiko | Alasan diterima | Penerima risiko | Tanggal tinjau ulang | Persetujuan |
|---|---|---|---|---|---|
| `[...]` | `[...]` | `[...]` | `[...]` | `[...]` | |

## 7. Urutan kerja dan rencana pasca-launching

1. T1–T6 sudah ditutup pada suite lokal. Admin menyiapkan autentikator saat login pertama dan menyimpan kode pemulihan. Di produksi, provisi akun yang belum disiapkan dilakukan dari terminal privat; ikuti [panduan MFA](../admin-mfa.md).
2. Pertahankan suite auth/pembayaran/importer sebagai gerbang perubahan. Untuk Midtrans, isi Signature Secret Key melalui penyimpanan rahasia dan uji merchant sandbox sebelum aktivasi; fallback legacy hanya digunakan sesuai konfigurasi merchant.
3. Lengkapi O1–O4 pada staging: document root, TLS/proxy, header/cookie/file, izin DB, backup dua penyimpanan, restore, SMTP, alert, riwayat/advisory dan kebijakan privasi. [Panduan deployment Laravel](https://laravel.com/framework/docs/13.x/deployment) menekankan root `public/` dan pembatasan berkas tersembunyi.
4. Google tetap belum siap diaktifkan hingga kredensial/callback serta login nyata diuji; ikuti [panduan Google lokal](../google-login.md). Email verifikasi dan reset membutuhkan konfigurasi pengiriman nyata.
5. Sesudah launching, petugas `[...]` memantau kegagalan login, penolakan upload, error server/provider dan persetujuan pembayaran. Jadwal review, restore dan masa simpan ditentukan `[...]`; ulangi audit bagian terkait setiap perubahan auth, pembayaran, otorisasi, media atau dependensi.

Jika kemudian ada kunci aktif yang benar-benar bocor, dahulukan pencabutan dan penggantian di penyedia, pelestarian bukti serta pemeriksaan pemakaian. Menghapus teks dari file/Git saja tidak mencabut kunci. Audit ini tidak menemukan dasar untuk penanganan darurat tersebut pada cakupan yang diperiksa.

## 8. Batas tinjauan

Tinjauan berdasarkan kode/config yang tersedia di workspace, jawaban pengguna dan **uji lokal oleh agen**. Ini bukan pentest profesional dan bukan penilaian hosting yang sudah beroperasi. Bagian yang belum tersedia belum dinilai; tidak ada klaim aman mutlak.

Scan teks memakai daftar ekstensi dan batas 8 MB per file; tidak ada berkas kandidat yang melewati batas itu. Vendor/node_modules, storage privat, cache server, file biner dan isi arsip tidak dipindai penuh. Nilai lokal `.env` hanya dibaca oleh proses lokal untuk perbandingan dan profil teredaksi; nilainya tidak disalin ke laporan. Scan pola bukan pemindai entropy dan tidak menggantikan pemeriksaan riwayat semua clone/remote. Pembacaan metadata ZIP tidak membuktikan seluruh isinya bebas rahasia.

Tes memakai SQLite fixture/HTTP lokal dan provider palsu; hasilnya tidak membuktikan race condition MySQL produksi, kapasitas beban, firewall, grant, sertifikat, layanan email, Google nyata atau pembayaran provider nyata. Cookie Secure/HSTS tidak diharapkan pada HTTP lokal; pengujian simulasi produksi tidak memeriksa sertifikat sungguhan. Cookie XSRF-TOKEN yang dapat dibaca JavaScript dan origin CORS yang tetap menunjuk situs yang diizinkan tidak ditafsirkan sebagai kebocoran sesi atau izin bagi origin asing.

Enam kegagalan suite awal tetap dicatat sebagai riwayat dan kini sudah ditutup. Tidak ada penetapan waktu asal masalah karena riwayat commit tidak tersedia. Suite lengkap ditinjau, lalu suite keamanan dan build diulang setelah pengguna menyatakan proses lain selesai, dengan checkpoint sumber stabil. Delapan pemeriksaan browser memakai halaman hasil render fixture sintetis, bukan enrolment akun nyata atau pengujian hosting. Lakukan peninjauan keamanan independen sebelum skala/risiko pemrosesan uang dan data pribadi meningkat.

## 9. Yang masih `[...]` dan pertanyaan terbuka

- Domain, hosting, proxy dan penanggung jawab deployment: `[...]`.
- Pemilik pekerjaan operasional, tanggal target dan penerimaan risiko produksi: `[...]`. Keputusan teknis MFA/privasi respons registrasi sudah diterapkan sesuai permintaan perbaikan.
- Grant DB, lokasi/retensi cadangan, bukti restore MySQL bersama SQLite auth dan akses operator: `[...]`.
- Alamat pengirim/layanan email, DNS email, alert dan pemilik pemantauan: `[...]`.
- Kebijakan privasi final, masa simpan, kontak/prosedur permintaan akses/hapus dan perlakuan backup: `[...]`.
- Repo/riwayat yang akan dipublikasikan dan hasil audit dependensi yang berhasil: `[...]`.
- Kebutuhan/waktu aktivasi Midtrans dan Google serta hasil sandbox/login nyata: `[...]`.

Jawaban status aplikasi sudah diterima: **masih lokal**. Kelanjutan verifikasi produksi menunggu lingkungan dan bukti tersebut; laporan ini tetap berjudul Sementara.
