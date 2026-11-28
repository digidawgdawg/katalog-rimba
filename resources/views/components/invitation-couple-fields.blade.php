@props(['invitation', 'media', 'maxSize'])
<div class="editor-couple-profiles">
    @foreach(['bride' => 'Mempelai wanita', 'groom' => 'Mempelai pria'] as $person => $personLabel)
        @php
            $portraitIndex = $media->search(fn ($file) => $file['kind'] === $person.'_photo');
            $storedInstagram = array_key_exists($person.'_instagram', $invitation->details) ? $invitation->details[$person.'_instagram'] : ($invitation->details['instagram'] ?? null);
            $instagramInput = old($person.'_instagram', $storedInstagram);
            $instagramValue = is_string($instagramInput) ? (app(\App\Services\InstagramProfile::class)->username($instagramInput) ?? $instagramInput) : '';
        @endphp
        <fieldset class="editor-person-profile">
            <legend>{{ $personLabel }}</legend>
            <x-invitation-editor-field :name="$person" label="Nama panggilan" :value="$invitation->details[$person] ?? ''" :required="true" :max="100" />
            <x-invitation-editor-field :name="$person.'_full_name'" label="Nama lengkap" :value="$invitation->details[$person.'_full_name'] ?? ''" :max="150" />
            <x-invitation-portrait-field :person="$person" :label="strtolower($personLabel)" :photo="$portraitIndex !== false ? route('invitations.media', [$invitation, $portraitIndex]) : null" :remove-form="$portraitIndex !== false ? 'remove-media-'.$portraitIndex : null" :max-size="$maxSize" />
            <x-invitation-editor-field :name="$person.'_parents'" :label="'Orang tua '.strtolower($personLabel)" type="textarea" :value="$invitation->details[$person.'_parents'] ?? ''" :max="300" :rows="2" :placeholder="$person === 'bride' ? 'Putri dari Bapak ... dan Ibu ...' : 'Putra dari Bapak ... dan Ibu ...'" />
            <x-invitation-editor-field :name="$person.'_instagram'" label="Username Instagram" :value="$instagramValue" :use-old="false" prefix="@" placeholder="username" :max="31" hint="Cukup username. Tamu dapat menekannya untuk membuka profil Instagram." />
        </fieldset>
    @endforeach
</div>
<div class="editor-couple-notes">
    <x-invitation-editor-field name="hashtag" label="Hashtag pernikahan" :value="$invitation->details['hashtag'] ?? ''" :max="100" placeholder="#KisahKita" />
    <x-invitation-editor-field name="couple_quote" label="Kutipan pasangan" type="textarea" :value="$invitation->details['couple_quote'] ?? ''" :max="1000" />
</div>
