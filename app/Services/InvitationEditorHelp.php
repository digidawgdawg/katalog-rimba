<?php

namespace App\Services;

class InvitationEditorHelp
{
    private const FIELDS = [
        'title' => 'Tulis judul yang menyambut tamu pada sampul, misalnya Undangan Pernikahan Kami.',
        'bride' => 'Gunakan nama panggilan mempelai wanita. Nama ini dipakai pada sampul dan bagian pasangan.',
        'groom' => 'Gunakan nama panggilan mempelai pria. Nama ini dipakai pada sampul dan bagian pasangan.',
        'hashtag' => 'Tulis hashtag pernikahan Anda, misalnya #KisahRaniDika.',
        'couple_quote' => 'Tulis kutipan atau pesan singkat dari pasangan untuk tamu.',
        'loading_text' => 'Tulis sapaan singkat yang tampil ketika undangan sedang dimuat.',
        'greeting_heading' => 'Ubah judul sapaan pembuka. Kosongkan untuk memakai judul asli template.',
        'greeting_text' => 'Tulis salam dan ajakan menghadiri pernikahan. Kosongkan untuk memakai teks asli template.',
        'date' => 'Pilih tanggal pernikahan melalui kalender. Tanggal ini digunakan pada bagian-bagian undangan.',
        'ceremony_label' => 'Sesuaikan nama upacara, misalnya Akad Nikah, Pemberkatan, atau Upacara Teh.',
        'time' => 'Ketik jam 24 jam dalam WIB, misalnya 09.00 atau 09:00.',
        'venue' => 'Tulis nama tempat beserta alamat akad atau pemberkatan agar mudah ditemukan tamu.',
        'map_url' => 'Salin tautan berbagi lokasi dari Google Maps atau layanan peta yang didukung. Gunakan tautan lengkap https://.',
        'reception_label' => 'Tulis nama acara kedua, misalnya Resepsi atau Syukuran Pernikahan.',
        'reception_time' => 'Ketik waktu mulai resepsi dalam WIB, misalnya 11.30 atau 11:30.',
        'reception_venue' => 'Tulis nama tempat dan alamat resepsi, termasuk jika sama dengan lokasi akad.',
        'reception_map_url' => 'Tempel tautan berbagi peta khusus lokasi resepsi, dimulai dengan https://.',
        'video_url' => 'Tempel tautan video YouTube yang dapat ditonton dan disematkan pada undangan.',
        'story_heading' => 'Tulis judul cerita pasangan, misalnya Awal Pertemuan atau Perjalanan Kami.',
        'story_year' => 'Isi tahun atau periode cerita, misalnya 2024 atau Januari 2025.',
        'story' => 'Ceritakan pertemuan dan perjalanan pasangan dengan bahasa Anda sendiri.',
        'dresscode_theme' => 'Sebutkan gaya busana yang disarankan, misalnya Formal atau Nuansa Earth Tone.',
        'dresscode' => 'Tulis pesan singkat agar tamu memahami busana yang diharapkan.',
        'dresscode_avoid' => 'Tulis satu warna atau busana yang dihindari pada setiap baris.',
        'bank_name' => 'Tulis nama bank atau layanan tujuan hadiah, misalnya BCA atau Mandiri.',
        'bank_number' => 'Salin nomor rekening tujuan hadiah dengan teliti sesuai data bank Anda.',
        'bank_holder' => 'Tulis nama pemilik rekening sesuai data pada bank.',
        'gift_recipient' => 'Tulis nama orang yang akan menerima kiriman hadiah fisik.',
        'gift_address' => 'Tulis alamat pengiriman lengkap, termasuk kota dan kode pos.',
        'gift_notes' => 'Tambahkan petunjuk pengiriman jika diperlukan, misalnya titipkan kepada penerima tamu.',
        'rundown' => 'Susun waktu dan nama kegiatan sesuai urutan acara, satu kegiatan per baris.',
        'inviting' => 'Tulis nama keluarga atau pihak yang turut mengundang, satu nama atau kelompok per baris.',
        'rsvp_deadline' => 'Pilih tanggal batas konfirmasi kehadiran yang Anda inginkan.',
        'guest_transport' => 'Jelaskan akses atau transportasi yang tersedia, misalnya rute menuju lokasi atau layanan antar-jemput.',
        'guest_accommodation' => 'Tuliskan saran penginapan atau informasi akomodasi untuk tamu dari luar kota.',
        'guest_notes' => 'Tambahkan informasi praktis untuk tamu, misalnya area parkir atau ketentuan lokasi.',
        'share_message' => 'Tulis pesan pengantar ketika membagikan undangan. Nama tamu dan tautan ditambahkan pada pesan berbagi masing-masing tamu.',
        'closing_heading' => 'Ubah judul penutup undangan, misalnya Terima Kasih. Kosongkan untuk memakai teks asli.',
        'closing_text' => 'Tulis ucapan terima kasih untuk tamu. Kosongkan untuk memakai penutup asli template.',
        'closing_source' => 'Isi nama pasangan, sumber kutipan, atau tanda tangan penutup yang ingin ditampilkan.',
        'name' => 'Tulis nama yang akan tampil pada sapaan tamu, misalnya Bapak Rudi & Keluarga.',
    ];

    public function forField(string $name, string $type = 'text', ?string $defaultText = null): string
    {
        if (isset(self::FIELDS[$name])) {
            return self::FIELDS[$name];
        }
        if (preg_match('/\A(?:bride|groom)_(full_name|parents|instagram)\z/', $name, $match)) {
            return match ($match[1]) {
                'full_name' => 'Tulis nama lengkap beserta gelar jika ingin ditampilkan pada profil mempelai.',
                'parents' => 'Tulis nama orang tua, misalnya Bapak Ahmad dan Ibu Siti.',
                'instagram' => 'Cukup isi username Instagram, tanpa tautan profil yang panjang.',
            };
        }
        if (preg_match('/\Astory_chapters\[[^]]+\]\[(chapter|year|description)\]\z/', $name, $match)) {
            return match ($match[1]) {
                'chapter' => 'Beri judul bab cerita ini, misalnya Pertemuan Pertama atau Lamaran.',
                'year' => 'Isi tahun atau periode kejadian, misalnya 2024. Boleh dikosongkan.',
                'description' => 'Ceritakan kejadian pada bab ini. Kosongkan untuk mengikuti contoh asli template.',
            };
        }
        if (preg_match('/\Arundown_items\[(?:akad|resepsi)\]\[[^]]+\]\[(time|title)\]\z/', $name, $match)) {
            return $match[1] === 'time' ? 'Ketik jam kegiatan dalam WIB, misalnya 09.00 atau 09:00.' : 'Tulis nama kegiatan, misalnya Pembukaan atau Sesi Foto Bersama.';
        }
        if ($defaultText !== null || str_starts_with($name, 'template_text[')) {
            return 'Ubah kalimat atau label pada bagian ini. Kosongkan untuk mengikuti teks asli template.';
        }

        return match ($type) {
            'date' => 'Pilih tanggal melalui kalender sesuai kebutuhan acara.',
            'time' => 'Ketik jam 24 jam, misalnya 09.00 atau 09:00.',
            'url' => 'Tempel tautan lengkap yang dimulai dengan https://.',
            'color' => 'Tekan kotak warna untuk memilih warna yang ingin digunakan.',
            'textarea' => 'Tulis isi yang ingin ditampilkan pada bagian ini, lalu simpan perubahan.',
            default => 'Lengkapi informasi untuk bagian ini, lalu simpan perubahan.',
        };
    }
}
