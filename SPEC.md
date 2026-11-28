# Spesifikasi Rimba

Tanggal: 29 Oktober 2026. Status: fondasi dan alur utama telah diimplementasikan; review visual halaman publik/login sudah dilakukan. Aktivasi layanan eksternal, build frontend, review visual halaman privat, dan peluncuran belum selesai. Status terperinci ada pada tasks/todo.md.

## Tujuan

Pelanggan menjelajahi katalog, mencoba preview undangan, memilih paket, login, membayar dengan QRIS, lalu mengedit dan menerbitkan undangan sendiri. Pemilik Rimba mengelola konten, katalog, paket, serta pesanan melalui dashboard admin. Antarmuka responsif untuk desktop dan mobile.

Beranda dipadatkan menjadi hero, koleksi, paket, ulasan bila tersedia, dan FAQ. Pengenalan brand, live preview dalam iframe, manfaat, proses, serta CTA penutup yang berulang dihapus dari halaman publik. Preview dibuka langsung dari desain. Pilihan tema diteruskan melalui tautan ke paket dan checkout; tema tidak aktif tidak ditampilkan sebagai pilihan. Paket mobile tampil vertikal dengan rincian fitur yang dapat dibuka.

## Stack dan struktur

- Proyek yang tersedia: Laravel 13.39.0, PHP 8.4.15, Composer 2.9.2, Node.js 24.11.1.
- Laravel/PHP, Blade, Tailwind CSS; database aplikasi MySQL sesuai permintaan pengguna.
- SQLite yang ada saat ini adalah konfigurasi skeleton, bukan keputusan mengganti MySQL. SQLite in-memory dapat dipakai untuk pengujian cepat; perilaku transaksi dan migrasi tetap perlu diuji pada MySQL sebelum peluncuran.
- app/: model, controller, policy, request, dan service aplikasi.
- database/: migrasi, factory, dan seeder.
- resources/views/: Blade publik, pelanggan, dan admin.
- resources/css/ dan resources/js/: sumber antarmuka melalui Vite.
- tests/Feature/: alur pelanggan, akses, dan integrasi transaksi dengan HTTP fake.
- tasks/: urutan dan status pekerjaan.
- Tidak ada repository Git di folder ini saat pemeriksaan awal.

## Acuan visual

- Beranda mobile: C:/Users/Acer/Downloads/RImba Mobile.png.
- Beranda desktop: C:/Users/Acer/Downloads/Rimba desktop.png.
- Checkout: C:/Users/Acer/Downloads/Checkout Form.png.
- Katalog: C:/Users/Acer/Downloads/Katalog preview.png.
- Logo krem: C:/Users/Acer/Documents/Rimba/logo rimba cream-03.png.
- Font lokal: C:/Users/Acer/Downloads/GraphicUX.Com-Mazzard-Font/GraphicUX.Com-Mazzard Font.
- Judul menggunakan Playfair Display SC Regular/Bold dari C:/Users/Acer/Downloads/Playfair Display SC. Isi menggunakan Mazzard M Regular, Medium, dan SemiBold. Kedua keluarga font dilayani sebagai aset lokal dan pemuatannya telah diperiksa di browser.
- Gaya premium/minimalis: putih gading, hijau gelap, logo krem, judul serif, ruang kosong yang lega.
- Dashboard/editor belum memiliki wireframe; pengguna mengizinkan desain yang selaras.
- Desktop: panel pengeditan dan preview berdampingan. Mobile: tab pengaturan dan preview.
- Kartu yang dapat digeser tidak boleh menyebabkan seluruh halaman melebar di mobile.

## catalog

- Beranda memuat hero, manfaat, proses, ulasan asli, katalog, paket, FAQ, footer.
- Katalog tanpa login; kategori Semua, Populer, Minimalis, Floral, Elegan, Adat.
- Mobile: dua kolom, enam kartu per halaman, pagination. Desktop menyesuaikan ruang.
- Preview langsung membuka contoh produk digital, bukan hanya gambar mockup.
- Template sementara dibangun sendiri atas izin pengguna dan dapat diganti kelak. Jangan mengambil kode atau aset dari preview pihak lain.
- Tautan liber-sari merupakan referensi tanpa akses sumber atau admin; tidak menjadi layanan editor terintegrasi.
- Tema menyimpan definisi tampilan secara terpisah dari data undangan agar penggantian template tidak menghilangkan isi.
- Ulasan kosong disembunyikan; jangan membuat testimoni pelanggan fiktif.
- Kontak dan media sosial belum tersedia; sembunyikan tautan sampai admin mengisinya.

## identity

- Pelanggan wajib daftar/login sebelum checkout. Beranda, katalog, dan preview tetap terbuka.
- Pilihan paket dan tema dipertahankan saat login.
- Login saat ini hanya email/kata sandi, dengan verifikasi email dan pemulihan kata sandi. Sesuai arahan terbaru pengguna, login Google dinonaktifkan sementara (GOOGLE_LOGIN_ENABLED=false), termasuk tombol dan endpoint-nya. Pengisian kredensial Google saja tidak mengaktifkan fitur tersebut.
- Akun pelanggan tidak boleh memiliki hak admin karena input registrasi.
- Satu akun pelanggan hanya dapat membuat satu undangan. Checkout mengunci baris akun dan menolak pemesanan kedua; paket pesanan yang sudah dipilih tidak dapat di-upgrade melalui checkout. Pemilik tetap dapat mengganti template melalui editor sesuai hak akses.
- Tautkan akun Google ke akun email yang sudah ada hanya setelah pembuktian kepemilikan yang memadai, bukan berdasarkan kesamaan email semata.
- Admin masuk melalui /admin/login dan menggunakan guard admin, layout, navigasi, serta logout sendiri. Pelanggan menggunakan guard web dan /login. Data bisnis tetap terintegrasi pada database yang sama.
- Kredensial admin tidak diterima pada login pelanggan, termasuk alur Google pelanggan. Form admin menerima akun admin terverifikasi saja.
- Batasi percobaan autentikasi, regenerasi session setelah login, dan keluarkan guard terkait saat logout sambil merotasi ID/token session. Login/logout salah satu area mempertahankan identitas area lain pada browser yang sama.

## orders

Pembaruan sementara untuk peninjauan dashboard: RIMBA_PAYMENTS_ENABLED=false pada environment lokal. Checkout langsung menuju dashboard dan membuat pesanan berstatus preview dengan paid_at tetap kosong. Pesanan pending yang sudah ada juga dapat diedit oleh pemilik selama mode ini aktif. UI pembayaran dan permintaan charge/sinkronisasi manual dinonaktifkan. Kuota paket, kepemilikan, dan masa aktif tetap berlaku; struk hanya tersedia untuk transaksi yang benar-benar lunas. Saat pembayaran diaktifkan kembali, akses pesanan yang belum dibayar kembali memerlukan pembayaran. Pesanan preview dapat melanjutkan ke QRIS tanpa membuat ulang undangannya.

Alur checkout/pembayaran normal berikut tetap tersedia ketika RIMBA_PAYMENTS_ENABLED=true.

Checkout mengikuti wireframe dan memuat:

- Nama mempelai wanita/pria.
- Tanggal pernikahan atau opsi belum ditentukan.
- Judul undangan.
- Slug/link undangan dengan validasi keunikan dan reservasi nama sistem.
- Paket yang masih dapat diganti sebelum membuat transaksi.
- Nomor WhatsApp pelanggan; email berasal dari akun.
- Ringkasan pesanan dan total sebelum pembayaran.

Backend menghitung total, bukan mempercayai nominal dari browser. Pesanan menyimpan snapshot harga, fitur, dan masa aktif saat pembelian. Perubahan admin berlaku untuk pembelian berikutnya; hak pesanan lunas tetap utuh. Perubahan paket setelah QR terbit harus melalui transaksi baru yang konsisten, bukan mengubah nominal transaksi lama.

### Pembayaran

- QRIS dipilih pengguna sebagai satu-satunya metode awal.
- Midtrans direkomendasikan; akun merchant belum dibuat. Mulai dengan sandbox; produksi mengikuti verifikasi penyedia.
- Tampilkan QR, nominal, batas waktu, dan status. Sediakan simpan QR untuk pelanggan yang membayar pada ponsel yang sama.
- Status dibedakan: menunggu, berhasil, kedaluwarsa, gagal/dibatalkan sesuai respons penyedia.
- Pada pembayaran belum selesai, tampilkan pop-up bantuan WhatsApp jika kontak sudah tersedia; jangan munculkan berulang setiap polling.
- Verifikasi notifikasi server, nominal, order, dan autentisitas sebelum mengaktifkan editor.
- Webhook harus idempoten. Notifikasi ganda tidak menggandakan undangan. Notifikasi lama tidak menurunkan status pembayaran berhasil.
- Redirect browser atau gambar bukti transfer bukan konfirmasi lunas.
- Setelah lunas tersedia tombol cetak struk dan lanjutkan ke dashboard editor.
- Struk dan status pesanan hanya dapat diakses pemilik atau admin yang berwenang.
- Biaya layanan QRIS serta penanggungnya belum diputuskan; jangan mengenakan tambahan tersembunyi.

## Paket awal

Nama, harga, fitur, ketersediaan, dan masa aktif dapat diubah admin. Kontrol hak fitur ditegakkan server.

| Paket | Harga | Masa aktif |
| --- | --- | --- |
| Kenangan | Rp150.000 | 1 tahun sejak penerbitan pertama |
| Kisah | Rp300.000 | 2 tahun sejak penerbitan pertama |
| Warisan | Rp700.000 | Tanpa tanggal kedaluwarsa |

Kenangan: unlimited edit selama masa aktif, peta lokasi acara, 15 foto, countdown, add to calendar, musik dari katalog, Instagram mempelai, RSVP, amplop digital, ucapan/doa, link undangan, pilihan ID/EN, seluruh tema, dashboard pelanggan.

Kisah: semua Kenangan; unggah lagu sendiri, love story, 25 foto, 1 video, sesi akad/resepsi terpisah, dresscode, personalized loading screen; masa aktif menggantikan masa aktif Kenangan.

Warisan: semua Kisah; foto tanpa batas jumlah, ganti warna/font, informasi rekening kado, turut mengundang, RSVP reminder, teks WhatsApp khusus, animasi, rundown acara, WhatsApp blast; tanpa tanggal kedaluwarsa. Love story juga tercantum pada wireframe Warisan dan diwarisi dari Kisah.

Batas ukuran/jenis unggahan perlu ditetapkan tanpa menyamarkan batas jumlah foto. Janji tanpa expiry tetap membutuhkan ketentuan keberlangsungan layanan. Pengiriman WhatsApp otomatis membutuhkan integrasi penyedia dan konfigurasi nyata.

## invitations dan guest-response

- Dashboard pelanggan menampilkan undangan, pesanan, status pembayaran, struk, paket, dan masa aktif.
- Editor: data mempelai, judul, acara/lokasi, galeri, musik, cerita, rekening hadiah, informasi tambahan sesuai paket.
- Simpan draf, preview privat, terbitkan undangan, salin tautan.
- Masa aktif Kenangan/Kisah mulai penerbitan pertama, sesuai persetujuan terakhir pengguna. Edit, unpublish, dan publish ulang tidak mengatur ulang tanggal tersebut.
- Tautan publik hanya menampilkan undangan terbit yang belum kedaluwarsa. Draf tidak dapat dibuka melalui slug publik.
- Template demo memakai data contoh; respons demo tidak masuk ke RSVP pelanggan.
- Nama tamu dari query string ditampilkan sebagai teks aman.
- RSVP, ucapan/doa, dan pengelolaan oleh pemilik; form publik diberi validasi serta pembatasan permintaan.
- Media pribadi dan editor tidak boleh diakses pengguna lain dengan menebak ID.
- Akses fitur, batas galeri/video, dan publikasi diuji di server.
- Audio dimulai setelah interaksi tamu bila dibutuhkan browser; jangan menjanjikan autoplay tanpa interaksi pada semua perangkat.

## administration dan messaging

- Dashboard admin menampilkan ringkasan dan pintasan. Pengelolaan pesanan, paket, tema, musik, konten, kontak, serta pelanggan berada di halaman terpisah melalui sidebar. Form paket/tema dan kelompok konten dapat dilipat; daftar pesanan, tema, musik, serta pelanggan memakai pagination.
- Kelola paket serta ketentuannya tanpa mengubah snapshot pesanan lunas.
- Kelola tema/kategori, thumbnail, preview, dan status tampil.
- Kelola konten beranda, FAQ, ulasan asli, kontak, dan media sosial.
- Kelola pelanggan, pesanan, dan undangan dengan otorisasi admin.
- Catat perubahan penting admin terkait transaksi dan hak pelanggan.
- Reminder/blast WhatsApp untuk Warisan: pilih integrasi resmi sebelum aktivasi; jangan menandai terkirim jika belum ada hasil penyedia.
- Tanpa nomor bantuan, tombol WhatsApp disembunyikan dan halaman tetap menampilkan nomor pesanan serta statusnya.

## Konten awal

- Acuan dasar: `../design.md`. Arahan pengguna terbaru memperbarui navbar, hero, benefit, ulasan, pengantar katalog, dan footer mengikuti referensi YUKIYŌ; font dan palet Rimba tetap dipakai. Proses, paket, dan FAQ dipertahankan.
- Urutan beranda: Hero → Benefit → Process → Review (jika tersedia) → Catalog → Package → FAQ → Footer. Judul section rata tengah dengan garis pemisah.
- Navbar: logo kiri, empat tautan utama di tengah (Tentang Rimba, Katalog, Paket, FAQ), ikon akun kanan; menu hamburger pada mobile. Tetap fixed, transparan di atas hero, lalu berlatar terang setelah scroll. Menu mobile memakai dropdown putih ringkas di bawah navbar, dengan ikon X saat terbuka. Logo dan tombol berwarna hijau saat menu terbuka. Scroll halaman tetap aktif; menu menutup lewat tombol, Escape, ketukan/fokus di luar header, pilihan tautan, atau pergantian ke lebar desktop. Menu bukan dialog dan tidak menjebak fokus keyboard.
- Hero: Undangan digital, sepenuh cerita. Satu headline yang menjelaskan produk di atas foto ilustrasi pasangan bahagia yang dibuat dengan AI; tidak memakai deskripsi atau tombol tambahan.
- Deskripsi: Bagikan kabar bahagia melalui undangan digital yang personal, elegan, dan mudah diakses oleh orang-orang terkasih.
- CTA katalog beranda: Jelajahi Katalog, menuju halaman /katalog.
- Manfaat: tanpa gambar. Fokus pada mengedit sendiri tanpa menunggu bantuan, membagikan tautan dengan mudah, dan melihat konfirmasi kehadiran dalam dashboard.
- Proses: Temukan tema Anda; Pilih paket yang sesuai; Lengkapi dan bagikan.
- Katalog: Temukan tampilan untuk kisah Anda.
- Paket: Satu hari istimewa, pilihan yang bermakna.
- FAQ: preview sebelum membeli, kewajiban akun, pembayaran QRIS, edit selama masa aktif, bantuan pembayaran.
- Saat pembayaran dinonaktifkan, proses mengarah ke dashboard dan FAQ pembayaran disembunyikan.
- Palet terbaru mengikuti referensi pemilik: Rimba Green #346739, Deep Forest #23472B, Warm Ivory #FAF9F6, putih #FFFFFF, Soft Sage #A9BDA8, Champagne Gold #C6B28B, Dark Charcoal #26332A, dan Mist Grey #E4E9E1. Playfair Display SC dan Mazzard lokal dipertahankan; hero memakai Georgia, sedangkan isi ulasan memakai Mazzard.
- Bahasa publik ID/EN disimpan dalam sesi dan localStorage; kunjungan pertama mengikuti bahasa browser. Konten khusus dari admin tanpa padanan terjemahan tetap ditampilkan sesuai isinya.
- Beranda hanya menampilkan judul, deskripsi singkat, dan tombol katalog. Daftar tema, filter, serta pagination tetap di halaman katalog; pilihan tema diteruskan ke checkout.
- Ulasan menampilkan nama pasangan, teks dan bintang sesuai rating yang diisi admin. Ulasan tanpa rating diberi keterangan untuk pembaca layar. Ulasan berganti setiap 3,5 detik saat terlihat; tetap berputar saat kursor berada di atasnya; dijeda saat fokus keyboard, tab tidak aktif, atau reduced motion dipilih. Navigasi keyboard tetap tersedia; tombol dan angka urutan tidak ditampilkan. Paket ditampilkan vertikal pada mobile; FAQ tidak berubah.
- Gambar katalog dan hero memakai WebP responsif. Hero berasal dari gambar AI, bukan foto konsumen; sumber aslinya disimpan oleh alat pembuat gambar. Salinan WebP lokal berada di public/assets.
- Footer diringkas menjadi informasi brand, tautan utama, kontak/media sosial yang tersedia, pilihan bahasa ID/EN, dan copyright. Latar hijau gelap dengan teks krem untuk kontras.
- Penyempurnaan Taste memakai arah stationery "The page is the object". Judul section tetap di tengah dengan nomor kecil, tanpa garis dekoratif. Ulasan ditampilkan satu per satu pada bidang Deep Forest: identitas pasangan dan rating di kiri, kutipan di kanan; pada mobile kutipan di atas identitas. Rating gold hanya ditampilkan jika tersedia dari admin. Rotasi 3,5 detik kembali ke ulasan pertama setelah yang terakhir, tetap berjalan saat hover, dan dijeda saat fokus keyboard atau reduced motion. Paket memakai tiga kolom tanpa bingkai pada desktop dan susunan vertikal pada mobile, dengan seluruh benefit terbuka. Teks utama minimal 16 px, caption minimal 13 px, dan animasi tidak menyembunyikan isi saat JavaScript gagal.
- Hero dan manfaat pada pengaturan admin lokal sudah diselaraskan dengan arahan terbaru. Konten sebelumnya dicadangkan di storage/app/private/backups/homepage-refinement; konten tetap dapat diubah melalui admin.
- Proses memakai daftar berurutan HTML dengan nomor biasa, tanpa lingkaran atau garis pemisah. Bagian paket menampilkan fitur bersama satu kali sebelum kartu, lalu seluruh benefit tambahan masing-masing paket secara terbuka tanpa accordion atau batas tiga fitur. Referensi seperti “Semua fitur Kenangan” diuraikan, fitur terkait diringkas tanpa menghilangkan manfaatnya, dan kemampuan editor tetap mengikuti `plans.limits`. Masa aktif sejak publikasi dan kuota foto hanya ditampilkan pada fakta paket. Semua paket memakai permukaan putih dan tombol yang setara, tanpa penekanan paket tengah; tombol pilih berada setelah benefit. Desktop memakai tiga kolom dan mobile memakai susunan vertikal agar semua informasi dapat dibaca tanpa klik tambahan.
- Section beranda memakai animasi masuk berulang ketika kembali terlihat: judul naik selama 550 ms, isi naik dan sedikit membesar selama 650 ms, serta area ulasan naik selama 600 ms. Elemen berurutan diberi jeda 70–210 ms. Animasi hanya mengubah transform dan opacity, tanpa menyembunyikan isi sebelum JavaScript berjalan. Preferensi reduced motion menghentikan animasi, termasuk jika diubah saat halaman terbuka; tanpa IntersectionObserver isi tetap terlihat.
- Tautan kebijakan privasi dan syarat layanan menunggu isi final; tidak menerbitkan kebijakan rekaan.

## Perintah dan gaya kode

Jalankan dari root katalog_rimba:

```powershell
php artisan test --compact
php vendor/bin/pint --dirty --format agent
npm ci --ignore-scripts
npm run build
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000
```

Gunakan npm install --ignore-scripts untuk membuat package-lock.json pertama kali; npm ci memerlukan lockfile. Migrasi lokal/produksi baru dijalankan setelah database target dikonfirmasi, bukan pada database yang tidak dikenal.

PSR-12/Pint, nama kelas PascalCase, metode camelCase, kolom snake_case, type declaration dan return type. Controller memakai validated input serta policy, bukan pemeriksaan tampilan saja. Contoh pola otorisasi:

```php
public function show(Order $order): View
{
    $this->authorize('view', $order);

    return view('orders.show', ['order' => $order]);
}
```

Contoh ini adalah konvensi; implementasi controller harus mendukung trait otorisasi yang dipakai.

## Pengujian dan syarat selesai

- PHPUnit untuk alur bisnis; HTTP fake untuk transaksi, webhook valid/tidak valid, ganda, nominal salah, dan status terlambat.
- Pengguna tidak bisa mengakses editor, media privat, pesanan, struk, atau data RSVP milik pengguna lain.
- Harga dan hak pesanan tidak berubah ketika paket admin diubah.
- Publikasi pertama memulai masa aktif sekali saja; Warisan tanpa expiry.
- Migrasi/constraint dan transaksi diuji pada MySQL sebelum produksi.
- Build Vite berhasil, view berhasil dirender, pemeriksaan browser desktop/mobile tanpa error konsol atau overflow halaman.
- Form berlabel, akses keyboard, focus terlihat, kontras dan ukuran target sentuh memadai; dukung reduced motion.
- Sandbox bukan bukti pembayaran produksi siap. Login Google, email, QRIS, dan WhatsApp diuji dengan konfigurasi nyata sebelum dinyatakan aktif.

## Batas kerja

- Selalu: validasi server, otorisasi pemilik/admin, rahasiakan kredensial, jalankan pengujian relevan, perbarui status pekerjaan secara jujur.
- Jangan: menyimpan .env/kredensial di Git, mengubah vendor, melemahkan tes, menerbitkan undangan draf secara tidak sengaja, atau menandai pembayaran berhasil dari redirect browser.
- Konfirmasi diperlukan untuk pembelian layanan, penggunaan rekening/identitas, dan perubahan yang menghapus data produksi. Pembuatan aplikasi, skema baru, dan template sementara sudah diizinkan dalam percakapan.
- Zona waktu bisnis Asia/Jakarta; simpan waktu secara konsisten dan uji batas masa aktif.

## Peluncuran dan hal yang masih diperlukan

- Domain dan hosting belum tersedia; preferensi pengguna seimbang antara biaya dan kemudahan pengelolaan, tanpa nominal pasti.
- Akun merchant, Google OAuth, email transaksional, serta nomor WhatsApp/media sosial belum tersedia.
- Batas file, aturan upgrade/perpanjangan, refund, kebijakan privasi, dan ketentuan layanan perlu diselesaikan sebelum peluncuran.
- Hosting harus mendukung versi PHP/dependensi yang dipakai, MySQL, HTTPS, storage, email, serta scheduler/worker jika digunakan.
- Uji backup dan pemulihan, matikan debug produksi, aktifkan secure cookies, serta pasang notifikasi webhook publik HTTPS.
- Integrasi resmi: https://docs.midtrans.com/reference/qris dan https://docs.midtrans.com/docs/https-notification-webhooks .
