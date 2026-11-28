@props(['invitation'])
@php
    $public = $invitation->isPublic();
@endphp
<div class="invitation-share" data-invitation-share>
    <div class="editor-share-notice" data-editor-share-unsaved hidden><p>Simpan perubahan undangan sebelum menambah atau menghapus tamu.</p><button type="submit" class="button button-outline" form="invitation-details-form">Simpan perubahan dahulu</button></div>
    @if($public)
        <label for="invitation-share-url">Tautan undangan</label>
        <div class="invitation-share-link"><input id="invitation-share-url" type="text" readonly value="{{ route('invitations.show', $invitation->slug) }}" data-share-url aria-describedby="invitation-share-help"><button type="button" class="button button-outline" data-copy-invitation>Salin tautan</button></div>
        <p id="invitation-share-help" class="form-help">Salin tautan atau pilih Bagikan untuk membuka pilihan aplikasi di perangkat Anda. Pesan tidak dikirim otomatis.</p>
        <button type="button" class="button" data-native-share data-share-url="{{ route('invitations.show', $invitation->slug) }}" data-share-title="{{ $invitation->details['title'] }}">Bagikan Undangan</button>
    @else
        <p class="editor-share-notice">Undangan belum tersedia untuk tamu. Anda tetap bisa menyiapkan nama tamu di sini, lalu menerbitkan undangan melalui <a class="text-link" href="#publication">Periksa & bagikan</a>.</p>
    @endif
    <div class="editor-guest-heading"><h3>Nama tamu</h3><span>{{ count($invitation->guest_list ?? []) }} / 500 nama</span></div>
    <form method="POST" action="{{ route('invitations.guests.store', $invitation) }}" class="editor-guest-form" data-submit-once data-guest-action>@csrf
        <x-invitation-editor-field name="name" label="Nama tamu atau keluarga" :required="true" :max="100" placeholder="Contoh: Bapak Rudi & Keluarga" />
        <label class="checkbox-label editor-special-guest"><input type="checkbox" name="special" value="1" aria-describedby="editor-special-guest-help" @checked(old('special'))><span>Tamu spesial<small id="editor-special-guest-help">Gunakan sapaan khusus pada pesan undangannya.</small></span></label>
        @error('special')<p class="field-error" role="alert">{{ $message }}</p>@enderror
        <button type="submit" class="button button-outline">Tambahkan tamu</button>
    </form>
    <p class="form-help">Nama akan tampil pada sapaan undangan melalui tautan masing-masing. Penanda spesial untuk pengelompokan dan pesan berbagi, bukan pengaturan hak akses atau kursi tamu.</p>
    <div class="editor-guest-list">
        @forelse($invitation->guest_list ?? [] as $guest)
            @php
                $guestUrl = route('invitations.show', [$invitation->slug, 'to' => $guest['name']]);
                $message = ($guest['special'] ? 'Khusus untuk ' : 'Kepada Yth. ').$guest['name']."\n\n".($invitation->details['share_message'] ?? 'Dengan penuh kebahagiaan, kami mengundang Anda untuk merayakan hari pernikahan kami.')."\n\n".$guestUrl;
            @endphp
            <article class="editor-guest-row"><div><h4>{{ $guest['name'] }}</h4><span>{{ $guest['special'] ? 'Tamu spesial' : 'Tamu undangan' }}</span></div><div class="editor-guest-actions">
                @if($public)<button type="button" data-native-share data-share-url="{{ $guestUrl }}" data-share-text="{{ $message }}" data-share-title="{{ $invitation->details['title'] }}">Bagikan</button><a href="{{ 'https://wa.me/?text='.rawurlencode($message) }}" target="_blank" rel="noopener noreferrer">WhatsApp</a><button type="button" data-copy-text="{{ $guestUrl }}">Salin tautan</button><a href="{{ $guestUrl }}" target="_blank" rel="noopener">Lihat</a>@endif
                <form method="POST" action="{{ route('invitations.guests.destroy', [$invitation, $guest['id']]) }}" data-guest-action>@csrf @method('DELETE')<button type="submit" aria-label="Hapus {{ $guest['name'] }} dari daftar">Hapus</button></form>
            </div></article>
        @empty<p class="form-help">Belum ada nama tamu. Tambahkan nama pertama untuk menyiapkan sapaan personal.</p>@endforelse
    </div>
    <p class="form-help" data-share-feedback role="status" aria-live="polite"></p>
</div>
