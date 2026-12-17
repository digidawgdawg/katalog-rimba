import type {Locale} from './config-types';
const id={
  cover:'Undangan Pernikahan',greeting:'Kutipan',couple:'Pernikahan Kami',lovestory:'Kisah Kami',akad:'Akad Nikah',resepsi:'Resepsi',dresscode:'Busana',gallery:'Potret Kami',video:'Film Kami',rsvp:'Konfirmasi Kehadiran',gift:'Tanda Kasih',rundown:'Susunan Acara',turut:'Turut Mengundang',closing:'Terima Kasih',
  weddingDay:'Hari Bahagia',saveDate:'Simpan Tanggalnya',footage:'Sepenggal cerita sebelum hari bahagia kami.',rsvpIntro:'Kehadiran dan doa Anda adalah hadiah terindah bagi kami.',
  ladies:'Wanita',gentlemen:'Pria',dressIntro:'Kami akan berbahagia bila Anda hadir dalam warna-warna berikut.',bride:'Mempelai wanita',groom:'Mempelai pria',
  for:'Kepada Yth.',guest:'Keluarga & sahabat',photo:'Foto',maps:'Lihat lokasi',calendar:'Simpan di kalender',days:'Hari',hours:'Jam',minutes:'Menit',seconds:'Detik',
  name:'Nama Anda',attendance:'Apakah Anda akan hadir?',yes:'Dengan senang hati hadir',no:'Maaf, belum bisa hadir',guests:'Jumlah tamu',message:'Ucapan & doa untuk mempelai',send:'Kirim konfirmasi',sending:'Mengirim…',
  demoForm:'Form contoh. Konfirmasi tidak dikirim ke mempelai.',privateForm:'Pratinjau editor. Tamu dapat mengirim setelah undangan diterbitkan.',demoSaved:'Simulasi selesai. Tidak ada data yang dikirim.',saved:'Terima kasih. Konfirmasi dan ucapan Anda telah diterima.',failed:'Belum terkirim. Silakan coba kembali.',invalid:'Periksa nama, jumlah tamu (1–10), dan panjang ucapan Anda.',
  copy:'Salin nomor',copied:'Tersalin',copyFailed:'Belum tersalin. Anda dapat menyalin nomor atau alamat di atas.',copyAddress:'Salin alamat',accountNumber:'Nomor rekening',accountName:'Atas nama',shipping:'Kirim Hadiah',shippingIntro:'Hadiah dapat dikirim ke alamat berikut.',demoGift:'Informasi hadiah ilustratif. Jangan melakukan transfer.',giftIntro:'Doa dan kehadiran Anda sudah lebih dari cukup. Bila ingin memberi tanda kasih, Anda dapat mengirimkannya melalui:',avoid:'Mohon hindari',palette:'Palet busana',filmError:'Video belum dapat diputar. Coba muat ulang halaman.',
  previous:'Kisah sebelumnya',next:'Kisah berikutnya',
  waiting:'Menyiapkan undangan Anda…',connection:'Undangan belum tersambung. Coba muat ulang.',error:'Undangan belum dapat ditampilkan.',reload:'Muat ulang',progress:'Progres undangan',
};
const en:typeof id={
  cover:'Wedding Invitation',greeting:'A Verse',couple:'The Wedding of',lovestory:'Our Story',akad:'Holy Matrimony',resepsi:'Reception',dresscode:'Dress Code',gallery:'Portraits of Us',video:'Our Footage',rsvp:'RSVP',gift:'Wedding Gift',rundown:'Rundown',turut:'With Our Families',closing:'Thank You',
  weddingDay:"It's The Day",saveDate:'Save The Date',footage:'A glimpse of us before the big day.',rsvpIntro:'Your presence and prayers are the loveliest gift to us.',
  ladies:'Women',gentlemen:'Men',dressIntro:'We would be delighted to see you in these colours.',bride:'The bride',groom:'The groom',
  for:'Dear',guest:'Family & friends',photo:'Photo',maps:'View maps',calendar:'Add to calendar',days:'Days',hours:'Hours',minutes:'Minutes',seconds:'Seconds',
  name:'Your name',attendance:'Will you join us?',yes:'Joyfully accepts',no:'Regretfully declines',guests:'Number of guests',message:'Wishes for the couple',send:'Send response',sending:'Sending…',
  demoForm:'Demo form. No response is sent to the couple.',privateForm:'Editor preview. Guests can respond once the invitation is published.',demoSaved:'Simulation complete. No data was sent.',saved:'Thank you. Your response and wishes have been received.',failed:'Not sent yet. Please try again.',invalid:'Check your name, guest count (1–10), and message length.',
  copy:'Copy number',copied:'Copied',copyFailed:'Could not copy. You can copy the number or address above manually.',copyAddress:'Copy address',accountNumber:'Account number',accountName:'Account name',shipping:'Send a Gift',shippingIntro:'Gifts may be sent to the address below.',demoGift:'Illustrative gift details. Please do not transfer money.',giftIntro:'Your blessing and presence are more than enough. Should you wish to send a token of love, you may use:',avoid:'Please avoid',palette:'The attire palette',filmError:'The video could not play. Try reloading this page.',
  previous:'Previous chapter',next:'Next chapter',
  waiting:'Preparing your invitation…',connection:'The invitation has not connected. Try reloading.',error:'This invitation could not be displayed.',reload:'Reload',progress:'Invitation progress',
};
export const getCopy=(locale:Locale)=>locale==='en'?en:id;
