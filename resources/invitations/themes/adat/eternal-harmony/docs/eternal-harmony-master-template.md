# RIMBA — Eternal Harmony | Chinese Heritage

Referensi: https://evelynhendry.katsudoto.id/435344 — ditinjau 10 Desember 2026. Bahasa Indonesia, mobile-first 412 px. Paket pendamping: `RIMBA-Eternal-Harmony-Assets.zip`.

## 1. Arah desain ATM

- Amati: halaman referensi memiliki cover personal, hero, countdown, kutipan, profil mempelai, galeri dan film, Tea Pai dan resepsi, dress code, rundown, live streaming, cerita, gift, filter, ucapan dan penutup. Konten halaman terverifikasi; rendering visual dan motion asli tidak terukur.
- Tiru pola narasi, personalisasi, pengulangan ornamen, pemisahan acara adat dan resepsi, bukan teks/kode/aset sumber.
- Modifikasi: pintu oriental dua daun, moon gate, kisi geometris, peony, jenjang, awan ruyi, hongbao. Imperial Red, Antique Gold dan Ivory. Gunakan simbol 囍 (kebahagiaan ganda) sebagai aksen pernikahan, bukan ornamen acak. Konfirmasi adat keluarga; Tea Pai tidak wajib bagi semua pasangan.
- Tingkatkan: ritme warna terang/gelap, ruang kosong, native scroll, hierarki tanggal, kontrol audio, video on demand, state form, aksesibilitas. Tidak menggunakan filter Instagram AR lama sebagai dependensi; sediakan bingkai foto lokal atau tautan eksternal yang valid.
- Audit repo dahulu; Laravel/Blade/Vite diasumsikan. Pertahankan logika dashboard, satu undangan per pelanggan dan hak paket. Jangan membuat backend kedua. Pelanggan mengedit teks, foto, warna; struktur tema tetap. Semua contoh data dummy. Jangan regenerasi foto pelanggan.

## 2. Arsitektur halaman & flow

Cover → Hero → Countdown → Quote → Couple → Gallery → Film → Event/Maps → Dress Code → Rundown → Live → Story → Gift → Photo Frame → Wishes → Thank You → Closing. Kontrol musik persisten. RSVP opsional, default off (tidak terlihat sebagai section tersendiri pada referensi). Dua judul galeri pada sumber dipetakan menjadi satu galeri dan film; verifikasi jika terdapat galeri kedua.

- Cover 100svh; konten setelahnya natural height. Hero 85–92svh agar section berikutnya sedikit terlihat. Tidak memakai scroll hijacking atau snap wajib.
- Desktop: kanvas 480px di kanan, panel visual tetap di kiri (opsional), bukan duplikasi DOM konten. Mobile satu kolom.
- Padding 24px, pada <=360px 16px; lebar konten 364px pada 412px. Section padding 64–80px, gap 16–24px.
- State umum: data kosong menyembunyikan fitur opsional; tampilkan fallback bermakna pada bagian wajib. Loading form tidak menggeser layout. Data pribadi tamu tidak masuk metadata publik.

## 3. Spesifikasi per section

Aset dalam ZIP memiliki PNG dan WebP dengan ukuran asli pada `assets/manifest.json`. Ukuran di bawah adalah target produksi/display, bukan klaim resolusi render. Foto pelanggan diunggah melalui dashboard; tidak disertakan. Gunakan rasio stabil dan `object-position` yang dapat diatur. Semua jalur relatif ke folder aset tema.

### 01 — Cover / Gerbang Harmoni
- UI: layar burgundy, dua pintu di tengah, panel nama tamu dan CTA di atas pintu, nama pasangan 44–54px, CTA 48px. Simbol 囍 kecil. Pintu diselaraskan pada garis tengah dan diletakkan di atas background burgundy; jangan stretch gambar.
- Copy: “Dengan sukacita, kami mengundang Anda untuk menyaksikan awal perjalanan kami.” / “Kepada Yth. {{guest.name}}” / “Buka Undangan”. Badge kategori tamu hanya bila diizinkan.
- Aset: `gate-left.webp`, `gate-right.webp` (target 500×1000 masing-masing), `double-happiness.svg`, `lattice-corner.webp`, `paper-pattern.svg`. Pintu hasil render belum setinggi target; cek sambungan dan gunakan contain, bukan pembesaran paksa.
- Data: `guest.name`, `guest.category`, `couple.shortNames`, `theme.coverVariant`.
- State: closed/opening/open; CTA tunggal, fallback bila aset gagal.

### 02 — Hero / Dua Hati
- UI: moon gate diameter 300–340px, foto dalam mask bundar di belakang frame, peony pada dua sudut bawah tanpa menutup teks. Nama 52px, tanggal 14px, hashtag 12px.
- Copy: “Dua hati, satu perjalanan.”
- Aset: `moon-frame.webp`, `peony-left.webp`, `peony-right.webp`, foto `hero-photo.webp` target 900×1200.
- Data: `couple.shortNames`, `couple.heroPhoto`, `couple.hashtag`, `event.startAt`. Fallback seal dan nama jika foto kosong.

### 03 — Countdown
- UI: panel merah tua, empat kolom angka 32px tabular, label 12px; CTA kalender 48px. Padding 32px.
- Copy: “Menuju hari bahagia” / “Simpan tanggal”.
- Aset: `cloud-divider.webp`, `paper-pattern.svg` (opsional pada panel terang); ikon kalender shared SVG 24px.
- Data: `event.startAt`, `event.endAt`, `timezone`, `event.calendarTitle`. State upcoming/ongoing/finished/invalid; tidak menampilkan negatif.

### 04 — Quote
- UI: ivory, kutipan serif 24px, max 300px, divider 140px, padding 64px.
- Copy original: “Keharmonisan tumbuh ketika dua hati memilih untuk saling menjaga, hari demi hari.”
- Aset: `cloud-divider.webp`, `crane-pair.webp` di bawah teks (lebar 150px).
- Data: `quote.text`, `quote.author` opsional.

### 05 — Couple
- UI: foto vertikal 230×290px, frame geometris, nama 36px, orang tua 15px, ampersand 56px, jarak 32px.
- Copy: “Dengan restu keluarga, kami melangkah menuju kehidupan bersama.” / “Putra dari” / “Putri dari”.
- Aset: `lattice-frame.webp`, `peony-left.webp`, `peony-right.webp`; `groom.webp`, `bride.webp` target 700×900.
- Data: `couple.groom` dan `couple.bride` masing-masing name, parents, photo, instagram, chineseName (opsional). Nama Mandarin hanya dari pelanggan; jangan menerjemahkan otomatis. Sembunyikan IG jika kosong.

### 06 — Gallery
- UI: satu foto lebar 16:10, dua portrait 3:4, diikuti foto lebar; gap 8px. Lightbox dengan tombol tutup, prev/next, swipe opsional, keyboard dan focus return.
- Copy: “Momen yang kami simpan bersama.”
- Aset: `gallery-01.webp` dst, target sisi panjang 1000px, `lattice-corner.webp` dekorasi luar grid.
- Data: `gallery[]` src, alt, width, height, focalPoint. Empty hide; placeholder saat gagal; batasi jumlah sesuai paket.

### 07 — Wedding Film
- UI: poster 16:9, play 56px, judul 34px; muat player hanya setelah tap.
- Copy: “Kisah kami dalam rangkaian gambar.” / “Putar film”.
- Aset: `film-poster.webp` 960×540 dari pelanggan, `cloud-divider.webp`; play icon shared.
- Data: `film.url`, `film.poster`, `film.title`. Error: tampilkan tautan aman; pause musik selama video, resume hanya bila sebelumnya aktif dan browser mengizinkan.

### 08 — Wedding Event / Tea Pai & Resepsi
- UI: tanggal 64px, bulan dan hari 14px, kartu event satu kolom padding 24px, border emas 1px, ikon 80px, CTA peta 48px.
- Copy: “Hari penuh kebahagiaan” / “Tea Pai — penghormatan dan ungkapan terima kasih kepada keluarga” / “Resepsi Pernikahan” / “Lihat lokasi”. Penjelasan Tea Pai dapat disesuaikan keluarga.
- Aset: `tea-set.webp`, `lantern.webp`, `lattice-corner.webp`, `cloud-divider.webp`.
- Data: `events[]` id, type, title, description, startAt, endAt, timezone, venue, address, mapUrl, visibility. Tea Pai privat jika hanya untuk keluarga: filter server-side, jangan sekadar CSS. Mendukung acara berbeda hari/lokasi. Jangan load iframe peta otomatis.

### 09 — Dress Code
- UI: judul 36px, swatch 36px dengan label nama warna, dua kolom ilustrasi opsional; pada layar kecil susun vertikal.
- Copy: “Kami mengundang Anda hadir dengan busana sesuai panduan berikut.”
- Aset: gunakan `lattice-corner.webp`; ikon busana SVG shared atau foto busana pelanggan (opsional, tidak disertakan dalam ZIP). Hindari asumsi warna yang wajib/dilarang.
- Data: `dressCode.title`, description, colors[], images[]. Empty hide.

### 10 — Rundown
- UI: timeline vertikal dengan titik berlian, waktu tabular 14px, judul item 16px, jarak 24px. Group berdasarkan event.
- Copy: “Rangkaian hari istimewa kami.”
- Aset: `cloud-divider.webp`, marker CSS diamond.
- Data: `rundown[]` eventId, startAt, title, description. Urutkan timestamp, tampilkan zona waktu, jangan menduga agenda keluarga.

### 11 — Live Streaming
- UI: poster 16:9, CTA 48px, status teks.
- Copy: “Walau terpisah jarak, mari berbagi kebahagiaan.” / “Saksikan siaran”.
- Aset: `live-poster.webp` 960×540 dari pelanggan; `lantern.webp` aksen kecil.
- Data: `live.url`, poster, startAt, endAt, replayUrl. State upcoming/live/ended/error; status berdasarkan jadwal bukan klaim siaran aktual.

### 12 — Love Story / Gulungan Kisah
- UI: kartu narasi ivory, motif kertas, foto 4:3, nomor bab 12px, heading 30px, body 16px; setiap bab pada alur vertikal.
- Copy contoh: “Pertemuan — Sebuah sapaan sederhana menjadi awal cerita.” / “Bertumbuh bersama — Kami belajar saling memahami dalam setiap musim.” / “Janji — Kini kami memilih melangkah bersama.” Jangan menampilkan kisah contoh sebagai fakta pasangan.
- Aset: `paper-pattern.svg`, `peony-left.webp`, `crane-pair.webp`, `story-01.webp` dst dari pelanggan 900×675.
- Data: `stories[]` title, date, description, image. Empty hide.

### 13 — Wedding Gift / Hongbao Digital
- UI: ilustrasi hongbao 200px, rekening sebagai kartu merah, nomor 22px tabular, tombol salin 44px. Konfirmasi hadiah hanya bila fitur tersedia.
- Copy: “Doa dan kehadiran Anda adalah hadiah yang berharga. Jika berkenan, tanda kasih dapat disampaikan melalui pilihan berikut.” / “Salin nomor rekening”.
- Aset: `hongbao.webp`, `cloud-divider.webp`, copy icon shared.
- Data: `gift.accounts[]` bank, number, holder; `gift.confirmationEnabled`. Copy sukses hanya setelah clipboard berhasil; fallback pilih teks. Bukti transfer bersifat privat, bukan verifikasi pembayaran.

### 14 — Wedding Photo Frame
- UI: preview 9:16, unggah foto, preview, simpan/bagikan. Alternatif link eksternal jika tersedia.
- Copy: “Abadikan momen kebahagiaan Anda.” / “Buat foto kenangan”.
- Aset: `lattice-corner.webp`, `peony-left.webp`, `peony-right.webp`; komposisi frame Canvas 1080×1920 dengan area foto terbuka, bukan filter AR Instagram. Output PNG dinamis.
- Data: `social.enabled`, `social.hashtag`, `social.externalUrl`, `social.frameVariant`. Proses lokal, resize foto besar, revoke object URLs, tangani orientasi EXIF dan kegagalan share.

### 15 — Wishes (RSVP opsional)
- UI: nama 48px, textarea min 100px, tombol 48px, daftar ucapan 5–10 per batch, avatar inisial.
- Copy: “Doa dan harapan” / “Tuliskan doa terbaik Anda” / “Kirim ucapan” / “Ucapan belum terkirim. Coba kembali.”
- Aset: `cloud-divider.webp`, `double-happiness.svg` aksen kecil.
- Data: `wishes[]` id,name,message,createdAt,status; `rsvp` attendance,partySize,guestToken jika aktif. Empty: “Jadilah yang pertama mengirim doa.”
- State: idle/submitting/success/error/moderation; jangan tampilkan pending sebagai sudah publik.

### 16 — Thank You
- UI: ivory, teks max 300px, peony kecil dan divider, padding 80px.
- Copy: “Terima kasih atas doa, restu, dan kehadiran Anda. Semoga kebahagiaan hari ini menjadi kenangan yang selalu hangat.”
- Aset: `peony-left.webp`, `peony-right.webp`, `cloud-divider.webp`.
- Data: `closing.thankYouMessage`.

### 17 — Closing
- UI: burgundy, foto moon gate, jenjang di bawah, nama 48px, seal, hashtag, identitas RIMBA. Tinggi 80–100svh.
- Copy: “Sampai bertemu di hari bahagia kami.”
- Aset: `moon-frame.webp`, `crane-pair.webp`, `double-happiness.svg`, `closing-photo.webp` dari pelanggan 900×1200.
- Data: `closing.photo`, message, `couple.shortNames`, hashtag. Fallback nama dan seal.

### Floating music control
- Tombol 44×44px di kanan bawah dengan safe-area, label aksesibel “Putar musik” / “Jeda musik”, ikon shared. Jangan menutup CTA atau input.
- Data: `music.src`, enabled; status play/pause/error; tidak autoplay sebelum tap.

## 4. Design system

| Token | Nilai |
|---|---|
| primary | #781E2C |
| dark | #40131D |
| accent | #C4A36B |
| background | #F6EFE1 |
| jade | #637568 |
| ink | #302522 |
| muted | #6D6058 |
| success | #38634B |
| error | #A12C35 |
| border | #D5C3A5 |

- Judul: Cormorant Garamond 34–42px, nama 48–60px; body: Jost 15–16px, line-height 1.6; caption 12–13px; label 11–12px. Nama Mandarin opsional: Noto Serif SC subset sesuai glyph. WOFF2 self-host sesuai lisensi; fallback serif/sans. Font tidak disertakan.
- Spacing 4/8/12/16/24/32/48/64/80/96px. Radius 4px tombol, 8px kartu, full untuk music. Shadow 0 8px 24px rgba(48,37,34,.08). Hindari gold text kecil pada ivory; gunakan ink atau primary.
- Primary CTA merah/ivory; secondary border primary; focus outline 2px dengan offset 3px; touch target 44px; input font >=16px untuk iOS.
- Reusable: Button, SectionTitle, Ornament, PortraitFrame, EventCard, Countdown, Timeline, Modal, Lightbox, Toast, AudioControl, VideoFacade, FormField, GiftCard, PhotoFrame. Business logic shared, tema hanya tokens/aset/variant.

## 5. Motion specification

Gunakan transform/opacity, native scroll, easing reveal `cubic-bezier(.22,1,.36,1)`, easing gate `cubic-bezier(.65,0,.35,1)`. Stagger 80ms maksimal 4 item; tidak replay saat scroll balik. Target 60fps bila perangkat mendukung, ukur pada perangkat nyata. Tidak ada parallax terus-menerus.

| Section | Trigger | Masuk / keluar | Durasi | Performa |
|---|---|---|---|---|
| Cover | load | text opacity 0→1 | 650ms | preload gate |
| Gate | tap | CTA fade; kiri/kanan translate ±105%, overlay hidden | 1200ms | transform only; sementara will-change |
| Hero | gate selesai | foto scale 1.03→1, nama fade-up 12px | 850ms | hero eager |
| Countdown | scroll | group fade-up 12px | 450ms | tanpa flip angka |
| Quote | scroll | opacity | 650ms | statis |
| Couple | scroll | frame+foto fade-up, teks stagger | 750ms | satu wrapper |
| Gallery | scroll | tile fade-up 12px | 550ms | lazy, stagger cap |
| Film | tap | poster→player | 250ms | iframe on demand |
| Event | scroll | tanggal fade, kartu reveal | 650ms | transform/opacity |
| Dress | scroll | group fade | 450ms | swatch statis |
| Rundown | scroll | kelompok timeline fade-up | 600ms | no layout animation |
| Live | scroll | poster fade | 500ms | lazy |
| Story | scroll | bab fade-up 16px | 700ms | per bab |
| Gift | scroll/tap | kartu fade; modal slide/fade | 600/250ms | focus trap |
| Photo frame | scroll/tap | preview fade; state crossfade | 500/200ms | canvas on demand |
| Wishes | submit | feedback opacity | 180ms | aria-live |
| Thanks | scroll | teks fade | 650ms | no exit |
| Closing | scroll | foto scale 1.03→1; jenjang fade | 900ms | one-shot |

Exit untuk section selain cover/modal/player adalah natural scroll, tidak ada hide otomatis. Reduced motion: gate langsung hilang, semua reveal terlihat, no smooth scroll/zoom/stagger. Jika JS gagal, konten tetap tersedia.

## 6. Coding-ready implementation

### Struktur

```text
resources/views/invitations/eternal-harmony/{index,layout,sections/*}.blade.php
resources/css/invitations/eternal-harmony/{tokens,layout,components,motion}.css
resources/js/invitations/{opening,reveal,audio,countdown,gallery,forms,photo-frame}.js
public/templates/eternal-harmony/assets/   # extract ZIP assets here
public/templates/eternal-harmony/manifest.json
```

Gunakan pola aktual repo; jangan duplikasi modul shared. Manifest theme dan registry menautkan slug ke view dan assets. Data dipetakan lewat adapter existing.

```json
{"template":"eternal-harmony","locale":"id-ID","timezone":"Asia/Pontianak","guest":{"name":"Tamu Undangan"},"couple":{"shortNames":"Adrian & Clara","heroPhoto":null,"groom":{"name":"Adrian","parents":[]},"bride":{"name":"Clara","parents":[]}},"event":{"startAt":"2027-06-27T15:00:00+07:00","endAt":"2027-06-27T21:00:00+07:00"},"events":[],"gallery":[],"stories":[],"rundown":[],"gift":{"accounts":[]},"music":{"enabled":true,"src":null},"features":{"gallery":true,"film":true,"dressCode":true,"rundown":true,"live":true,"story":true,"gift":true,"photoFrame":true,"wishes":true,"rsvp":false}}
```

Feature flags efektif = konfigurasi pelanggan ∩ hak paket backend ∩ visibility tamu. Escape Blade `{{ }}`; jangan inject HTML user. Validasi URL protokol https/http sesuai kebutuhan; allowlist provider embed. Data tanggal dummy tidak disalin dari pasangan referensi.

### Opening gate

Markup default: cover `hidden`, main tidak inert agar no-JS tetap berfungsi; JS mengaktifkan cover setelah handler terpasang. Elemen `#cover`, `#open-invitation`, `#main`, `#hero` (tabindex=-1). Cover berisi `.gate-left`, `.gate-right`, `.cover-copy`. Pintu visual dapat memiliki background frame; pastikan gambar tidak distorsi.

```css
:root { --primary:#781E2C; --dark:#40131D; --gold:#C4A36B; --paper:#F6EFE1; --ink:#302522; --ease:cubic-bezier(.22,1,.36,1); }
[hidden]{display:none!important}
#cover{position:fixed;inset:0;z-index:1000;overflow:hidden;background:transparent;display:grid;place-items:center}
.gate-left,.gate-right{position:absolute;top:0;bottom:0;width:50%;background-color:var(--dark);background-repeat:no-repeat;background-position:center;background-size:contain;transition:transform 1200ms cubic-bezier(.65,0,.35,1)}
.gate-left{left:0;background-image:url('/templates/eternal-harmony/assets/gate-left.webp')}
.gate-right{right:0;background-image:url('/templates/eternal-harmony/assets/gate-right.webp')}
.cover-copy{position:relative;z-index:1;transition:opacity 200ms ease}
.opening .gate-left{transform:translateX(-105%)}
.opening .gate-right{transform:translateX(105%)}
.opening .cover-copy{opacity:0;pointer-events:none}
.cover-locked{overflow:hidden}
@media(prefers-reduced-motion:reduce){.gate-left,.gate-right,.cover-copy{transition:none}}
```

```js
const cover=document.querySelector('#cover');
const main=document.querySelector('#main');
const btn=document.querySelector('#open-invitation');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(cover && main && btn){
  let opening=false;
  const finish=()=>{cover.hidden=true;main.inert=false;document.body.classList.remove('cover-locked');document.querySelector('#hero')?.focus({preventScroll:true});};
  btn.addEventListener('click',()=>{
    if(opening)return;opening=true;btn.disabled=true;
    try { startMusic(); } catch(e) { /* music optional */ }
    if(reduced.matches){finish();return;}
    cover.classList.add('opening');setTimeout(finish,1250);
  });
  cover.hidden=false;main.inert=true;document.body.classList.add('cover-locked');btn.focus({preventScroll:true});
}
```

### Scroll reveal

```css
.motion-ready [data-reveal]:not(.visible){opacity:0;transform:translateY(16px)}
[data-reveal]{transition:opacity 650ms var(--ease),transform 650ms var(--ease);transition-delay:var(--delay,0ms)}
[data-reveal]:focus-within{opacity:1!important;transform:none!important}
@media(prefers-reduced-motion:reduce){[data-reveal],.motion-ready [data-reveal]:not(.visible){opacity:1;transform:none;transition:none}html{scroll-behavior:auto}}
```

```js
if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
 const nodes=[...document.querySelectorAll('[data-reveal]')];
 const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target)}}),{threshold:0.05});
 nodes.forEach(n=>io.observe(n));document.documentElement.classList.add('motion-ready');
}
```

### Modal micro-motion

```css
dialog[open]{animation:modal-in 250ms var(--ease) both}
@keyframes modal-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){dialog[open]{animation:none}}
```

Gunakan `showModal()`, tombol close, Escape, label via aria-labelledby, kembalikan fokus. Fallback jika dialog tidak didukung: panel inline.

### Audio

```js
const audio=document.querySelector('#wedding-audio');
const key='rimba:music:'+document.body.dataset.invitationId;
let enabled=true;try{enabled=localStorage.getItem(key)!=='off'}catch{}
async function startMusic(){if(audio&&enabled){try{await audio.play()}catch{/* expose manual play */}}}
function toggleMusic(){if(!audio)return;enabled=audio.paused;try{localStorage.setItem(key,enabled?'on':'off')}catch{};if(enabled)startMusic();else audio.pause()}
```

Pasang handler tombol, update aria-pressed lewat event play/pause/error. Pause saat film dimainkan; simpan keadaan sebelumnya. Jangan mulai ulang musik tanpa gesture jika diblokir. Jika src kosong, sembunyikan control.

### Countdown

```js
function remaining(startAt,endAt){const s=Date.parse(startAt),e=Date.parse(endAt),n=Date.now();if(!Number.isFinite(s)||!Number.isFinite(e)||e<s)return{status:'invalid'};if(n>=e)return{status:'finished'};if(n>=s)return{status:'ongoing'};const t=Math.ceil((s-n)/1000);return{status:'upcoming',days:Math.floor(t/86400),hours:Math.floor(t/3600)%24,minutes:Math.floor(t/60)%60,seconds:t%60}}
```

Render setiap detik berdasarkan Date.now, hentikan interval saat finished/unmount, refresh saat visibilitychange. ISO offset wajib, display `Intl.DateTimeFormat('id-ID',{timeZone:...})`. Kalender .ics UTC dengan CRLF dan escaping; jangan ikutkan token tamu.

### RSVP, gift, wishes

- Server: CSRF, signed guest token/authorization, rate limit per invitation/IP, honeypot, validation, idempotency token, bounded lengths (nama 100, ucapan 500). RSVP party size dibatasi kuota. Jangan mengumpulkan data ekstra tanpa kebutuhan.
- Flow: validate → disable submit → POST → 201/422/429/5xx → feedback aria-live → re-enable. Preserve input on failure; retry dengan idempotency key yang sama. Bukti transfer private storage, MIME+signature validation, max 3MB, akses owner authorized. Jangan klaim transfer terverifikasi.
- Wishes GET cursor pagination 10/batch; sort created_at+id; output escaped. Optimistic row berstatus pending lokal, replace dengan ID server jika sukses, rollback jika gagal; jika moderated tampilkan status menunggu moderasi, bukan publik. Abort request ketika view dibuang.
- Photo frame: load local file, decode, downscale, draw cover crop pada canvas 1080×1920, overlay corner/peony assets same-origin, export PNG Blob, share jika `navigator.canShare` mendukung file atau save fallback. Jangan unggah ke server. Batasi input besar dan tangani canvas tainted/error.

## 7. Edge cases & QA

- 320/360/390/412/430px, landscape, desktop. Nama panjang wrap, jangan clip. `100svh` fallback `100vh`, safe-area env(), keyboard iOS, input 16px. Hindari fixed background di iOS. Test scroll unlock dan focus.
- Low-end Android: test opening, scrolling, memory decode. Initial transfer target <=1MB, total visual <=3MB (di luar media pelanggan), font <=180KB, JS gzip <=120KB. Ukur LCP <=2.5s, INP <=200ms, CLS <=0.1 sebagai target, bukan hasil benchmark. Lazy load offscreen, set width/height, srcset, video facade. WebP fallback PNG bila perlu.
- Aksesibilitas: WCAG AA 4.5:1 teks biasa, 3:1 teks besar dan komponen relevan; test token custom; alt foto bermakna, dekorasi alt kosong, headings urut, keyboard, focus visible, label form, error text, aria-live hanya status penting (bukan countdown tiap detik), reduced motion. Jangan sembunyikan konten penting jika JS gagal.
- SEO: title pasangan, description, OG 1200×630 dari aset dan data publik, canonical tanpa token, noindex undangan privat, tidak membocorkan nama tamu atau acara privat.

### Checklist rilis
- [ ] Audit existing repo dan data mapping; tidak merusak tema lain.
- [ ] Periksa semua PNG/WebP pada background merah dan ivory, alpha halo, crop, seam pintu dan bukaan frame.
- [ ] Verifikasi simbol 囍 dengan font CJK atau outline yang benar; konfirmasi tradisi dan nama dengan pelanggan.
- [ ] Semua data contoh diganti variabel; empty states dan long text diuji.
- [ ] Gate double tap, reduced motion, no-JS, scroll/focus, audio rejection diuji.
- [ ] Countdown lintas timezone, expired, multi-event dan kalender diuji.
- [ ] Lightbox, film, live, clipboard, canvas share, error jaringan diuji.
- [ ] Form validation, moderation, duplicate submission, private gift upload, entitlement dan isolation diuji.
- [ ] WCAG, keyboard, screen reader, mobile real device, slow 4G dan performance budget diuji.
- [ ] Preview dashboard, perubahan teks/foto/warna, publish, rollback, dan regresi tema lain diuji.

### Urutan eksekusi untuk Codex
1. Audit repository, registry template, schema, fitur paket dan shared components. Catat perbedaan dari asumsi dokumen.
2. Extract ZIP, inspect alpha dan native size manifest, integrasikan token dan layout responsive.
3. Bangun seluruh section statis dengan data adapter, lalu states dan interaksi; jangan hardcode data pasangan contoh.
4. Tambahkan motion terakhir setelah layout stabil. Uji no-JS dan reduced motion.
5. Integrasikan dashboard dan entitlement backend, jalankan QA, laporkan file berubah, test yang lulus/gagal dan pekerjaan tersisa.

Batasan: aset original sudah dipisahkan, tersedia PNG/WebP, alpha rendah dibersihkan; belum diperiksa dalam browser produksi dan belum di-upscale. SVG seal bergantung font CJK; paper pattern geometris bukan lukisan pegunungan. Foto, font, video, audio, ikon shared dan ilustrasi dress code spesifik tidak disertakan. Snippet belum diuji pada repo aktual. Visual/motion referensi asli tidak terverifikasi langsung; desain ini merupakan interpretasi original.
