# Integrasi Laravel Roseraie

Master terdaftar pada WorkspaceThemeCatalog, BundledInvitationRenderer dan builder renderer. Metadata tema masuk ke katalog, admin dan pemilih template pelanggan melalui sinkronisasi existing. Sinkronisasi aktual dibatasi ID Roseraie; desain lain tidak dipulihkan atau diubah.

Route: `/preview/roseraie-scroll`, `/admin/themes/{id}/preview`, `/invitations/{id}/edit`, `/invitations/{id}/preview`, `/u/{slug}`, `/api/v1/invitations/{slug}` dan renderer iframe `/renderers/roseraie-scroll`. Iframe adalah endpoint internal yang menunggu handshake, bukan preview mandiri.

Bridge bersama mempertahankan READY/CONFIG/RENDERED/RSVP_SUBMIT/RSVP_RESULT, validasi origin/source/channel, batas payload 1 MiB dan masa sesi. Validator tipe memeriksa ID/versi/schema, seluruh tipe konten, hak akses dan shareMessage. React meng-escape teks dan helper menolak URL berbahaya.

`invitation.schema.json` memetakan field editor: profil/potret, acara, foto terpisah, kisah, dresscode, rekening/kado, rundown/turut mengundang, informasi tamu, deadline, label acara dan share_message. Warna/font/animasi dan pesan WhatsApp mengikuti custom_style dari snapshot; kisah/resepsi/dresscode mengikuti story; video dan musik mengikuti hak masing-masing. Backend tetap memfilter data; parameter demo/plan pada URL pelanggan tidak membuka fitur.

Katalog/admin membaca profil Warisan dengan data contoh. Preview private menerima data tersimpan/draft tanpa endpoint RSVP. Mode publik hanya mengirim RSVP/ucapan pada undangan aktif milik slug sah dan menunggu HTTP sukses. Akses lintas pemilik dan undangan kedaluwarsa ditolak Laravel. Tidak ada logika pembayaran baru atau perubahan harga, masa aktif dan aturan satu akun/satu undangan.

WhatsApp hanya membuka pesan encoded beserta URL undangan, kemudian dikirim manual oleh pengguna; tidak mengirim blast otomatis. Data rekening dan alamat katalog ditandai DEMO. Daftar ucapan publik, penyedia reminder dan custom domain/TLS tetap status platform.
