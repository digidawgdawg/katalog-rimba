<x-layout :title="__($guide['title'])" :text-morph="false">
    @php
        $continueUrl = auth('web')->check() ? route('dashboard') : ($selectedTheme ? route('home', ['tema' => $selectedTheme->slug]).'#package' : route('catalog'));
        $continueLabel = auth('web')->check() ? 'Ke dashboard' : ($selectedTheme ? 'Lanjut pilih paket' : 'Pilih desain');
    @endphp
    <article class="section ordering-guide">
        <div class="container ordering-guide-content">
            <nav class="guide-actions" aria-label="{{ __('Navigasi panduan') }}">
                <a class="text-link" href="{{ $continueUrl }}">{{ __($continueLabel) }}</a>
                <button class="guide-print" type="button" data-print>{{ __('Cetak / Simpan PDF') }}</button>
            </nav>
            <header class="ordering-guide-heading">
                <h1>{{ __($guide['title']) }}</h1>
                <p>{{ __($guide['introduction']) }}</p>
            </header>
            <section class="guide-quick-start" aria-labelledby="guide-start-title">
                <h2 id="guide-start-title">{{ __('Dari memilih desain sampai siap dibagikan') }}</h2>
                <ol class="guide-milestones">
                    <li><h3>{{ __('Pilih desain dan paket') }}</h3><p>{{ __('Buka katalog untuk melihat contoh undangan. Tekan Pilih desain pada desain yang Anda suka, lalu pilih paket sesuai kebutuhan.') }}</p><div class="guidance-task-links"><a href="{{ route('catalog') }}">{{ __('Pilih desain') }}</a>@if($selectedTheme)<a href="{{ route('home', ['tema' => $selectedTheme->slug]) }}#package">{{ __('Lanjut pilih paket') }}</a>@endif</div></li>
                    <li><h3>{{ __('Lengkapi pesanan dan aktifkan akses') }}</h3><p>{{ __('Masuk atau daftar, verifikasi email, lalu isi data awal pasangan. Foto dan rincian acara dapat dilengkapi melalui dashboard setelah akses pengeditan aktif.') }}</p><div class="guidance-task-links"><a href="{{ auth('web')->check() ? route('dashboard') : route('login') }}">{{ __(auth('web')->check() ? 'Ke dashboard' : 'Masuk ke akun') }}</a></div></li>
                    <li><h3>{{ __('Isi, terbitkan, lalu bagikan undangan') }}</h3><p>{{ __('Dari dashboard, tekan Lanjutkan pengisian. Lengkapi data, tekan Simpan Perubahan, dan periksa pratinjau tersimpan. Buka Periksa & bagikan, tekan Terbitkan Undangan, lalu salin tautan umum atau siapkan tautan dengan nama tamu.') }}</p><div class="guidance-task-links"><a href="#guide-editing">{{ __('Pahami cara menyimpan dan membagikan') }}</a></div></li>
                </ol>
            </section>
            <aside class="ordering-guide-access" aria-label="{{ __('Akses dashboard') }}">
                @if(!config('rimba.payments_enabled'))
                    <p>{{ __('Pemesanan saat ini memakai akses langsung. Setelah menyelesaikan formulir pemesanan, Anda dapat melanjutkan ke dashboard tanpa pembayaran.') }}</p>
                @elseif(config('rimba.payment_method') === 'manual_transfer')
                    <p>{{ __('Setelah mengisi pemesanan, transfer ke rekening yang ditampilkan dan kirim bukti transfer melalui halaman pembayaran. Admin memeriksa dana masuk secara manual. Akses pengeditan aktif setelah pembayaran disetujui.') }}</p>
                @elseif(\App\Services\DemoPayments::enabled())
                    <p>{{ __('Website saat ini memakai pembayaran demo tanpa uang sungguhan. Ikuti simulasi pada halaman pesanan hingga berhasil untuk membuka dashboard.') }}</p>
                @else
                    <p>{{ __('Setelah mengisi pemesanan, transfer ke Virtual Account yang ditampilkan pada halaman pembayaran. Akses pengeditan aktif setelah pembayaran dikonfirmasi berhasil.') }}</p>
                @endif
            </aside>
            <section id="guide-editing" class="guide-editing-help" aria-labelledby="guide-editing-title">
                <h2 id="guide-editing-title">{{ __('Saat mengisi undangan') }}</h2>
                <details><summary>{{ __('Apa bedanya menyimpan dan menerbitkan?') }}</summary><p>{{ __('Simpan Perubahan menyimpan isian Anda. Undangan draf belum tersedia untuk tamu. Tekan Terbitkan Undangan setelah memeriksa hasilnya; masa aktif dimulai ketika pertama kali diterbitkan. Jika undangan sudah terbit, perubahan berikutnya tampil setelah Anda menyimpannya.') }}</p></details>
                <details><summary>{{ __('Tautan mana yang dibagikan ke tamu?') }}</summary><p>{{ __('Gunakan tautan di bagian Nama Tamu & Bagikan setelah undangan terbit. Anda dapat menyalin tautan umum atau menambahkan nama tamu untuk tautan personal. Pratinjau tersimpan hanya untuk memeriksa hasil dan tidak perlu dikirim ke tamu.') }}</p></details>
                <details><summary>{{ __('Apakah semua bagian harus langsung diisi?') }}</summary><p>{{ __('Mulai dari nama pasangan, tanggal, dan lokasi acara. Foto serta bagian tambahan dapat dilengkapi bertahap sesuai paket. Simpan sebelum meninggalkan editor agar perubahan tidak hilang.') }}</p></details>
            </section>
            <section class="guide-ordering-details" aria-labelledby="guide-ordering-title"><h2 id="guide-ordering-title">{{ __('Rincian pemesanan') }}</h2><ol class="ordering-guide-steps">@foreach($steps as $step)<li>{{ __($step) }}</li>@endforeach</ol></section>
            <p class="ordering-guide-terms">{{ __('Satu akun untuk satu undangan. Paket tidak dapat di-upgrade setelah pemesanan.') }}</p>
            <div class="guide-actions guide-actions-bottom"><a class="button" href="{{ $continueUrl }}">{{ __($continueLabel) }}</a><a class="text-link" href="{{ route('catalog') }}">{{ __('Jelajahi katalog') }}</a></div>
        </div>
    </article>
</x-layout>
