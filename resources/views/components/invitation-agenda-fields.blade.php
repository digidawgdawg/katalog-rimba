@props(['invitation'])
@php
    $content = app(\App\Services\InvitationTemplateContent::class);
    $agenda = $content->agenda($invitation->theme, $invitation->details, true);
    $events = $content->schema($invitation->theme)['sample']['events'] ?? [];
@endphp
<p class="form-help">Ketik jam secara manual, misalnya 09.00 atau 09:00 (WIB). Jadwal awal adalah contoh dari master: sesuaikan dengan acara Anda. Baris tanpa nama kegiatan tidak ditampilkan. Hapus seluruh baris jika jadwal belum ingin ditampilkan.</p>
@foreach(['akad' => ($invitation->details['ceremony_label'] ?? $events['akad']['title'] ?? 'Akad/Pemberkatan'), 'resepsi' => ($invitation->details['reception_label'] ?? $events['resepsi']['title'] ?? 'Resepsi')] as $group => $label)
    @php
        $rows = old('rundown_items.'.$group, $agenda[$group]) ?? [];
    @endphp
    <fieldset class="editor-agenda" data-agenda-group="{{ $group }}">
        <legend>{{ $label }}</legend>
        <input type="hidden" name="rundown_items[{{ $group }}]" value="">
        <div data-agenda-rows>
            @foreach($rows as $index => $row)
                <div class="editor-agenda-row" data-agenda-row>
                    <x-invitation-editor-field :name="'rundown_items['.$group.']['.$index.'][time]'" label="Waktu" type="time" :value="$row['time'] ?? ''" />
                    <x-invitation-editor-field :name="'rundown_items['.$group.']['.$index.'][title]'" label="Kegiatan" :value="$row['title'] ?? ''" :max="200" />
                    <button type="button" data-agenda-remove aria-label="Hapus kegiatan {{ $loop->iteration }} dari {{ $label }}" hidden>Hapus</button>
                </div>
            @endforeach
        </div>
        <p class="form-help" data-agenda-empty @if(count($rows)) hidden @endif>Belum ada kegiatan. Jadwal bagian ini tidak ditampilkan.</p>
        <template data-agenda-template><div class="editor-agenda-row" data-agenda-row>
            <x-invitation-editor-field :name="'rundown_items['.$group.'][__INDEX__][time]'" label="Waktu" type="time" :use-old="false" />
            <x-invitation-editor-field :name="'rundown_items['.$group.'][__INDEX__][title]'" label="Kegiatan" :max="200" :use-old="false" />
            <button type="button" data-agenda-remove aria-label="Hapus kegiatan dari {{ $label }}">Hapus</button>
        </div></template>
        <button class="text-link editor-agenda-add" type="button" data-agenda-add hidden>Tambah kegiatan</button>
        <span class="form-help" data-agenda-count aria-live="polite"></span>
        @error('rundown_items.'.$group)<p class="field-error" role="alert">{{ $message }}</p>@enderror
    </fieldset>
@endforeach
@error('rundown_items')<p class="field-error" role="alert">{{ $message }}</p>@enderror
