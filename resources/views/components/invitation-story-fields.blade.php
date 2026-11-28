@props(['invitation', 'media', 'photoFields', 'maxSize'])
@php
    $content = app(\App\Services\InvitationTemplateContent::class);
    $chapters = $content->storyChapters($invitation->theme, $invitation->details);
    $photoLayout = $content->schema($invitation->theme)['storyPhotoLayout'];
@endphp
<p id="editor-story-help" class="form-help">Setiap bab mengikuti susunan master. Ubah judul dan ceritanya, lalu isi periode Anda sendiri. Teks kosong memakai contoh bawaan; nonaktifkan bab yang tidak ingin ditampilkan.</p>
@foreach($chapters as $index => $chapter)
    @php
        $photoField = $index === 0 ? 'story_photo' : 'story_photo_'.($index + 1);
        $photoIndex = $media->search(fn ($item) => $item['kind'] === $photoField);
    @endphp
    <details class="editor-chapter" data-story-chapter @if($index === 0 || $errors->has('story_chapters.'.$index.'.*') || $errors->has($photoField)) open @endif>
        <summary>Bab {{ $index + 1 }} <span>{{ $chapter['chapter'] }}</span></summary>
        <div class="editor-chapter-fields">
            <input type="hidden" name="story_chapters[{{ $index }}][visible]" value="0">
            <label class="checkbox-label"><input type="checkbox" name="story_chapters[{{ $index }}][visible]" value="1" aria-describedby="editor-story-help" @checked(old('story_chapters.'.$index.'.visible', $chapter['visible']))> Tampilkan bab ini</label>
            <x-invitation-editor-field :name="'story_chapters['.$index.'][chapter]'" label="Judul bab" :value="$chapter['chapter']" :max="150" />
            <x-invitation-editor-field :name="'story_chapters['.$index.'][year]'" label="Tahun atau periode (opsional)" :value="$chapter['year']" :max="50" placeholder="Contoh: 2024" />
            <x-invitation-editor-field :name="'story_chapters['.$index.'][description]'" label="Cerita bab ini" type="textarea" :value="$chapter['description']" :max="5000" :rows="4" />
            @if($photoLayout === 'chapter' && isset($photoFields[$photoField]))
                <x-invitation-portrait-field :person="$photoField" :field="$photoField" :label="'bab '.($index + 1)" :photo="$photoIndex !== false ? route('invitations.media', [$invitation, $photoIndex]) : null" :remove-form="$photoIndex !== false ? 'remove-media-'.$photoIndex : null" :max-size="$maxSize" input-label="Foto bab ini" help="Foto khusus bab ini; jika kosong, memakai foto galeri sesuai urutan. Ikut kuota foto paket." />
            @endif
        </div>
    </details>
@endforeach
@error('story_chapters')<p class="field-error" role="alert">{{ $message }}</p>@enderror
@if($photoLayout !== 'chapter')
    <h3>{{ $photoLayout === 'collage' ? 'Kolase foto Kisah Kami' : 'Foto bagian Kisah Kami' }}</h3>
    <p class="form-help">{{ $photoLayout === 'collage' ? 'Master ini menampilkan tiga foto bersama di atas seluruh bab cerita.' : 'Master ini menampilkan satu foto bersama untuk seluruh bab cerita.' }}</p>
    <x-invitation-section-photo :invitation="$invitation" :media="$media" :fields="$photoFields" section="story" :max-size="$maxSize" />
@endif
