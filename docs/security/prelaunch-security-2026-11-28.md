# Laporan Akhir Keamanan Pra-Launching — Rimba

Tanggal pemeriksaan: 28 November 2026. Acuan: panduan pengguna `../../../cek keamanan pra launching.md`.

## 1. Ringkasan untuk pemilik produk

**Keputusan: BOLEH LAUNCHING DENGAN CATATAN. Keputusan ini bersyarat: pekerjaan persiapan produksi dan penerimaan risiko di bawah harus diselesaikan sebelum website dibuka ke publik.**

Pengguna mengonfirmasi website masih lokal dan pembayaran saat launching menggunakan transfer manual yang diperiksa admin. Pada kode yang diperiksa, bukti transfer tidak langsung memberikan akses editor; persetujuan admin tetap diperlukan. Tidak ditemukan kegagalan berisiko Kritis/Tinggi pada kontrol aplikasi yang diuji. Masih ada pengecualian admin tanpa OTP, pemeriksaan dependensi yang belum berhasil, serta bukti hosting, backup, pemantauan dan privasi yang belum tersedia. Lulus pengujian lokal tidak membuktikan konfigurasi hosting nantinya sama.

Rekap inti: **21 LULUS · 1 GAGAL · 4 PERLU DICEK · 1 TIDAK BERLAKU = 27 kriteria**. Ada **7 kriteria tambahan aktif**; X7 dan X8 tidak aktif.

Hasil pemeriksaan saat ini:

- **177 tes PHP lulus, 1.209 assertion**, mencakup login, sesi, pemulihan akun, peran admin, kepemilikan data, validasi, unggahan, metadata foto, API dan pembayaran.
- **12 probe HTTP lokal**: akses tanpa login diarahkan ke login; path sensitif menghasilkan 403/404; header keamanan tersedia; origin asing tidak mendapat izin CORS yang cocok.
- Scan pola kunci pada **2.196 file teks** sumber/build dan **138 file teks dalam indeks Git**: tidak ada kandidat pada pola yang diperiksa. Nilai `.env` aktual dan data pelanggan tidak dibaca.
- Git lokal memiliki **0 commit, 0 cabang dan 0 remote**. Ada 167 file dalam indeks. Tidak ada nama file kredensial/database privat yang ditemukan dalam indeks.
- `composer audit --locked` serta `npm audit` pada aplikasi dan workspace build **gagal mengakses registry**. Kegagalan ini bukan hasil nol kerentanan.
- Tidak ada kode aplikasi, akun pelanggan, transaksi nyata, konfigurasi hosting atau kunci yang diubah dalam pemeriksaan ini.

Tidak ada tanda insiden yang dilaporkan pengguna atau kandidat kunci bocor dari scan ini. Ini bukan bukti bahwa semua jenis rahasia atau salinan di lokasi lain sudah tercakup.

### Bahan yang benar-benar diperiksa

| Kelompok | Sumber |
| --- | --- |
| Profil, build dan lingkungan contoh | `README.md`, `composer.json`, `composer.lock`, `package.json`, `package-lock.json`, `resources/js/build/package.json`, `.env.example`, `.gitignore`, `phpunit.xml`, `public/.htaccess`, `resources/js/build/build-auth.mjs` |
| Login dan sesi | `app/Http/Controllers/AuthController.php`, `AdminAuthController.php`, `GoogleAuthController.php`, `app/Auth/BetterAuthService.php`, `BetterAuthStore.php`, `CustomerUserProvider.php`, `resources/auth/better-auth.mjs`, `resources/auth/password.php`, `config/auth.php`, `config/session.php`, konfigurasi hashing bawaan framework |
| Hak akses dan perlindungan permintaan | `routes/web.php`, `routes/api.php`, `bootstrap/app.php`, `app/Providers/AppServiceProvider.php`, middleware `SecurityHeaders`, `EnsureSessionIsCurrent`, `EnsureAdminAuthenticated`, policy `OrderPolicy`/`InvitationPolicy`, `app/Models/User.php` |
| Pembayaran dan file | `OrderController`, `PaymentController`, `ManualTransferPayments`, `MidtransGateway`, `StorePaymentConfirmationRequest`, bagian validasi `UpdateInvitationRequest`, `PrivateFilePath`, `PhotoMetadata`, `config/filesystems.php`, `InvitationThemeResource` |
| Operasional | `config/cors.php`, `config/logging.php`, `routes/console.php`, `database/seeders/DatabaseSeeder.php`, `app/Console/Commands/CreateAdmin.php`, `docs/better-auth.md`, `docs/admin-mfa.md`, ADR Better Auth dan checklist operasional README |
| Bukti historis | Laporan 25 November dan catatan perbaikan 28 November dibaca sebagai sejarah, bukan sebagai bukti bahwa semua status lama masih berlaku |

Pengujian membaca dan menjalankan 15 kelas terkait: `CustomerAuthSecurityAuditTest`, `BetterAuthIntegrationTest`, `AuthenticationTest`, `AccountRecoveryTest`, `AdminAuthenticationTest`, `SessionSecurityTest`, `EditorSecurityTest`, `SecurityHeadersTest`, `PrelaunchSecurityTest`, `UploadAndLinkSecurityTest`, `PhotoPrivacyTest`, `ManualTransferPaymentTest`, `OrderPaymentTest`, `InvitationThemeApiTest`, `AuditRemediationTest`.

Bukti mesin, tanpa nilai rahasia:

- [Hasil tes PHP](../../storage/framework/testing/security-20261128-tests.log)
- [Metadata HTTP lokal](../../storage/framework/testing/security-20261128-http.json)
- [Scan sumber/build](../../storage/framework/testing/security-20261128-source-scan.json)
- [Scan indeks dan metadata Git](../../storage/framework/testing/security-20261128-git-scan.json)
- Hasil/error percobaan audit berada pada `storage/framework/testing/security-20261128-{composer,runtime,build}.{json,err}`.

## 2. Profil aplikasi dan asumsi

| Aspek | Bukti / status |
| --- | --- |
| Produk | Website undangan digital dengan pelanggan/admin, pembayaran, unggahan, publikasi dan RSVP |
| Status | **Masih lokal**, dikonfirmasi pengguna; domain/hosting/staging publik `[...]` |
| Stack | PHP **8.4.15**, Laravel **13.39.0**, Node **24.11.1**, Better Auth **1.7.27**, Blade/Vite dan renderer React yang dibundel |
| Pembayaran launching | **Transfer manual yang diperiksa admin**, dikonfirmasi pengguna. Midtrans adalah jalur opsional dan bukan syarat aktivasi pembayaran manual |
| Login | Better Auth untuk pelanggan; guard Laravel terpisah untuk admin. Google tersedia sebagai fitur opsional; konfigurasi penyedia aktual belum diperiksa |
| Database | Sesi SDK memakai SQLite privat. Mesin dan hak akses database bisnis aktual `[...]`; tes memakai SQLite `:memory:` |
| Penyimpanan | File pelanggan dan bukti transfer menggunakan disk privat; kebutuhan volume persisten, backup dan enkripsi hosting belum dibuktikan |
| Data pribadi | Nama/email akun, WhatsApp pemesan, data/foto pasangan, rekening opsional, bukti transfer dan data RSVP |
| AI dan mobile | Pengembangan dibantu AI; tidak ditemukan fitur LLM operasional atau aplikasi Android/iOS dalam paket website yang dinilai |
| Beban | Website publik yang melayani banyak permintaan dan lebih dari satu proses server; target pengguna/permintaan per detik `[...]` |

Pengujian PHP menggunakan akun dan file buatan, database memori, email/provider palsu dan storage pengujian. Server probe HTTP terpisah memakai database memori kosong, sesi/cache array dan `APP_KEY` acak sekali pakai. Server tersebut sudah dihentikan. Tidak ada pengiriman email eksternal atau transaksi bank nyata.

## 3. Checklist

### 3a. 27 kriteria inti

**LULUS\*** berarti kontrol terlihat pada kode/konfigurasi dan/atau diuji lokal, **belum diuji di lingkungan produksi nyata**. Basis `UJI-LOKAL` secara sengaja dibedakan dari UJI-STAGING/UJI-PRODUKSI. Tanda `—` bukan jaminan tanpa risiko; tidak ada kegagalan terkonfirmasi pada cakupan butir tersebut.

| No | Kriteria | Status | Dasar bukti | Risiko | Bukti / alasan |
| --- | --- | --- | --- | --- | --- |
| 1 | Autentikasi | LULUS | KODE + UJI-LOKAL | — | Better Auth memutuskan login pelanggan; guard admin terpisah; tiket diperiksa terhadap tanda tangan, pemilik, kedaluwarsa dan versi password. Pengecualian OTP dinilai pada #9 |
| 2 | Kunci API tersembunyi | LULUS | KODE + scan | — | Tidak ada kandidat pada pola scan; worker berada di `bootstrap/cache`, bukan `public`; tidak membaca kredensial aktual |
| 3 | Database aman | PERLU DICEK | KONFIG + KLAIM lokal | Sedang bersyarat | Kode membatasi file privat; firewall, user DB, hak minimum, enkripsi volume dan bukti restore hosting belum tersedia: T2 |
| 4 | HTTPS | LULUS* | KODE + UJI-LOKAL | — | `SecurityHeaders` mengarahkan HTTP ke APP_URL HTTPS dalam mode produksi dan menambahkan HSTS pada HTTPS; TLS/domain nyata belum ada |
| 5 | Hash password | LULUS | KODE + UJI-LOKAL | — | Hasher Laravel bcrypt/argon, cast password hashed; fingerprint sesi bukan pengganti hash password. Default bcrypt framework 12 putaran, tes sengaja memakai 4 |
| 6 | Validasi server | LULUS | KODE + UJI-LOKAL | — | FormRequest membatasi tipe, panjang, field dan hak paket; role/harga tidak diambil dari field bebas pelanggan |
| 7 | Pencegahan XSS | LULUS | KODE + UJI-LOKAL | — | Blade/React melakukan escaping; payload JSON memakai encoding aman; CSP membatasi skrip. XSS berarti teks pengguna berubah menjadi skrip di browser orang lain |
| 8 | Log dan pemantauan | PERLU DICEK | KODE + KONFIG | Sedang bersyarat | Login gagal/reset/perubahan pembayaran dicatat; log harian tersedia. Alert, petugas, salinan log terpisah dan prosedur insiden belum dibuktikan: T5 |
| 9 | Rute admin terkunci | GAGAL: pengecualian MFA | KODE + KONFIG + UJI-LOKAL | Sedang | Role, verifikasi email, batas login dan sesi lulus; admin tidak memakai faktor kedua. Ini keputusan terdokumentasi, bukan regresi: T1 |
| 10 | Kueri berparameter | LULUS | KODE + UJI-LOKAL | — | Eloquent/query builder dan prepared statement PDO dipakai; pemeriksaan kepemilikan tetap ada |
| 11 | Variabel lingkungan | LULUS | KONFIG + scan | — | `.env.*`, kredensial dan vendor diabaikan Git; contoh lingkungan bukan kredensial produksi; tidak ada file sensitif dalam indeks. Nilai `.env` aktual tidak dibaca |
| 12 | Batas permintaan | LULUS* | KODE + UJI-LOKAL | — | Pembatas login per akun/IP, registrasi, reset, upload dan RSVP; tes memeriksa 429. Penyimpanan penghitung bersama dan perilaku proxy hosting masih harus dipastikan |
| 13 | CORS | LULUS* | KONFIG + UJI-LOKAL | — | Origin diizinkan eksplisit, tanpa wildcard atau credentials; respons ke origin asing tidak memberi origin yang cocok. CORS mengatur izin baca API dari situs lain |
| 14 | Header keamanan | LULUS* | KODE + UJI-LOKAL | — | CSP dengan nonce skrip, nosniff, frame-ancestors/X-Frame-Options, Referrer-Policy dan Permissions-Policy; HSTS pada produksi HTTPS. Izin inline hanya pada style untuk UI, bukan skrip |
| 15 | Cookie sesi | LULUS* | KONFIG + UJI-LOKAL | — | HttpOnly, SameSite Lax, Secure dipaksa di produksi; ID sesi berubah saat login/logout; tiket SDK dicabut saat logout |
| 16 | CSRF | LULUS | KODE + UJI-LOKAL | — | Form web memerlukan token; pengecualian webhook tetap memerlukan signature. CSRF berarti browser mengirim perubahan data tanpa kehendak pemilik sesi |
| 17 | Pemulihan password | LULUS | KODE + UJI-LOKAL | — | Broker pelanggan terpisah dari admin, token berbatas waktu/sekali pakai, respons umum; versi password membatalkan sesi lama |
| 18 | Keamanan upload | LULUS | KODE + UJI-LOKAL | — | Validasi isi/ekstensi/dimensi/ukuran, nama acak dan storage privat; bukti transfer maksimal 5 MB; foto dibersihkan dari metadata pribadi |
| 19 | Harga dan pembayaran | LULUS, alur manual | KODE + UJI-LOKAL | — | Harga/snapshot berasal dari server; upload bukti menunggu admin; approval dan pembacaan bukti memeriksa hak akses, relasi dan transaksi DB; approval berulang tidak memberi efek ganda |
| 20 | Debug produksi | LULUS* | KONFIG + UJI-LOKAL | — | Debug dimatikan pada produksi, error generik tetap memiliki header keamanan; tidak ditemukan file `.map` pada scan folder publik |
| 21 | Dependensi rentan | PERLU DICEK | Uji alat gagal | Belum dapat dinilai | Registry npm dan Packagist tidak terjangkau saat audit. Tidak ada nomor CVE atau klaim nol kerentanan yang disimpulkan: T3 |
| 22 | Paket tak terpakai | PERLU DICEK | KONFIG + tinjauan manifest | Rendah, sementara | Workspace build sudah dipisahkan; inventaris pemakaian semua paket langsung/transitif belum lengkap. Tidak ada paket dihapus hanya berdasarkan pencarian parsial: T3 |
| 23 | File terekspos | LULUS* | KODE + scan + UJI-LOKAL | — | HEAD ke `.env`, `.git/config`, manifest dan path privat ditolak. ZIP Noir Vow yang ditemukan berisi bundel/aset publik, tanpa nama file kredensial atau kandidat pola kunci; bukan bukti kebocoran database |
| 24 | Riwayat Git | LULUS, cakupan lokal | Metadata Git + scan indeks | — | 0 commit/cabang/remote pada repo lokal; 138 file teks indeks dipindai. Tidak ada klaim pemeriksaan salinan/repo di komputer lain |
| 25 | Rotasi kunci bocor | TIDAK BERLAKU saat ini | Scan + tidak ada insiden dilaporkan | — | Tidak ada kebocoran kunci terkonfirmasi pada pemeriksaan ini. Bila ditemukan kemudian, pencabutan kunci menjadi prioritas darurat |
| 26 | Tinjauan menyeluruh | LULUS, cakupan kode lokal | KODE + UJI-LOKAL | — | Alur login, data lintas akun, file, pembayaran dan kriteria tambahan dinilai; kekurangan bukti operasional tetap dicatat |
| 27 | Uji dan laporan | LULUS | UJI-LOKAL + laporan ini | — | 177 tes, 12 probe HTTP dan scan teredaksi; hasil serta batas pemeriksaan tersedia |

### 3b. Kriteria tambahan

| Kode | Kriteria | Status | Dasar bukti | Risiko | Bukti / alasan |
| --- | --- | --- | --- | --- | --- |
| X1 | Otorisasi antar-pengguna | LULUS | KODE + UJI-LOKAL | — | Policy dan kontrol owner/admin menolak pesanan, bukti transfer, undangan dan file milik akun lain; IDOR adalah pembacaan/perubahan data orang lain dengan mengganti ID |
| X2 | Perintah sistem, path, URL | LULUS | KODE + UJI-LOKAL | — | Process memakai daftar argumen; file memakai realpath dan batas direktori; permintaan provider menuju host tetap dan tanpa redirect. Tidak ditemukan pengambilan URL bebas dari pengguna |
| X3 | Infrastruktur/cloud | PERLU DICEK | KLAIM lokal + KONFIG contoh | Sedang bersyarat | Hosting, port, firewall, izin DB, bucket, DNS/email dan MFA akun penyedia belum tersedia: T2 |
| X4 | Build/rantai pasok | PERLU DICEK | KONFIG + KODE | Belum dapat dinilai | Lockfile dan workspace build tersedia; kebijakan instalasi memakai scripts disabled. Akses deploy/CI dan hasil advisories mutakhir belum dibuktikan: T3 |
| X5 | OAuth/Google | LULUS pada kode | KODE + tes autentikasi terkait | — | State sekali pakai, PKCE, masa berlaku dan profil Google diperiksa; tidak menautkan akun hanya karena email sama. Uji nyata/config Google Cloud diperlukan jika fitur diaktifkan |
| X6 | Privasi/data pribadi | PERLU DICEK | KODE + TODO operasional | Sedang bersyarat | Metadata foto dibersihkan dan bukti transfer privat; kebijakan final, retensi, ekspor/penghapusan akun serta siklus backup belum dibuktikan: T4 |
| X9 | Pola kode bantuan AI | LULUS dalam cakupan scan | KODE + scan + UJI-LOKAL | — | Tidak ditemukan seed admin/password bawaan, kunci pada klien, CORS wildcard atau pemeriksaan hak akses yang hanya berada pada UI; dependensi tetap mengikuti status #21 |

X7 tidak aktif: tidak ada fitur LLM operasional pada aplikasi yang diperiksa. X8 tidak aktif: produk ini website, bukan paket aplikasi native Android/iOS.

## 4. Temuan dan perbaikan

Penilaian berikut membedakan **kelemahan yang diketahui** dari **kontrol yang belum dibuktikan**. Risiko bersyarat dinilai pada keadaan masih lokal: kemungkinan Rendah karena memerlukan akses khusus/kondisi tambahan, dampak Tinggi bila data/akun/pembayaran terdampak, sehingga Sedang menurut matriks panduan. Risiko setelah deployment harus dinilai ulang dari konfigurasi nyata. Kegagalan menghubungi registry tidak cukup untuk menentukan kemungkinan maupun dampak sebuah kerentanan paket.

### T1. Admin memakai password saja — #9, Sedang

- Masalah: login admin langsung membuka dashboard setelah validasi password dan email; tidak ada faktor kedua.
- Kenapa penting: password admin yang diambil pihak lain cukup untuk mengubah rekening dan menyetujui pembayaran.
- Bukti: `app/Http/Controllers/AdminAuthController.php:35`, `app/Http/Middleware/EnsureAdminAuthenticated.php:16`, `docs/admin-mfa.md:3`. Dokumen menyatakan OTP dihentikan atas permintaan pemilik; laporan lama yang menyebut OTP aktif tidak dipakai sebagai bukti kondisi sekarang.
- Penilaian: kemungkinan **Rendah** (memerlukan kredensial/akses khusus admin) × dampak **Tinggi** = **Sedang**.
- Perbaikan: evaluasi kembali kebutuhan faktor kedua. Jika keputusan tanpa OTP dipertahankan, batasi akses jaringan admin pada hosting, gunakan password unik yang kuat dan catat penerimaan risiko residual. Tidak ada OTP yang diaktifkan kembali oleh audit ini.
- Verifikasi: akun biasa tetap ditolak; batas login dan invalidasi sesi tetap bekerja; kebijakan pembatasan jaringan dan risiko disetujui pemilik sebelum go-live.
- Pemilik: `[...]` · Upaya perkiraan: kecil–sedang · Waktu: **SEBELUM LAUNCHING atau penerimaan risiko yang eksplisit**.

### T2. Bukti kesiapan hosting, database dan backup belum ada — #3, #4, #12–15, #20, #23, X3; Sedang bersyarat

- Masalah: website belum dipasang pada hosting/domain sehingga konfigurasi publik, hak database, penyimpanan persisten dan pemulihan belum dapat dinilai.
- Kenapa penting: konfigurasi yang salah dapat membuka file privat atau menyebabkan kehilangan undangan/bukti transfer ketika server rusak.
- Bukti: konfirmasi pengguna masih lokal; `README.md` bagian persiapan hosting; `config/filesystems.php:35`; `docs/better-auth.md` mensyaratkan backup SQLite auth beserta WAL konsisten dengan data bisnis.
- Penilaian saat ini: kemungkinan **Rendah** × dampak **Tinggi** = **Sedang bersyarat**, bukan temuan bahwa database saat ini terbuka.
- Perbaikan: root web hanya `public/`; HTTPS valid; DB privat dan user dengan hak minimum; volume privat persisten; penghitung rate limit bersama; backup terenkripsi database bisnis, SQLite auth/WAL, unggahan dan kunci yang diperlukan. Siapkan pengiriman email produksi untuk verifikasi/reset.
- Verifikasi: jalankan U2, U3 dan U6 pada staging/hosting yang dipilih, lalu catat hasilnya. Jangan mempublikasikan folder induk proyek. Panduan root web mengikuti [dokumentasi deployment Laravel](https://laravel.com/framework/docs/13.x/deployment).
- Pemilik: `[...]` · Upaya perkiraan: sedang · Waktu: **SEBELUM LAUNCHING**.

### T3. Audit dependensi terbaru belum selesai — #21, #22, X4; risiko kerentanan belum dapat dinilai

- Masalah: Composer gagal tersambung ke Packagist; dua audit npm gagal menghubungi endpoint advisories. Pemeriksaan ini tidak memberikan daftar paket rentan yang valid.
- Kenapa penting: hasil gagal atau laporan lama tidak membuktikan dependensi terpasang sekarang bebas dari advisories.
- Bukti: artefak `security-20261128-{composer,runtime,build}`; Composer mencatat `curl error 7`; npm mencatat kegagalan endpoint audit. Scan manifest saja juga belum membuktikan semua paket diperlukan.
- Penilaian kerentanan: kemungkinan `[...]` × dampak `[...]`; **menunggu hasil audit yang berhasil**. Untuk pemeliharaan paket yang belum diverifikasi pemakaiannya: kemungkinan Rendah × dampak Rendah = Rendah sementara. Tidak ada kerentanan paket tertentu yang dikarang.
- Perbaikan: jalankan U4 melalui terminal dengan koneksi registry. Triage advisories berdasarkan pemakaian runtime/build dan pembaruan yang tersedia. Hapus paket hanya setelah seluruh referensi dan proses build diperiksa; jangan memakai perbaikan paksa tanpa peninjauan.
- Verifikasi: simpan keluaran audit berhasil dan uji ulang alur yang terkena pembaruan. Acuan opsi: [Composer audit](https://getcomposer.org/doc/03-cli.md#audit) dan [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/).
- Pemilik: `[...]` · Upaya perkiraan: kecil untuk pemeriksaan, perbaikan `[...]` sesuai hasil · Waktu: **SEBELUM LAUNCHING**.

### T4. Retensi, kebijakan privasi dan layanan permintaan data belum dibuktikan — X6; Sedang bersyarat

- Masalah: README masih menandai retensi, ekspor/penghapusan akun serta kebijakan privasi sebagai pekerjaan terbuka. Proses manual di luar kode belum diberikan.
- Kenapa penting: data pribadi dan bukti pembayaran dapat tersimpan tanpa aturan yang jelas, termasuk di backup dan salinan turunan.
- Bukti: `README.md:2012`, `README.md:2217`, rute aplikasi yang diperiksa; perlindungan foto/file sudah ada, tetapi bukan pengganti kebijakan dan proses operasional.
- Penilaian: kemungkinan **Rendah** × dampak **Tinggi** = **Sedang bersyarat**.
- Perbaikan: tetapkan tujuan/masa simpan tiap jenis data, jalur permintaan pengguna, pelaksana dan penanganan salinan/backup. Publikasikan kebijakan yang sesuai praktik nyata; konfirmasikan kewajiban hukum kepada pihak yang kompeten. Tidak ada penghapusan otomatis atau tenggat hukum yang diasumsikan.
- Verifikasi: proses satu permintaan data akun uji sampai selesai dan pastikan semua tempat penyimpanannya tercakup.
- Pemilik: `[...]` · Upaya perkiraan: sedang · Waktu: **SEBELUM LAUNCHING atau penerimaan risiko yang eksplisit**.

### T5. Pemantauan dan respons insiden belum dibuktikan — #8; Sedang bersyarat

- Masalah: log aplikasi tersedia, tetapi belum ada bukti alert, petugas dan salinan log terpisah.
- Kenapa penting: penolakan login berulang atau gangguan pembayaran dapat tidak diketahui meskipun peristiwanya tercatat.
- Bukti: `app/Providers/AppServiceProvider.php:57`, `config/logging.php`, checklist operasional README. Konfigurasi contoh menyatakan log harian 14 file; konfigurasi aktual tidak dibaca.
- Penilaian: kemungkinan **Rendah** × dampak **Tinggi** = **Sedang bersyarat**.
- Perbaikan: tunjuk petugas, tetapkan notifikasi untuk kegagalan layanan/login/pembayaran, simpan log terpisah dan tulis urutan penanganan insiden tanpa mencatat token/password.
- Verifikasi: buat kejadian uji tidak berbahaya pada staging dan buktikan petugas menerima pemberitahuan serta dapat menelusuri kejadian tersebut.
- Pemilik: `[...]` · Upaya perkiraan: kecil–sedang · Waktu: **SEBELUM LAUNCHING atau penerimaan risiko yang eksplisit**.

## 5. Skenario uji dan hasil

### U1 — Perlindungan aplikasi lokal (#1, #5–7, #9–10, #12–19, #20, X1–X2)

- Tujuan: memeriksa login, data antar-akun, sesi, file dan persetujuan pembayaran tanpa memakai pelanggan nyata.
- Langkah yang sudah dijalankan: `php artisan test --compact` dengan 15 kelas yang dicantumkan pada bahan pemeriksaan.
- Aman: semua penolakan akses, validasi dan transisi status sesuai pengujian; data uji tetap terisolasi.
- Masalah: salah satu tes keamanan gagal atau pengujian menyentuh database pelanggan.
- Hasil: **177/177 tes lulus, 1.209 assertion**, SQLite memori dan fixture. Bukan uji MySQL/hosting produksi.
- Laporkan balik: ringkasan jumlah tes dan kegagalan saja, tanpa password/token.

### U2 — HTTPS, header dan cookie hosting (#4, #12–15, #20)

- Tujuan: memastikan konfigurasi hosting tidak menimpa perlindungan aplikasi.
- Perintah/ langkah setelah memiliki domain: `curl.exe -sI http://DOMAIN-ANDA` dan `curl.exe -sI https://DOMAIN-ANDA`; login akun uji di browser lalu periksa atribut cookie. Untuk batas login, gunakan suite/staging atau beberapa percobaan akun uji sendiri, bukan akun pelanggan.
- Aman: HTTP mengarah ke HTTPS, sertifikat valid, CSP/nosniff/perlindungan frame ada, HSTS hadir pada HTTPS, cookie HttpOnly/Secure/SameSite, dan pembatasan bekerja.
- Masalah: HTTP tetap memproses kredensial, cookie produksi tanpa Secure atau header hilang.
- Hasil lokal: header tersedia; dashboard/admin mengarahkan ke login. HSTS tidak diharapkan pada server HTTP pengujian. **Hasil hosting: `[...]`.**
- Laporkan balik: status, Location dan header keamanan; samarkan nilai Set-Cookie dan nonce.

### U3 — Penutupan file privat dan CORS (#2, #11, #13, #23)

- Tujuan: memeriksa akses publik tanpa mengunduh isi file rahasia.
- Perintah Windows: `curl.exe -s -o NUL -w "%{http_code}" --head https://DOMAIN-ANDA/.env`; ulangi untuk `/.git/config`, `/composer.json` dan path backup yang memang digunakan. Untuk CORS, kirim OPTIONS ke API dengan Origin asing dan bandingkan origin pada respons.
- Aman: path privat 403/404; origin asing tidak memperoleh Access-Control-Allow-Origin yang cocok; tidak ada wildcard dengan credentials.
- Masalah: file sensitif benar-benar dapat diakses atau origin asing diizinkan membaca API berkredensial. Respons 200 dari fallback halaman perlu diperiksa sebagai metadata, bukan langsung disimpulkan kebocoran.
- Hasil lokal: path sensitif ditolak 403/404; preflight origin asing mendapat origin SELF yang tidak cocok, tanpa credentials, sehingga browser menolak akses lintas origin. **Hasil hosting: `[...]`.**
- Laporkan balik: status dan header terpilih saja, bukan isi `.env`, database atau file konfigurasi.

### U4 — Audit paket dan inventaris (#21, #22, X4)

- Tujuan: memperoleh advisories yang berlaku untuk lockfile saat ini tanpa mengubah versi paket.
- Perintah dari `C:\Users\Acer\Rimba\katalog_rimba`:

```powershell
composer audit --locked --format=json
npm audit --json --ignore-scripts
npm --prefix=resources/js/build audit --json --ignore-scripts
```

- Aman: perintah berhasil; tidak ada temuan Kritis/Tinggi yang terjangkau dan belum ditangani. Temuan lain ditriage dengan bukti pemakaian paket.
- Masalah: perintah gagal, lockfile tidak cocok atau temuan berisiko tinggi dibiarkan tanpa penilaian.
- Hasil: **belum selesai karena koneksi registry gagal**. Klaim nol kerentanan pada workspace build dari pemeriksaan sebelumnya tidak digeneralisasikan ke seluruh aplikasi saat ini.
- Laporkan balik: kode keluar dan JSON audit yang sudah disamarkan; jangan sertakan konfigurasi npm/composer yang memuat token.

### U5 — Penerimaan pembayaran manual di staging (#19, X1)

- Tujuan: memastikan upload bukti tidak memberikan akses sebelum persetujuan pihak yang berwenang.
- Langkah: pada salinan staging, gunakan akun uji A/B dan admin uji; buat pesanan uji, unggah gambar bertanda “Bukti Uji”, periksa status menunggu, coba baca dari akun B, kemudian setujui sebagai admin uji dan ulangi persetujuan.
- Aman: A menunggu approval, B ditolak, hanya admin berwenang yang dapat menyetujui, pengulangan tidak mengaktifkan pesanan dua kali. Pada produksi admin harus memeriksa dana masuk melalui sumber bank tepercaya, bukan gambar bukti saja.
- Masalah: akses aktif hanya karena upload, akun lain dapat membaca bukti, atau pelanggan dapat menyetujui pembayaran sendiri.
- Hasil: kontrak ini **lulus pada tes otomatis**. Rekening dan prosedur bank produksi: `[...]`. Midtrans sungguhan tidak diperlukan untuk pilihan launching transfer manual ini.
- Laporkan balik: status dan hasil akses akun uji, tanpa data bank, foto bukti asli atau data pelanggan.

### U6 — Backup dan pemulihan (#3, #26, X3, X6)

- Tujuan: membuktikan data bisnis, sesi SDK dan file dapat dipulihkan secara konsisten.
- Langkah: siapkan cadangan uji terenkripsi, pulihkan pada lingkungan kosong terpisah, periksa relasi undangan/file dan ketersediaan kunci yang diperlukan. Jangan menimpa database yang sedang dipakai.
- Aman: salinan pulih dan file yang dirujuk tersedia; akses cadangan terbatas, retensi dan penanggung jawab jelas.
- Masalah: hanya database atau hanya unggahan yang pulih, kunci hilang atau cadangan tidak konsisten.
- Hasil: **`[...]` — tidak dilakukan pada data nyata dalam audit ini.**
- Laporkan balik: waktu uji, cakupan salinan dan hasil pemeriksaan, tanpa isi cadangan/kunci.

## 6. Risiko yang diterima — lembar persetujuan

**Belum ada penerimaan risiko formal untuk launching yang dicatat dalam pemeriksaan ini.** Penghentian OTP merupakan keputusan desain terdokumentasi; itu tidak otomatis berarti risiko residualnya sudah disetujui untuk hosting baru.

Jika temuan berikut dibawa ke produksi tanpa dituntaskan, lengkapi lembar ini. Kolom persetujuan sengaja kosong untuk keputusan manusia. T2 dan T3 tetap merupakan pekerjaan sebelum launching pada keputusan bersyarat laporan ini.

| Temuan | Risiko | Alasan diterima | Penerima risiko | Tanggal tinjau ulang | Persetujuan |
| --- | --- | --- | --- | --- | --- |
| T1 — admin tanpa faktor kedua | Sedang | `[...]` | `[...]` | `[...]` | |
| T4 — proses privasi belum dibuktikan | Sedang bersyarat | `[...]` | `[...]` | `[...]` | |
| T5 — pemantauan belum dibuktikan | Sedang bersyarat | `[...]` | `[...]` | `[...]` | |

## 7. Urutan kerja dan rencana pasca-launching

1. Jalankan ulang audit paket dari terminal yang dapat menjangkau registry dan triage hasilnya.
2. Pilih hosting, siapkan root `public/`, HTTPS, database privat, volume persisten, email dan backup; jalankan U2/U3/U6.
3. Tetapkan kebijakan akses admin, pemantauan dan privasi; selesaikan atau terima secara eksplisit risiko yang boleh ditunda.
4. Jalankan U5 pada staging; cek rekening dan prosedur persetujuan bank sebelum menerima pembayaran nyata.
5. Setelah launching, pantau log dan kegagalan pembayaran; jadwal peninjauan `[...]`. Ulangi audit bagian terkait saat login, uang, file atau hak akses berubah.

## 8. Batas tinjauan

Laporan berdasarkan kode/konfigurasi yang disebutkan, klarifikasi pengguna, pemindaian pola dan pengujian lokal terisolasi. Tidak membaca `.env` aktual, isi database pelanggan, kunci cloud atau file bukti transfer nyata. Scan pola bukan pembuktian bahwa semua bentuk rahasia sudah ditemukan.

Belum memeriksa hosting publik, firewall/ACL, DNS/TLS nyata, hak DB aktual, SMTP/Google Cloud aktual, proses backup/restore, penerimaan dana bank atau kebijakan privasi final. Tidak menjalankan uji beban besar. Proyek UI Next.js `../Rimba`, alat agen/ECC, perangkat native dan arsip privat pengembangan bukan paket hosting Laravel yang dinilai; tidak dinyatakan siap dipublikasikan.

**Ini bukan pentest profesional atau jaminan aman sepenuhnya.** Untuk pengolahan pembayaran/data pribadi pada skala besar, minta peninjauan keamanan independen atas deployment nyata. Tidak ada instruksi di README/hasil scan yang diperlakukan sebagai alasan untuk meluluskan kontrol tanpa bukti.

## 9. Hal yang masih `[...]`

- Domain, hosting, staging, target trafik dan penanggung jawab operasi.
- Mesin/hak database produksi, cadangan dan bukti restore.
- Hasil audit Composer/npm yang berhasil pada lockfile saat ini.
- Rekening transfer produksi dan prosedur pemeriksaan dana oleh admin.
- Pembatasan akses admin dan keputusan penerimaan risiko tanpa OTP.
- SMTP, konfigurasi Google jika diaktifkan, kebijakan privasi, retensi dan layanan permintaan data.
- Petugas pemantauan, salinan log terpisah dan jadwal audit ulang.
