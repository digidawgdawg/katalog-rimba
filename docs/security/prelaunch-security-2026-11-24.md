# Laporan Sementara Keamanan Pra-Launching — Rimba

Tanggal pemeriksaan: 24 November 2026. Panduan: [cek keamanan pra launching.md](<../../../cek keamanan pra launching.md>). Cakupan utama: aplikasi Laravel `katalog_rimba`. Metode: tinjauan kode, konfigurasi yang tidak mengandung rahasia, dan pengujian lokal terisolasi.

## 1. Ringkasan untuk pemilik produk

**Keputusan menurut klasifikasi panduan: BOLEH LAUNCHING DENGAN CATATAN — bersyarat, belum merupakan persetujuan deployment.** Tidak ditemukan kegagalan Kritis atau Tinggi pada alur yang diperiksa. Ada kekurangan berisiko Sedang pada pengamanan admin, kompatibilitas verifikasi notifikasi Midtrans setelah pemisahan kunci, dan kerahasiaan keberadaan email pelanggan. Konfigurasi hosting, pemulihan backup, pemantauan, dan hasil audit dependensi belum terbukti. Selesaikan pemeriksaan tersebut dan perbaiki temuan, atau catat persetujuan manusia atas risiko yang memang boleh diterima, sebelum menggunakan laporan ini sebagai dasar peluncuran. **Belum ada risiko yang diterima oleh pemilik produk.**

Rekap 27 kriteria: **14 LULUS · 5 GAGAL · 8 PERLU DICEK · 0 TIDAK BERLAKU**. Tujuh kriteria tambahan dinilai; dua lainnya tidak berlaku pada aplikasi yang diperiksa. Status GAGAL mencakup kekurangan Sedang/Rendah, bukan berarti ditemukan pengambilalihan sistem.

Hasil penting:

- Suite keamanan terpilih: **180 tes, 179 lulus, 1 gagal, 1.154 assertion**. Kegagalan adalah assertion URL iframe preview yang tertinggal; bukan bukti bahwa header keamanan dilewati.
- Dua uji diagnostik tambahan: **2/2 berjalan sesuai observasi, 16 assertion**. Keduanya mengonfirmasi kekurangan email dan Midtrans; angka ini bukan bukti kedua fitur sudah aman.
- Pemindaian pola rahasia pada **2.871 berkas** tidak menemukan kecocokan. Ini pemindaian pola terbatas, bukan pembuktian tidak ada rahasia di seluruh sistem.
- `composer audit` dan `npm audit` **gagal mengakses registry**. Tidak ada kesimpulan bebas kerentanan dan tidak ada nomor CVE yang dikarang.
- Audit ini tidak memperbaiki kode aplikasi, memasang paket, menjalankan migrasi pada database pelanggan, melakukan pembayaran nyata, mengganti kunci, atau melakukan deployment. Berkas yang ditambahkan hanya laporan dan probe diagnostik lokal.

Bahan diperiksa: controller autentikasi/admin/Google/pesanan/pembayaran/undangan/media/template, policy dan middleware terkait, provider autentikasi/rate limiter, validasi, sanitasi impor ZIP, penyajian foto, konfigurasi, route, manifest/lockfile, dokumentasi keamanan sebelumnya, dan tes terkait. Bahan yang belum tersedia: domain/staging `[...]`, konfigurasi hosting/proxy `[...]`, izin/jaringan database `[...]`, bukti restore `[...]`, pengaturan akun penyedia `[...]`, pipeline deployment `[...]`, dan penerima risiko `[...]`.

Langkah darurat: tidak ada indikasi kebocoran kunci aktif atau kompromi yang ditemukan pada bahan yang diperiksa. Aktivitas akun dan log produksi tidak diperiksa, sehingga ini bukan penyangkalan bahwa insiden mungkin pernah terjadi.

## 2. Profil aplikasi dan asumsi

- Aplikasi utama memakai **Laravel 13.39.0**, autentikasi sesi Laravel, database MySQL pada konfigurasi lokal, serta renderer undangan React yang dibundel. Folder `Rimba` yang berisi koleksi UI Next.js bukan aplikasi produksi utama dalam cakupan ini.
- Ada akun pelanggan/admin, data per pemilik, foto/video, RSVP, checkout, transfer manual, dan integrasi Midtrans. Isi undangan yang diterbitkan memang ditujukan untuk diakses melalui tautan publik; ini berbeda dengan dashboard dan bukti transfer yang harus privat.
- **Laravel Fortify belum terpasang.** Library autentikasi yang aktif tetap milik Laravel, dengan provider pelanggan terpisah. Jangan melabeli implementasi sekarang sebagai Fortify atau Better Auth.
- Konfigurasi efektif yang diperiksa secara terbatas: lingkungan `local`, debug mati, sesi database, HttpOnly aktif, SameSite Lax, enkripsi payload sesi mati, cookie Secure mati pada HTTP lokal, CORS tanpa wildcard/tanpa kredensial lintas origin, Google login mati. Nilai lokal ini **tidak membuktikan keadaan produksi**. Rahasia, hostname database, alamat email pelanggan, dan isi `.env` tidak dicetak.
- Pengujian memakai SQLite `:memory:`, email array/fake, sesi array, dan respons provider palsu. Tidak ada pengujian langsung terhadap Midtrans atau infrastruktur produksi.
- Tidak ada baseline commit untuk mengatribusikan asal masalah. Sejumlah keterbatasan sudah tercatat pada README dan laporan login 23 November; laporan ini tidak menganggapnya sebagai regresi baru.

Dasar bukti: **KODE** = implementasi dibaca; **KONFIG** = konfigurasi dibaca/metadata efektif diperiksa; **UJI-LOKAL** = dijalankan dalam lingkungan tes; **UJI-STAGING/PRODUKSI** = belum tersedia; **KLAIM** = pernyataan tanpa bukti eksekusi. Tidak ada status lulus yang hanya berdasarkan klaim.

Istilah: autentikasi memastikan siapa yang login; otorisasi menentukan data/tindakan yang boleh diakses. Hash adalah representasi satu arah untuk menyimpan kata sandi. Rate limiting membatasi jumlah permintaan. XSS adalah input yang berubah menjadi skrip di browser; CSRF adalah permintaan perubahan yang dibuat melalui sesi pengguna tanpa kehendaknya. CORS mengatur situs browser yang boleh membaca API. CSP membatasi sumber konten/skrip. IDOR adalah akses data orang lain dengan mengganti identitas objek. Webhook adalah notifikasi antarsistem; idempotensi memastikan notifikasi berulang tidak menggandakan perubahan. MFA adalah verifikasi lebih dari kata sandi. OAuth adalah alur login melalui penyedia seperti Google; PKCE mengikat pertukaran kode login ke permintaan awal. SSRF adalah pemaksaan server mengakses alamat yang tidak semestinya.

## 3. Checklist

### 3a. 27 kriteria inti

Risiko adalah risiko sisa/temuan yang dirujuk. Tanda “—” tidak berarti risiko nol; tidak ada kegagalan yang ditetapkan pada bagian itu. Status runtime yang lulus tetap mencantumkan **belum diuji di lingkungan nyata**, karena uji lokal tidak mencakup hosting.

| No | Kriteria | Status | Dasar bukti | Risiko | Bukti / alasan |
| --- | --- | --- | --- | --- | --- |
| 1 | Autentikasi | GAGAL | KODE, UJI-LOKAL | Sedang — T3 | Guard/provider pelanggan menolak akun admin; sesi diganti saat login dan email diverifikasi. Namun respons registrasi membedakan email terdaftar. |
| 2 | Kunci API tersembunyi | LULUS pada bahan dipindai | KODE, KONFIG | — | Kunci provider dibaca server; tidak ada kecocokan pada pemindaian pola terbatas. Nilai environment nyata dan semua salinan eksternal tidak diaudit. |
| 3 | Database aman | PERLU DICEK | KODE, KONFIG | Sedang bersyarat — O1 | Query memakai ORM dan pembatasan pemilik. Firewall, akun berizin minimum, enkripsi backup, dan pemulihan database produksi belum dibuktikan. |
| 4 | HTTPS | LULUS (belum diuji di lingkungan nyata) | KODE, KONFIG, UJI-LOKAL | O1 | Middleware mengarahkan ke HTTPS bila APP_URL benar, dan menambah HSTS pada produksi HTTPS. Terminasi TLS/proxy belum diperiksa. |
| 5 | Hash kata sandi | LULUS | KODE, KONFIG, UJI-LOKAL | — | Cast hashed Laravel/bcrypt, validasi kata sandi baru, dan penolakan byte NUL/panjang yang terpotong untuk pelanggan. |
| 6 | Validasi server | LULUS | KODE, UJI-LOKAL | — | FormRequest/controller membatasi tipe, panjang, ID, tautan, paket dan media; harga tidak dipercaya dari browser. |
| 7 | Pencegahan XSS | LULUS pada jalur diperiksa | KODE, UJI-LOKAL | — | Escape Blade/React, JSON dengan JSON_HEX_*, sanitizer impor template, CSP bernonce. Data teks pelanggan diuji. |
| 8 | Log dan pemantauan | PERLU DICEK | KODE | Sedang bersyarat — O2 | Login gagal/berhasil, logout, reset dan tindakan admin tertentu dicatat dengan ID. Penyimpanan log terpisah, alert, penanggung jawab dan retensi belum terbukti. |
| 9 | Pengamanan admin | GAGAL | KODE, UJI-LOKAL | Sedang — T1 | Middleware memeriksa admin/verifikasi/idle timeout dan akun biasa ditolak. Login hanya kata sandi, belum MFA; limiter belum memiliki batas per akun lintas IP. |
| 10 | Query berparameter | LULUS pada jalur diperiksa | KODE | — | Eloquent/query builder; pencarian app/routes tidak menemukan eksekusi query mentah yang merangkai input pengguna. Ini bukan pembuktian semua kemungkinan query di dependency. |
| 11 | Environment dan repo | LULUS pada working tree diperiksa | KODE, KONFIG | — | `.env` diabaikan Git; tidak ditemukan berkas environment sensitif terlacak selain contoh. Tidak ada kecocokan pola rahasia pada pemindaian yang dilakukan. Produksi terpisah belum diperiksa. |
| 12 | Rate limiting | LULUS (belum diuji di lingkungan nyata) | KODE, UJI-LOKAL | T1 untuk penguatan tambahan | Login pelanggan punya batas global akun + akun/IP + IP. Registrasi, reset, API/RSVP dan upload dibatasi. Kunci cache dan IP pada proxy produksi belum dibuktikan. |
| 13 | CORS | LULUS (belum diuji di lingkungan nyata) | KODE, KONFIG, UJI-LOKAL | O1 | Origin eksplisit, tanpa wildcard, credentials false; origin asing ditolak pada tes. |
| 14 | Header keamanan | LULUS (belum diuji di lingkungan nyata) | KODE, UJI-LOKAL | O1 | CSP nonce, nosniff, pembatasan frame, Referrer/Permissions Policy, HSTS bersyarat produksi. Inline style masih diizinkan untuk renderer/motion; skrip tidak memakai izin inline menyeluruh. |
| 15 | Sesi/cookie | LULUS (belum diuji di lingkungan nyata) | KODE, KONFIG, UJI-LOKAL | O1 | Secure/HttpOnly dipaksa di produksi, SameSite, rotasi sesi, timeout admin, remember 30 hari, serta pencabutan sesi karena perubahan hash diuji. |
| 16 | CSRF dan perubahan lewat GET | GAGAL terbatas | KODE, UJI-LOKAL | Rendah — T5 | Form mutasi dilindungi CSRF; hanya webhook Midtrans dikecualikan dan diautentikasi tersendiri. GET order masih dapat menulis snapshot rekening pesanan lama. |
| 17 | Pemulihan kata sandi | LULUS pada kontrol token/sesi | KODE, UJI-LOKAL | O6 untuk pengukuran waktu | Broker pelanggan terpisah, token hash/TTL 60 menit/sekali pakai, respons teks generik, remember token diputar, sesi lama ditolak pada permintaan berikutnya. Latensi pengiriman email belum diuji di staging. |
| 18 | Upload | LULUS pada jalur diperiksa | KODE, UJI-LOKAL | — | MIME/ekstensi/ukuran/dimensi dibatasi; path privat dibatasi dengan realpath; ZIP menolak traversal, symlink, executable dan ekspansi berlebih. Foto publik dibersihkan dari metadata lokasi, tanpa fallback ke asli. |
| 19 | Harga/pembayaran | GAGAL terbatas | KODE, UJI-LOKAL, dokumentasi provider | Sedang — T2 | Harga/snapshot server, kepemilikan, GET status tepercaya, pencocokan jumlah/jenis/transaksi, locking dan idempotensi tersedia. Pemisahan Signature Secret Key Midtrans belum didukung. |
| 20 | Debug produksi | LULUS (belum diuji di lingkungan nyata) | KODE, KONFIG, UJI-LOKAL | O1 | Debug dipaksa mati oleh middleware produksi; supervisor pengembangan menolak produksi. Cache konfigurasi dan error sebelum bootstrap pada hosting belum diperiksa. |
| 21 | Advisory dependency | PERLU DICEK | KONFIG, percobaan alat | Sedang bersyarat — O3 | Lockfile ada; Composer/npm audit gagal koneksi registry. Tidak ada hasil advisory yang dapat dinilai. |
| 22 | Paket tidak terpakai | GAGAL | KODE, KONFIG | Rendah — T4 | `better-auth` terdaftar sebagai dependency utama tetapi tidak ditemukan integrasi/import pada jalur aplikasi utama. Library tersebut tidak mengamankan login Laravel saat ini. |
| 23 | Berkas terekspos | PERLU DICEK | KODE, KONFIG | Sedang bersyarat — O1 | Document root produksi belum dibuktikan. ZIP publik Noir Vow berisi aset web, bukan temuan backup rahasia berdasarkan metadata/tipe isinya. Perlu uji HTTP hosting. |
| 24 | Riwayat Git | PERLU DICEK | KONFIG, pemeriksaan lokal | Sedang bersyarat — O3 | Repo aplikasi memiliki 0 commit; tidak ada riwayat yang dapat dipindai. Gitleaks tidak tersedia; riwayat remote/clone lain belum diberikan. |
| 25 | Rotasi/insiden kunci | PERLU DICEK | KODE, dokumentasi yang tersedia | Sedang bersyarat — O3 | Tidak ditemukan indikasi kunci aktif bocor dalam pemeriksaan terbatas. Runbook, pemilik, inventaris dan bukti latihan rotasi belum tersedia; pemisahan kunci Midtrans terkait T2. |
| 26 | Review menyeluruh | PERLU DICEK | KODE, UJI-LOKAL | O1–O6 | Alur sensitif dan penyalahgunaan lintas pemilik diperiksa, tetapi infrastruktur, restore, alert, dependensi dan layanan nyata belum terverifikasi. |
| 27 | Pengujian/laporan | PERLU DICEK | UJI-LOKAL, laporan ini | Rendah — O5 | Laporan dan bukti lokal tersedia. Satu assertion suite tertinggal serta uji staging/produksi masih terbuka. |

### 3b. Kriteria tambahan

| Kode | Kriteria | Status | Dasar bukti | Risiko | Bukti / alasan |
| --- | --- | --- | --- | --- | --- |
| X1 | Otorisasi antar pengguna | LULUS pada jalur diperiksa | KODE, UJI-LOKAL | — | Policy/order scope, editor/media/receipt/proof dan penolakan akses admin diperiksa. Mengganti ID tidak memberi hak kepemilikan. |
| X2 | Path, SSRF dan redirect | LULUS pada jalur diperiksa | KODE, UJI-LOKAL | — | PrivateFilePath, TrustedHttpsUrl, sanitizer ZIP, provider HTTPS tetap tanpa redirect, validasi origin renderer dan pemeriksaan postMessage origin/source/channel. |
| X3 | Infrastruktur/cloud | PERLU DICEK | KODE; konfigurasi produksi belum tersedia | Sedang bersyarat — O1/O2 | Port database/SSH, storage, IAM/MFA hosting, DNS email dan proxy belum diperiksa. |
| X4 | Rantai pasok/build/deploy | PERLU DICEK, dinilai bersyarat | KONFIG | Sedang bersyarat — O3 | Composer/npm dan lockfile tersedia; pipeline, izin deploy serta kebijakan secret build belum diberikan. Tidak ditemukan script CDN eksternal pada view Blade yang dicari; tidak menyimpulkan bahwa pipeline produksi sudah tersedia. |
| X5 | OAuth Google | PERLU DICEK sebelum diaktifkan | KODE, KONFIG | Sedang bersyarat — O6 | Fitur mati. State acak sekali pakai, email provider terverifikasi dan penolakan pengaitan email otomatis tersedia; belum PKCE atau TTL state khusus. |
| X6 | Privasi/data pribadi | PERLU DICEK | KODE, dokumentasi | Sedang — O4 | Foto/bukti dipisahkan, metadata foto dibersihkan dan hadiah tersembunyi dikeluarkan dari payload publik. Kebijakan masih draf, kontak/proses penghapusan/retensi belum diputuskan. |
| X9 | Kode dibantu AI | PERLU DICEK | KODE, UJI-LOKAL | O3/O5 | Tidak ditemukan bypass kepemilikan pada jalur diuji. Verifikasi advisory/asal dependency dan semua output deploy belum selesai. |

X7 tidak diaktifkan: tidak ditemukan fitur produk yang memanggil LLM pada aplikasi utama yang diperiksa. X8 tidak diaktifkan: aplikasi yang diperiksa adalah web responsif, bukan paket aplikasi native.

## 4. Temuan dan perbaikan

Risiko mengikuti matriks panduan. Penilaian bersyarat pada O1–O6 adalah estimasi atas kesenjangan verifikasi, bukan klaim kerentanan produksi sudah terbukti. Pemilik seluruh pekerjaan masih `[...]`.

### T1. Login admin belum memakai MFA — #9, Sedang

- **Masalah/bukti:** [AdminAuthController.php](../../app/Http/Controllers/AdminAuthController.php#L24) langsung membuat sesi sesudah kata sandi dan verifikasi email. Tidak ada langkah MFA. [AppServiceProvider.php](../../app/Providers/AppServiceProvider.php#L71) membatasi lima permintaan per email/IP dan 20 per IP, tetapi belum menggabungkan percobaan satu akun dari IP berbeda.
- **Dampak:** jika kata sandi admin dicuri, belum ada faktor kedua yang menghentikan akses ke data pelanggan dan persetujuan transfer. Ini bukan bypass login yang ditemukan.
- **Penilaian:** kemungkinan **Rendah** (memerlukan kredensial admin atau kondisi serangan tambahan) × dampak **Tinggi** = **Sedang**.
- **Perbaikan:** wajibkan MFA admin, sediakan pemulihan yang aman, dan tambahkan batas akun lintas IP dengan penundaan yang tidak membuat akun mudah dikunci orang lain. Ikuti strategi Laravel/Fortify yang sudah dipilih; jangan menganggap paket npm Better Auth mengimplementasikannya.
- **Verifikasi:** akun admin dengan kata sandi benar tetap tidak bisa masuk tanpa faktor kedua; pemulihan, perubahan MFA dan limiter lintas IP diuji dengan akun fixture.
- **Pemilik:** `[...]` · **Upaya:** sedang, perkiraan · **Waktu:** SEBELUM LAUNCHING, atau penerimaan risiko tertulis untuk penundaan.

### T2. Verifikasi notifikasi Midtrans memakai satu kunci untuk dua fungsi — #19, Sedang

- **Masalah/bukti:** [PaymentController.php:97](../../app/Http/Controllers/PaymentController.php#L97) memakai `services.midtrans.server_key` untuk tanda tangan; [services.php:13](../../config/services.php#L13) belum mempunyai konfigurasi Signature Secret Key. Dokumentasi resmi menyebut pemisahan kunci sejak 28 Oktober 2026. Integrasi lama dapat tetap berjalan selama nilai kuncinya masih sama; setelah rotasi/pembuatan Server Key baru keduanya dapat berbeda. [Midtrans Access Keys](https://docs.midtrans.com/docs/access-keys).
- **Konfirmasi lokal:** notifikasi fixture yang ditandatangani kunci signature terpisah ditolak 403 sebelum GET status provider; fixture bertanda tangan Server Key diterima dan status diverifikasi lewat API palsu. Probe ada di [PrelaunchAuditProbeTest.php](../../storage/framework/testing/security-prelaunch-2026-11-24/PrelaunchAuditProbeTest.php).
- **Dampak:** pembaruan pembayaran yang sah dapat tertunda sesudah pergantian kunci. Tidak ditemukan cara meloloskan pembayaran palsu; GET status server, pencocokan jumlah/transaksi dan idempotensi tetap bekerja. Kondisi kunci merchant asli belum diperiksa.
- **Penilaian:** kemungkinan **Sedang** (merchant baru atau kunci dipisahkan/dirotasi) × dampak **Sedang** (sinkronisasi layanan terganggu) = **Sedang**.
- **Perbaikan:** pisahkan secret verifikasi dari Server Key API, pertahankan perbandingan konstan dan GET status server. Jika perlu transisi dua signature secret, batasi masa transisinya dan dokumentasikan penghapusan kunci lama. Jangan menonaktifkan autentikasi webhook.
- **Verifikasi:** sandbox dengan dua kunci berbeda, signature salah, notifikasi berulang, status lama, jumlah salah, dan kegagalan provider. Jangan mencetak nilai kunci.
- **Catatan sumber:** halaman webhook lama masih mencontohkan Server Key; halaman Access Keys secara khusus menerangkan migrasi dan kompatibilitas lama. Karena itu kondisi merchant harus diverifikasi, bukan diasumsikan semua pembayaran sekarang gagal. QRIS saat ini hanya mendukung IDR menurut [referensi resmi QRIS](https://docs.midtrans.com/reference/qris); ketiadaan field currency eksplisit pada validator tidak dinyatakan sebagai celah penukaran mata uang yang terbukti.
- **Pemilik:** `[...]` · **Upaya:** kecil–sedang, perkiraan · **Waktu:** SEBELUM mengaktifkan Midtrans atau mengganti kunci; sebelum launching bila Midtrans dipakai.

### T3. Pendaftaran membocorkan apakah email sudah terdaftar — #1, Sedang

- **Masalah/bukti:** [AuthController.php:27](../../app/Http/Controllers/AuthController.php#L27) memakai `unique:users`. Probe lokal mendapatkan 422 dengan error email untuk akun fixture yang ada, sedangkan alamat baru melanjutkan ke verifikasi email. Batas enam registrasi per menit/IP mengurangi kecepatan, bukan menghilangkan perbedaan ini.
- **Dampak:** pihak luar bisa mengetahui keanggotaan suatu email pada Rimba. Tidak membuktikan kata sandi, isi akun atau foto dapat diambil.
- **Penilaian:** kemungkinan **Tinggi** (form publik) × dampak **Rendah** (informasi keberadaan akun) = **Sedang**.
- **Perbaikan:** rancang awal registrasi dengan respons seragam dan konfirmasi kepemilikan melalui email. Pertahankan indeks unik, normalisasi email dan limiter; sekadar mengganti teks error masih menyisakan perbedaan alur/sesi.
- **Verifikasi:** alamat fixture yang ada/tidak ada memberi respons publik seragam tanpa membocorkan sesi atau status akun; pemilik alamat tetap dapat mendaftar atau memulihkan akun dengan benar.
- **Pemilik:** `[...]` · **Upaya:** sedang, perkiraan · **Waktu:** SEBELUM LAUNCHING, atau penerimaan risiko tertulis.

### T4. Dependency Better Auth tidak terhubung ke aplikasi — #22, Rendah

- **Masalah/bukti:** [package.json:20](../../package.json#L20) mencantumkan `better-auth`; pencarian referensi pada app/resources/routes/config/tests tidak menemukan integrasinya. Login aktif adalah Laravel. Dokumentasi pilihan library sebelumnya juga menyebut Fortify belum terpasang.
- **Dampak:** paket dan rantai dependency tambahan harus tetap dipelihara tanpa memberikan perlindungan login yang diharapkan. Tidak ditemukan advisory spesifik; paket tidak dinyatakan berbahaya atau aktif menangani data pelanggan.
- **Penilaian:** kemungkinan **Rendah** (dampak keamanan membutuhkan masalah dependency tambahan) × dampak **Rendah** pada pemakaian yang tidak terintegrasi = **Rendah**.
- **Perbaikan:** konfirmasi penggunaan di target build/deploy, lalu hapus dependency dan perbarui lockfile melalui package manager bila memang tidak diperlukan. Jangan menghapus dependency lain hanya karena namanya tidak ditemukan pada pencarian ini.
- **Verifikasi:** build aplikasi/renderer serta tes terkait tetap lulus, lockfile konsisten, dan pohon dependency tidak lagi memuat paket yang dihapus.
- **Pemilik:** `[...]` · **Upaya:** kecil, perkiraan · **Waktu:** SEBELUM LAUNCHING disarankan; dapat SESUDAH dengan persetujuan.

### T5. GET detail pesanan dapat menulis snapshot rekening lama — #16, Rendah

- **Masalah/bukti:** [OrderController.php:75](../../app/Http/Controllers/OrderController.php#L75) memanggil `accountFor()` ketika menampilkan pesanan manual; [ManualTransferPayments.php:23](../../app/Services/ManualTransferPayments.php#L23) menyimpan snapshot jika belum ada. Pesanan checkout baru sudah menyimpan snapshot melalui POST, sehingga masalah terbatas pada data lama/tidak lengkap.
- **Dampak:** membaca halaman bukan operasi murni baca. Tidak ditemukan perubahan menjadi lunas, transfer uang, atau akses lintas pemilik melalui kondisi ini; otorisasi detail pesanan tetap berlaku.
- **Penilaian:** kemungkinan **Rendah** (memerlukan pesanan lama tanpa snapshot) × dampak **Rendah** (penulisan field internal terbatas) = **Rendah**.
- **Perbaikan:** pindahkan pengisian snapshot lama ke migrasi data terkontrol atau tindakan POST yang diotorisasi; fungsi pembacaan hanya mengembalikan nilai. Jangan mengubah rekening yang sudah disepakati pada pesanan lama secara massal tanpa aturan migrasi.
- **Verifikasi:** membuka detail pesanan dua kali tidak menulis database; checkout dan konfirmasi manual tetap menyimpan snapshot yang benar.
- **Pemilik:** `[...]` · **Upaya:** kecil–sedang, perkiraan · **Waktu:** SEBELUM LAUNCHING disarankan; dapat SESUDAH dengan persetujuan.

### O1–O6. Bukti yang masih diperlukan

| ID | Bagian / masalah | Penilaian bersyarat | Perbaikan dan bukti selesai | Pemilik / upaya / waktu |
| --- | --- | --- | --- | --- |
| O1 | Hosting, database, HTTPS, cookie, CORS, debug dan berkas publik belum diuji pada deployment sebenarnya | Rendah × Tinggi = Sedang; salah konfigurasi belum terbukti | Verifikasi root hanya `public/`, TLS/proxy, cache konfigurasi produksi, header/cookie, penolakan file sensitif, port/izin DB, storage privat dan restore ke database terpisah | `[...]` / sedang, perkiraan / SEBELUM LAUNCHING |
| O2 | Pemantauan operasional belum terbukti | Rendah × Tinggi = Sedang; kegagalan deteksi memerlukan insiden tambahan | Tetapkan penanggung jawab, retensi dan penyimpanan log terpisah; uji alert dengan event sintetis; periksa exception provider agar tidak menyimpan rahasia/payload sensitif | `[...]` / sedang, perkiraan / SEBELUM LAUNCHING |
| O3 | Audit advisory, riwayat, pipeline dan runbook kunci belum lengkap | Rendah × Tinggi = Sedang; tidak ada CVE atau kebocoran yang diasumsikan | Jalankan ulang audit di jaringan yang tersedia, pindai riwayat remote yang sebenarnya, verifikasi asal paket dan akses deploy, dokumentasikan inventaris/rotasi/insiden kunci tanpa nilainya | `[...]` / kecil–sedang, perkiraan / SEBELUM LAUNCHING |
| O4 | Kebijakan privasi/retensi/penghapusan masih draf | Sedang × Sedang = Sedang; belum ada bukti kebocoran | Tetapkan kontak, masa simpan per jenis data, proses permintaan/penghapusan dan perlakuan backup. Cocokkan kebijakan yang diterbitkan dengan proses nyata; jangan menjanjikan penghapusan otomatis yang belum ada | `[...]` / sedang, perkiraan / SEBELUM LAUNCHING |
| O5 | Satu assertion suite tertinggal; belum ada uji staging | Rendah × Sedang = Rendah | Perbarui assertion URL preview sambil tetap memeriksa origin, path, CSP dan marker editor; jalankan ulang suite terkait dan U9–U12 | `[...]` / kecil untuk assertion; staging bergantung hosting / SEBELUM LAUNCHING |
| O6 | Google login mati; PKCE/TTL state belum ada. Reset email sinkron dapat memberi perbedaan waktu | Rendah × Tinggi = Sedang untuk pengaktifan OAuth tanpa review; Tinggi × Rendah = Sedang jika perbedaan waktu email terbukti | Pertahankan Google mati sampai review selesai; tambahkan PKCE S256 dan batas waktu state atau gunakan library yang sesuai. Ukur respons reset dengan akun uji pada SMTP staging; antrean hanya setelah worker, retry dan perlindungan payload tersedia | `[...]` / sedang, perkiraan / SEBELUM Google diaktifkan; pengukuran reset SEBELUM LAUNCHING |

RFC 9700 merekomendasikan PKCE juga untuk klien web yang menyimpan secret, bukan hanya aplikasi publik. Ini rekomendasi penguatan fitur Google yang **sedang mati**, bukan bukti takeover aktif. [OAuth Security Best Current Practice, §2.1.1](https://www.rfc-editor.org/rfc/rfc9700.html#section-2.1.1).

Kegagalan O5 berada di [SecurityHeadersTest.php:47](../../tests/Feature/SecurityHeadersTest.php#L47): tes mengharapkan `src` berakhir tepat pada `/preview`, sementara view menambahkan `?_rimba_editor=1`. Assertion `frame-src 'self'` sebelumnya berhasil. Tes tidak dihapus, dilewati, atau diubah dalam audit ini. Riwayat hasil suite menyeluruh di README bukan hasil pengujian ulang seluruh aplikasi pada tanggal laporan ini.

## 5. Skenario uji dan hasil

Jalankan uji lanjutan hanya pada staging milik sendiri, akun fixture dan sandbox. Tujuan, tanda hasil aman/masalah, hasil saat ini, serta bukti yang perlu disimpan dirangkum berikut. Tidak perlu mengirim isi respons sensitif atau nilai kunci.

| Uji / kriteria | Tujuan dan langkah aman | Hasil aman / tanda masalah | Hasil saat ini / yang dilaporkan kembali |
| --- | --- | --- | --- |
| U1 — 1,9,12,15,17 | Jalankan suite autentikasi pelanggan/admin/pemulihan/sesi; uji sejumlah kecil permintaan dengan akun uji | Admin terpisah, 429 setelah batas, token sekali pakai dan sesi lama ditolak / akses tetap diizinkan | Lokal lulus pada suite terkait; MFA belum ada. Simpan ringkasan tes dan kode status, bukan kredensial |
| U2 — X1 | Dua akun fixture A/B memeriksa editor/order/receipt/proof/media milik B menggunakan A | Ditolak tanpa isi B / data B terbaca atau berubah | Kasus lintas pemilik lokal lulus. Ulangi pada staging; laporkan endpoint tersamarkan dan status |
| U3 — 16 | Suite CSRF dengan bypass pengujian dimatikan; periksa GET order lama secara terisolasi | Mutasi tanpa token ditolak; GET tidak menulis / perubahan lolos atau GET menulis | Proteksi form lulus; GET snapshot masih menjadi T5 berdasarkan kode. Laporkan jumlah write, bukan data transaksi |
| U4 — 6,7 | Masukkan teks penanda tidak berbahaya melalui fixture nama/cerita/pesan tamu, periksa output dan config renderer | Teks tetap teks, tidak berubah menjadi markup / interpretasi markup tak diinginkan | Lokal lulus pada jalur diuji. Simpan hasil assertion; bukan pesan tamu asli |
| U5 — 18,23,X2 | Tes file sintetis bertipe tidak diizinkan/terlalu besar, path lintas pemilik, serta ZIP buatan kecil | Ditolak, tidak ada file executable atau isi pelanggan lain / file lolos atau file luar terbuka | Lokal lulus pada suite upload/impor; batas server web nyata belum diukur. Laporkan tipe/ukuran/status |
| U6 — 19 | Tes harga browser yang berbeda dari harga paket, notifikasi salah, jumlah tidak cocok, replay dan demo pada produksi simulasi | Harga server dan status provider menang; tidak ada penggandaan / browser bisa menetapkan lunas | Lokal lulus dengan provider palsu. Sandbox nyata belum diuji. Simpan assertion dan ID transaksi uji tersamarkan |
| U7 — 19 | Probe lokal dua kunci palsu, lalu setelah perbaikan ulangi dengan sandbox dua kunci berbeda | Signature secret diterima, salah ditolak, status tetap diverifikasi / notifikasi sah ditolak atau API tak dicek | Probe mengonfirmasi T2; 403 pada kunci terpisah, kontrol lama 200. Simpan status dan jumlah panggilan provider |
| U8 — 1 | Probe dua alamat fixture, satu ada dan satu baru, tanpa data pelanggan | Respons publik seragam / respons membedakan keberadaan akun | Probe mengonfirmasi T3: 422 vs redirect. Simpan status/kategori respons saja |
| U9 — 4,13,14,15,20 | Pada `https://DOMAIN-ANDA`, baca header HTTP/HTTPS dan preflight origin asing; lihat cookie akun uji melalui DevTools | HTTPS, flag cookie/header benar, origin asing tidak diizinkan / flag hilang, debug atau origin dipantulkan | Belum dilakukan pada deployment. Laporkan header nonrahasia; hapus nilai Set-Cookie sebelum berbagi |
| U10 — 23 | Pada domain sendiri periksa status file sensitif dan listing; buang body respons, jangan unduh isinya | 403/404 dan tidak ada listing / respons benar-benar menyajikan file sensitif | Belum dilakukan melalui hosting. 200 saja belum membuktikan bocor: pastikan bukan halaman fallback; jangan membagikan konten |
| U11 — 21,22,24,X4,X9 | Jalankan audit dependency dan secret scanner beredaksi pada checkout/build yang akan dideploy | Hasil dapat dibaca dan ditriase / audit gagal atau menemukan advisory/secret tanpa penanganan | Registry gagal; pemindaian pola 0 kecocokan, Git 0 commit. Kirim hasil teredaksi dan exit code |
| U12 — 3,8,25,26,X3,X6 | Restore cadangan fixture ke database terpisah; picu alert sintetis; simulasi runbook rotasi tanpa kunci produksi | Restore dapat digunakan, alert diterima petugas, akses minimum dan penghapusan terdokumentasi / restore/alert gagal | Belum dilakukan. Laporkan waktu/proses dan bukti hasil tanpa dump/kunci/data pelanggan |

Perintah alat dependency untuk dijalankan ulang dari `katalog_rimba` di lingkungan yang dapat mengakses registry:

```powershell
composer audit --locked --no-dev --format=json
npm audit --omit=dev --json
```

Setelah itu audit juga dependency pengembangan pada mesin build dengan `composer audit --locked --format=json` dan `npm audit --json`. Jangan memakai `audit fix --force` tanpa menilai perubahan. Opsi diperiksa terhadap [dokumentasi Composer](https://getcomposer.org/doc/03-cli.md#audit) dan [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/). Percobaan audit tanggal ini gagal sebelum menghasilkan daftar advisory; masalah cache/log di luar workspace juga muncul, dan kegagalan koneksi tetap menghalangi audit.

Suite lokal yang dijalankan: `PrelaunchSecurityTest`, `CustomerAuthSecurityAuditTest`, `AccountRecoveryTest`, `AdminAuthenticationTest`, `AuthenticationTest`, `SessionSecurityTest`, `SecurityHeadersTest`, `EditorSecurityTest`, `UploadAndLinkSecurityTest`, `OrderPaymentTest`, `BankTransferPaymentTest`, `ManualTransferPaymentTest`, `InvitationThemeApiTest`, `TemplatePackageImportTest`, dan `RuntimeConfigTest`.

Probe diagnostik dapat dijalankan kembali secara lokal dengan konfigurasi PHPUnit proyek:

```powershell
php vendor/phpunit/phpunit/phpunit --configuration phpunit.xml --no-progress --log-junit storage/framework/testing/security-prelaunch-2026-11-24/probes.junit.xml storage/framework/testing/security-prelaunch-2026-11-24/PrelaunchAuditProbeTest.php
```

Hasilnya ada pada [probes.junit.xml](../../storage/framework/testing/security-prelaunch-2026-11-24/probes.junit.xml). Probe secara sengaja menguji observasi kekurangan saat ini; sesudah perbaikan, ekspektasinya harus diganti menjadi perilaku aman pada suite regresi permanen. Probe awal sempat gagal karena nama kolom fixture keliru; fixture dikoreksi ke `payment_type`, kemudian kedua diagnostik berhasil dijalankan. Ini tidak dihitung sebagai kegagalan kode aplikasi.

Rincian scan berkas: daftar kandidat berasal dari `git ls-files --cached --others --exclude-standard`, dibatasi berkas teks/kode/config/build berukuran paling banyak 3 MB, tanpa vendor/node_modules/storage/.git/.agents/.codex. Pencarian mencakup pola private key, AWS access ID, token GitHub/Google dan beberapa prefix secret provider serta APP_KEY literal. Scan tidak membaca `.env` yang diabaikan dan bukan pemindaian entropy/Gitleaks. Karena dependency, file besar dan arsip tidak tercakup scan teks, hasil 0 kecocokan tidak boleh digeneralisasi.

Arsip `public/assets/renderers/noir-vow.zip` diperiksa metadata entrinya: 38 entri, HTML/CSS/JS/JSON dan media; tidak ada nama `.env`, `.git`, SQL/database, key/pem atau log yang cocok dengan filter. Tidak diekstrak dan tidak dijalankan. Klasifikasi: paket aset web publik, **bukan bukti kebocoran backup**; isi biner dan semua string di arsip tidak dipindai menyeluruh.

## 6. Risiko yang diterima

**Tidak ada risiko yang sudah diterima.** Audit tidak memberi persetujuan atas nama pengguna. Jika T1–T5 akan dibawa ke produksi tanpa perbaikan, keputusan manusia harus dicatat terlebih dahulu. Kesenjangan penting O1–O6 harus diverifikasi atau ditetapkan tindak lanjutnya; bukan otomatis dianggap selesai.

| Temuan calon penundaan | Risiko | Alasan diterima | Penerima risiko | Tanggal tinjau ulang | Persetujuan |
| --- | --- | --- | --- | --- | --- |
| T1 | Sedang | `[...]` | `[...]` | `[...]` | |
| T2, hanya jika Midtrans belum digunakan atau kondisi kompatibilitas telah dibuktikan | Sedang | `[...]` | `[...]` | `[...]` | |
| T3 | Sedang | `[...]` | `[...]` | `[...]` | |
| T4 | Rendah | `[...]` | `[...]` | `[...]` | |
| T5 | Rendah | `[...]` | `[...]` | `[...]` | |

Tabel kosong di atas adalah lembar keputusan, bukan daftar risiko yang disetujui. Bila uji lanjutan menemukan kegagalan Tinggi/Kritis, keputusan berubah menjadi **TAHAN LAUNCHING** sesuai panduan.

## 7. Urutan kerja dan rencana pasca-launching

1. Tentukan target staging/deployment, metode pembayaran yang dipakai dan penanggung jawab keamanan. Jangan meminta atau mengirimkan nilai secret melalui chat.
2. Perkuat admin (T1), sesuaikan verifikasi Midtrans bila digunakan (T2), dan putuskan/perbaiki alur registrasi (T3). Selesaikan T4/T5 atau catat keputusan penundaannya.
3. Pulihkan akses registry untuk audit dependency, verifikasi riwayat repo sebenarnya dan proses build/deploy. Hasil advisory harus ditriase berdasarkan paket, keterjangkauan kode dan dampaknya, bukan sekadar jumlahnya.
4. Selesaikan O1/O2/O4: deployment Laravel dengan document root `public/`, konfigurasi produksi, akses database minimum, backup/restore, alert dan proses privasi. Acuan: [deployment Laravel 13](https://laravel.com/framework/docs/13.x/deployment).
5. Perbarui assertion preview tanpa melonggarkan pemeriksaan keamanan; jalankan ulang suite terkait serta U9–U12 pada staging. Uji transaksi provider dalam sandbox, tanpa dana nyata.
6. Ubah laporan menjadi Laporan Akhir setelah bukti staging/produksi diterima dan temuan ditriase. Persetujuan peluncuran tetap keputusan manusia.
7. Sesudah launching: petugas `[...]` memantau login gagal, error pembayaran, kegagalan upload dan server; jadwal review/restore/audit ulang `[...]`. Audit ulang bagian terkait setiap perubahan login, pembayaran, hak akses, media atau dependency penting.

Jika secret aktif kelak terbukti bocor: cabut/disable secret di penyedia, buat pengganti, pasang secara privat, verifikasi layanan dan periksa penyalahgunaan. Rotasi rutin tanpa insiden boleh memerlukan masa transisi terkontrol sesuai provider; jangan menyamakan keduanya. Penghapusan secret dari file/Git saja tidak mencabut kunci yang telah tersebar. Tidak ada rotasi atau penulisan ulang Git dalam audit ini.

## 8. Batas tinjauan

Tinjauan ini berdasarkan bahan proyek yang tersedia dan hasil uji lokal yang dijalankan; bagian yang tidak diberikan belum dinilai. Ini **bukan pentest profesional**, bukan pemeriksaan semua file secara manual, bukan uji beban, dan bukan jaminan bebas kerentanan. Pemeriksaan dependency tidak selesai; scan rahasia terbatas; tidak ada staging/domain produksi, inspeksi akun provider, bukti restore, HP fisik atau konfigurasi jaringan nyata. Uji memakai SQLite, sehingga perilaku locking/concurrency MySQL produksi belum dibuktikan. Tidak ada data pelanggan yang sengaja diakses untuk membuktikan risiko.

Karena aplikasi memproses uang dan data pribadi, peninjauan independen oleh profesional keamanan layak dilakukan sebelum peluncuran skala besar, terutama setelah konfigurasi hosting dan pembayaran tersedia. Rincian kewajiban privasi perlu dikonfirmasi dengan pihak yang berkompeten; laporan ini tidak menyimpulkan kepatuhan hukum.

## 9. Yang masih belum diketahui

- Domain/staging, hosting, proxy/CDN, root server web, konfigurasi produksi: `[...]`.
- Metode pembayaran peluncuran dan kondisi pemisahan kunci merchant Midtrans: `[...]`.
- Firewall/izin database, MFA akun infrastruktur, DNS email, backup dan bukti restore: `[...]`.
- Hasil audit dependency yang berhasil, riwayat remote sebenarnya dan pengamanan pipeline: `[...]`.
- Penanggung jawab monitoring/insiden, retensi log, inventaris serta latihan rotasi kunci: `[...]`.
- Kontak resmi privasi, masa simpan per data dan proses penghapusan termasuk cadangan: `[...]`.
- Kebijakan MFA admin, perbaikan registrasi, pengaktifan Google, dan persetujuan risiko bila ada: `[...]`.

Tidak perlu membagikan kata sandi, cookie, token reset, dump pelanggan, Server Key atau Signature Secret Key untuk melengkapi laporan. Cukup bukti yang sudah disamarkan dan hasil verifikasi.
