# Peta modul Rimba

Dokumen ini mencatat cakupan yang telah dibahas dan diizinkan pengguna dalam percakapan. Target: platform undangan lengkap, menggunakan Laravel/PHP, Tailwind CSS, dan MySQL.

| Modul | Tanggung jawab | Bergantung pada |
| --- | --- | --- |
| identity | Akun email/Google, verifikasi email, pemulihan akun, peran admin/pelanggan | — |
| catalog | Beranda, tema, kategori, preview, paket yang dapat dikelola admin | — |
| orders | Checkout, pesanan, snapshot harga/fitur, transaksi QRIS, struk | identity, catalog |
| invitations | Dashboard, editor, draf, unggahan, publikasi, hak paket, masa aktif | orders |
| guest-response | RSVP, ucapan, daftar tamu | invitations |
| messaging | Pengingat RSVP dan WhatsApp blast pada Warisan | guest-response |
| administration | Pengelolaan konten, paket, tema, pelanggan, dan transaksi | identity, catalog, orders, invitations |

Urutan: identity dan catalog → orders → invitations → guest-response → messaging. Administration dibangun bersama modul yang dikelolanya. Modul tidak saling mengakses kredensial layanan eksternal secara langsung.

Detail kebutuhan: [SPEC.md](./SPEC.md). Daftar pengerjaan: [tasks/todo.md](./tasks/todo.md).
