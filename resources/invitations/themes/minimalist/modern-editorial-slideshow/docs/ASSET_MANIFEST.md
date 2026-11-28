# Aset baru Modern Editorial

Seluruh aset berikut berada di master `resources/invitations/themes/minimalist/modern-editorial-slideshow`. Build menyalin folder `public` ke `public/assets/renderers/modern-editorial-slideshow`. Tidak ada gambar acuan pengguna atau aset Warm Narrative yang disalin ke produk ini.

| Filename / lokasi | Format, dimensi | Transparansi | Byte | Fungsi / slide | Asal dan lisensi | Fallback |
| --- | --- | --- | ---: | --- | --- | --- |
| public/images/rose-backdrop.webp | WebP, 960 x 1440 | Tidak | 93312 | Foto atmosfer desktop | Dibuat orisinal dengan imagegen dalam tugas ini; bukan aset stok/CC dan tidak menyalin gambar brief | Bidang burgundy; nama pasangan tetap berupa teks |
| public/images/demo-couple.webp | WebP, 960 x 1200 | Tidak | 121974 | Potret, cerita, galeri contoh katalog | Pasangan dewasa fiktif yang dibuat imagegen; data/foto ilustratif diberi label, tidak disalin ke undangan pelanggan | Bingkai monogram jika media kosong/gagal |
| public/images/demo-rings.webp | WebP, 960 x 1200 | Tidak | 71820 | Detail cincin pada cerita/galeri contoh | Foto detail fiktif yang dibuat imagegen; bukan foto pelanggan atau stok berlisensi pihak ketiga | Bingkai foto dengan alternatif aksesibel |
| src/components/Stationery.tsx : Botanical | SVG inline, viewBox 160 x 210 | Ya | Termasuk source komponen | Salam, nameplate, acara, busana, wishes | Jalur vektor orisinal ditulis dalam tugas ini; kode mengikuti kepemilikan/lisensi aplikasi, bukan aset unduhan | Konten teks tetap lengkap tanpa SVG |
| src/components/Stationery.tsx : Seal | SVG inline, viewBox 100 x 100 + teks inisial HTML | Ya | Termasuk source komponen | Amplop, RSVP, gift, penutup | Geometri orisinal ditulis untuk master ini | Inisial dan nama tetap tersedia sebagai teks pada cover |
| src/app/globals.css : envelope, paper, corner, print | Bentuk CSS responsif | Ya | Termasuk source stylesheet | Amplop, nameplate, bingkai kertas, foto cetak | Poligon, garis dan bayangan orisinal; tidak memakai tekstur/gambar pihak ketiga | Layout dan teks tetap dapat dibaca; reduced motion tidak memerlukan efek |

Gambar raster total **287106 byte**, dikonversi dari output PNG orisinal ke WebP kualitas 84 dan lebar 960. Tidak ada raster transparan. File PNG asal tidak dibutuhkan saat hosting. Metadata byte final untuk source SVG/CSS dicatat pada `asset-inventory.json` di folder docs ini bersama checksum file distribusi.

Ketentuan output imagegen mengikuti layanan yang digunakan untuk pembuatannya; tidak diberikan klaim lisensi stok, CC atau eksklusivitas pihak ketiga yang tidak ada. Tidak ada foto atau lagu milik pelanggan lain yang digunakan. Pemilik Rimba perlu menyimpan catatan asal aset ini untuk pengelolaan produk.

## Font dan audio

Default: Georgia, Arial, Palatino Linotype dan fallback sistem. Berkas font tidak disertakan/disalin, sehingga tampilan menyesuaikan font yang tersedia di perangkat. Pilihan Playfair Display SC/Mazzard pada editor memakai berkas platform Rimba yang sudah ada; master ini tidak mengubah asal atau ketentuan font tersebut.

Tidak ada rekaman audio baru atau lagu demo. Musik hanya berasal dari katalog track Laravel atau unggahan yang diizinkan snapshot paket. Player tidak membuat permintaan URL kosong.
