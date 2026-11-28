import type {Locale} from './config-types';
const id={
  cover:'Undangan Pernikahan',greeting:'Sebuah undangan',couple:'Dua hati, satu cerita',lovestory:'Seutas kisah kami',akad:'Akad Nikah',resepsi:'Resepsi',dresscode:'Warna hari bahagia',gallery:'Yang ingin kami kenang',video:'Kisah dalam gerak',rsvp:'Sampai berjumpa?',gift:'Tanda kasih',rundown:'Hari yang kami nantikan',turut:'Bersama keluarga',closing:'Dengan sepenuh hati',
  for:'Kepada Yth.',guest:'Keluarga & sahabat',photo:'Foto',maps:'Petunjuk lokasi',calendar:'Simpan tanggal',days:'Hari',hours:'Jam',minutes:'Menit',seconds:'Detik',
  name:'Nama Anda',attendance:'Apakah Anda akan hadir?',yes:'Dengan senang hati',no:'Maaf, belum bisa',guests:'Jumlah tamu',message:'Ucapan untuk mempelai',send:'Kirim konfirmasi',sending:'Mengirim…',
  demoForm:'Form contoh. Konfirmasi tidak dikirim ke mempelai.',privateForm:'Pratinjau editor. Tamu dapat mengirim setelah undangan diterbitkan.',demoSaved:'Simulasi selesai. Tidak ada data yang dikirim.',saved:'Terima kasih. Konfirmasi dan ucapan Anda telah diterima.',failed:'Belum terkirim. Silakan coba kembali.',invalid:'Periksa nama, jumlah tamu (1–10), dan panjang ucapan Anda.',
  copy:'Salin',copied:'Tersalin',copyFailed:'Belum tersalin. Anda dapat menyalin nomor atau alamat di atas.',shipping:'Kirim hadiah',demoGift:'Informasi hadiah ilustratif. Jangan melakukan transfer.',avoid:'Mohon hindari',film:'Putar film',filmError:'Video belum dapat diputar. Coba muat ulang halaman.',
  share:'Bagikan undangan',
  empty:'Foto akan tampil setelah diunggah.',waiting:'Menyiapkan undangan Anda…',connection:'Undangan belum tersambung. Coba muat ulang.',error:'Undangan belum dapat ditampilkan.',reload:'Muat ulang',progress:'Progres undangan',
};
const en:typeof id={
  cover:'Wedding invitation',greeting:'An invitation',couple:'Two hearts, one story',lovestory:'The thread of our story',akad:'Wedding ceremony',resepsi:'Reception',dresscode:'Colours of the day',gallery:'Moments to hold onto',video:'Our story in motion',rsvp:'Will we see you?',gift:'A little love',rundown:'Our day together',turut:'With our families',closing:'With all our hearts',
  for:'Dear',guest:'Family & friends',photo:'Photo',maps:'Get directions',calendar:'Save the date',days:'Days',hours:'Hours',minutes:'Minutes',seconds:'Seconds',
  name:'Your name',attendance:'Will you join us?',yes:'Joyfully accepts',no:'Regretfully declines',guests:'Number of guests',message:'A note for the couple',send:'Send response',sending:'Sending…',
  demoForm:'Demo form. No response is sent to the couple.',privateForm:'Editor preview. Guests can respond once the invitation is published.',demoSaved:'Simulation complete. No data was sent.',saved:'Thank you. Your response and wishes have been received.',failed:'Not sent yet. Please try again.',invalid:'Check your name, guest count (1–10), and message length.',
  copy:'Copy',copied:'Copied',copyFailed:'Could not copy. You can copy the number or address above manually.',shipping:'Send a gift',demoGift:'Illustrative gift details. Please do not transfer money.',avoid:'Please avoid',film:'Play film',filmError:'The video could not play. Try reloading this page.',
  share:'Share invitation',
  empty:'Photos will appear once uploaded.',waiting:'Preparing your invitation…',connection:'The invitation has not connected. Try reloading.',error:'This invitation could not be displayed.',reload:'Reload',progress:'Invitation progress',
};
export const getCopy=(locale:Locale)=>locale==='en'?en:id;
