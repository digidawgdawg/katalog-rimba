@props(['invitation', 'readiness', 'compact' => false])
@php
    $published = $invitation->isPublic();
    $navigation = app(\App\Services\InvitationEditorNavigation::class)->sections($invitation);
    $profile = isset($navigation['couple']) ? 'couple' : 'greeting';
    $destination = fn ($id) => $compact ? route('invitations.edit', $invitation).'#'.$id : '#'.$id;
    $next = $readiness['next'] === 'couple' ? $profile : ($readiness['next'] ?? 'publication');
    $nextLabel = match ($next) {
        'couple', 'greeting' => 'Isi nama pasangan',
        'cover' => 'Isi judul undangan',
        'event' => 'Lengkapi tanggal & lokasi',
        default => 'Periksa & terbitkan',
    };
@endphp
<aside @class(['invitation-getting-started', 'is-compact' => $compact]) data-invitation-guide data-text-morph-ignore aria-label="{{ __('Panduan isi dan bagikan undangan') }}">
    @unless($compact)
        <div class="guidance-next-action">
            <div><h2>{{ __($published ? 'Undangan sudah terbit' : 'Langkah berikutnya') }}</h2><p>{{ __($published ? 'Perubahan isi tampil ke tamu setelah disimpan.' : ($readiness['next'] ? 'Simpan setiap perubahan. Draf belum terlihat oleh tamu.' : 'Simpan perubahan, periksa pratinjau, lalu terbitkan.')) }}</p></div>
            <a class="button button-outline" href="{{ $destination($published ? 'share' : $next) }}">{{ __($published ? 'Siapkan tautan tamu' : $nextLabel) }}</a>
        </div>
    @endunless
    <details class="guidance-disclosure">
        <summary>{{ __('Panduan isi & bagikan') }}<span>{{ __('4 langkah') }}</span></summary>
        <ol class="guidance-task-list">
            <li><h3>{{ __('Lengkapi data utama') }}</h3><p>{{ __('Isi nama pasangan, judul, tanggal, jam, dan lokasi acara. Tanggal serta lokasi diperiksa sebelum undangan diterbitkan.') }}</p><div class="guidance-task-links"><a href="{{ $destination($profile) }}">{{ __('Data pasangan') }}</a><a href="{{ $destination('event') }}">{{ __('Tanggal & lokasi') }}</a></div></li>
            <li><h3>{{ __('Tambahkan foto dan isi lainnya') }}</h3><p>{{ __('Pilih bagian yang ingin diisi sesuai paket Anda. Tidak perlu mengisi semuanya sekaligus; Anda dapat menyimpan dan melanjutkan lagi.') }}</p><div class="guidance-task-links"><a href="{{ $destination('gallery') }}">{{ __('Galeri foto') }}</a><a href="{{ $destination('cover') }}">{{ __('Sampul undangan') }}</a></div></li>
            <li><h3>{{ __('Simpan dan periksa hasilnya') }}</h3><p>{{ __('Tekan Simpan Perubahan, lalu buka pratinjau tersimpan. Pratinjau hanya untuk Anda; itu belum menjadi tautan yang dibagikan ke tamu.') }}</p><div class="guidance-task-links"><a href="{{ route('invitations.preview', $invitation) }}" target="_blank" rel="noopener">{{ __('Pratinjau tersimpan') }}<span class="sr-only">{{ __('Terbuka di tab baru') }}</span></a></div></li>
            <li><h3>{{ __($published ? 'Bagikan kepada tamu' : 'Terbitkan, lalu bagikan') }}</h3><p>{{ __($published ? 'Undangan sudah terbit. Salin tautan umum, atau tambahkan nama tamu untuk membuat tautan personal. Pesan tidak dikirim otomatis.' : 'Buka Periksa & bagikan dan tekan Terbitkan Undangan. Setelah terbit, salin tautan umum atau tambahkan nama tamu untuk tautan personal.') }}</p><div class="guidance-task-links">@unless($published)<a href="{{ $destination('publication') }}">{{ __('Periksa & bagikan') }}</a>@endunless<a href="{{ $destination('share') }}">{{ __('Nama tamu & tautan') }}</a></div></li>
        </ol>
        <a class="guidance-full-link" href="{{ route('ordering-guide', ['tema' => $invitation->theme->slug]) }}" target="_blank" rel="noopener">{{ __('Buka panduan lengkap') }}</a>
    </details>
</aside>
