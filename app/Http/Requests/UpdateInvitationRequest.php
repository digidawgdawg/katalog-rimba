<?php

namespace App\Http\Requests;

use App\Rules\TrustedHttpsUrl;
use App\Rules\YouTubeVideoUrl;
use App\Services\InstagramProfile;
use App\Services\InvitationAppearance;
use App\Services\InvitationSectionVisibility;
use App\Services\InvitationTemplateContent;
use App\Services\InvitationTextOverrides;
use App\Services\UploadLimits;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class UpdateInvitationRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        foreach (['time', 'reception_time'] as $field) {
            if ($this->has($field)) {
                $this->merge([$field => $this->normalizeTime($this->input($field))]);
            }
        }
        $videoUrl = app(YouTubeVideoUrl::class)->watchUrl($this->input('video_url'));
        if ($videoUrl !== null) {
            $this->merge(['video_url' => $videoUrl]);
        }
        $agenda = $this->input('rundown_items');
        if (is_array($agenda)) {
            foreach (['akad', 'resepsi'] as $group) {
                if (is_array($agenda[$group] ?? null)) {
                    $agenda[$group] = array_values($agenda[$group]);
                    foreach ($agenda[$group] as $index => $row) {
                        if (is_array($row) && array_key_exists('time', $row)) {
                            $agenda[$group][$index]['time'] = $this->normalizeTime($row['time']);
                        }
                    }
                }
            }
            $this->merge(['rundown_items' => $agenda]);
        }
        foreach (['bride_instagram', 'groom_instagram'] as $field) {
            $value = $this->input($field);
            if (is_string($value) && ($username = app(InstagramProfile::class)->username($value)) !== null) {
                $this->merge([$field => $username]);
            }
        }
    }

    private function normalizeTime(mixed $value): mixed
    {
        if (is_string($value) && preg_match('/\A([01]?\d|2[0-3])[:.,]([0-5]\d)\z/', trim($value), $parts)) {
            return sprintf('%02d:%s', (int) $parts[1], $parts[2]);
        }

        return $value;
    }

    public function authorize(): bool
    {
        Gate::authorize('update', $this->route('invitation'));

        return true;
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        $messages = ['bride.required' => 'Isi nama panggilan mempelai wanita.', 'groom.required' => 'Isi nama panggilan mempelai pria.', 'title.required' => 'Isi judul undangan.', 'video.prohibited' => 'Masukkan tautan YouTube video prewedding; tidak perlu mengunggah file video.', 'photos.*.max' => 'Ukuran setiap foto galeri maksimal 20 MB.', 'section_visibility.array' => 'Pilihan bagian undangan tidak valid untuk template atau paket Anda.', 'section_visibility.*.boolean' => 'Gunakan pilihan On atau Off.'];
        foreach (['time', 'reception_time', 'rundown_items.*.*.time'] as $field) {
            $messages[$field.'.date_format'] = 'Ketik jam 24 jam yang valid, misalnya 09.00 atau 09:00.';
        }
        foreach (['bride' => 'mempelai wanita', 'groom' => 'mempelai pria'] as $person => $label) {
            $messages[$person.'_instagram.regex'] = 'Isi username Instagram '.$label.', misalnya @nama.pengguna, maksimal 30 karakter.';
            $messages[$person.'_photo.image'] = 'Foto '.$label.' harus berupa gambar JPG, PNG, atau WebP.';
            $messages[$person.'_photo.mimes'] = 'Gunakan JPG, PNG, atau WebP untuk foto '.$label.'.';
            $messages[$person.'_photo.max'] = 'Ukuran foto '.$label.' maksimal 20 MB.';
        }

        foreach (InvitationTemplateContent::PHOTO_FIELDS as $field) {
            $messages[$field.'.max'] = 'Ukuran setiap foto section maksimal 20 MB.';
        }

        return $messages;
    }

    public function rules(): array
    {
        $limits = $this->route('invitation')->order->plan_snapshot['limits'];
        $theme = $this->route('invitation')->theme;
        $textKeys = array_keys(app(InvitationTextOverrides::class)->fields($theme));
        $textScope = $theme->template_package['theme_id'] ?? 'native';

        $rules = [
            'template_text' => [Rule::prohibitedIf(! $theme->isWorkspace()), 'sometimes', 'array:'.$textScope],
            'template_text.'.$textScope => ['sometimes', $textKeys === [] ? 'array' : 'array:'.implode(',', $textKeys), 'max:800'],
            'template_text.'.$textScope.'.*' => ['nullable', 'string', 'max:1500'],
            'section_visibility' => ['sometimes', 'array:'.implode(',', array_keys(app(InvitationSectionVisibility::class)->available($this->route('invitation')->theme, $limits))), 'max:20'],
            'section_visibility.*' => ['required', 'boolean'],
            'bride' => ['required', 'string', 'max:100'],
            'groom' => ['required', 'string', 'max:100'],
            'bride_full_name' => ['nullable', 'string', 'max:150'],
            'groom_full_name' => ['nullable', 'string', 'max:150'],
            'bride_parents' => ['nullable', 'string', 'max:300'],
            'groom_parents' => ['nullable', 'string', 'max:300'],
            'bride_instagram' => ['nullable', 'string', 'regex:/\A[A-Za-z0-9._]{1,30}\z/D'],
            'groom_instagram' => ['nullable', 'string', 'regex:/\A[A-Za-z0-9._]{1,30}\z/D'],
            'bride_photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'extensions:jpg,jpeg,png,webp', 'max:'.UploadLimits::PHOTO_MAX_KILOBYTES, 'dimensions:max_width=6000,max_height=6000'],
            'groom_photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'extensions:jpg,jpeg,png,webp', 'max:'.UploadLimits::PHOTO_MAX_KILOBYTES, 'dimensions:max_width=6000,max_height=6000'],
            'hashtag' => ['nullable', 'string', 'max:100'],
            'couple_quote' => ['nullable', 'string', 'max:1000'],
            'greeting_heading' => ['nullable', 'string', 'max:150'],
            'greeting_text' => ['nullable', 'string', 'max:1500'],
            'closing_heading' => ['nullable', 'string', 'max:150'],
            'closing_text' => ['nullable', 'string', 'max:1500'],
            'closing_source' => ['nullable', 'string', 'max:150'],
            'title' => ['required', 'string', 'max:150'],
            'language' => ['nullable', 'in:id,en'],
            'music_track_id' => ['nullable', 'integer', Rule::exists('music_tracks', 'id')->where('is_active', true)],
            'loading_text' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'string', 'max:100'],
            'animation' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'boolean'],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'time' => ['nullable', 'date_format:H:i'],
            'venue' => ['nullable', 'string', 'max:300'],
            'ceremony_label' => ['nullable', 'string', 'max:100'],
            'map_url' => ['nullable', 'url:https', 'max:1000', new TrustedHttpsUrl(config('rimba.trusted_links.maps'))],
            'instagram' => ['nullable', 'url:https', 'max:500', new TrustedHttpsUrl(config('rimba.trusted_links.instagram'))],
            'story' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'string', 'max:5000'],
            'story_heading' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'string', 'max:150'],
            'story_year' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'string', 'max:50'],
            'story_chapters' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'array', 'list', 'max:6'],
            'story_chapters.*' => ['required', 'array:chapter,year,description,visible'],
            'story_chapters.*.chapter' => ['nullable', 'string', 'max:150'],
            'story_chapters.*.year' => ['nullable', 'string', 'max:50'],
            'story_chapters.*.description' => ['nullable', 'string', 'max:5000'],
            'story_chapters.*.visible' => ['nullable', 'boolean'],
            'dresscode' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'string', 'max:200'],
            'dresscode_theme' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'string', 'max:100'],
            'dresscode_avoid' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'string', 'max:1000'],
            'dresscode_avoid_enabled' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'sometimes', 'boolean'],
            'dresscode_colors' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'array', 'max:6'],
            'dresscode_colors.*' => ['required', 'array:hex,name'],
            'dresscode_colors.*.hex' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'dresscode_colors.*.name' => ['required', 'string', 'max:40'],
            'reception_venue' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'string', 'max:300'],
            'reception_time' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'date_format:H:i'],
            'reception_label' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'string', 'max:100'],
            'reception_map_url' => [Rule::prohibitedIf(! ($limits['story'] ?? false)), 'nullable', 'url:https', 'max:1000', new TrustedHttpsUrl(config('rimba.trusted_links.maps'))],
            'bank_name' => ['nullable', 'string', 'max:100'],
            'bank_number' => ['nullable', 'string', 'max:50'],
            'bank_holder' => ['nullable', 'string', 'max:100'],
            'gift_recipient' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'string', 'max:150'],
            'gift_address' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'string', 'max:1000'],
            'gift_notes' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'string', 'max:300'],
            'guest_transport' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'string', 'max:1000'],
            'guest_accommodation' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'string', 'max:1000'],
            'guest_notes' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'string', 'max:1000'],
            'share_message' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'string', 'max:1000'],
            'rsvp_deadline' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'date_format:Y-m-d', 'before_or_equal:date'],
            'theme_id' => ['sometimes', 'required', 'integer', Rule::exists('themes', 'id')->where('is_active', true)],
            'photos' => ['nullable', 'array', 'max:20'],
            'photos.*' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'extensions:jpg,jpeg,png,webp', 'max:'.UploadLimits::PHOTO_MAX_KILOBYTES, 'dimensions:max_width=6000,max_height=6000'],
            'music' => [Rule::prohibitedIf(! ($limits['custom_music'] ?? false)), 'nullable', 'file', 'mimes:mp3,ogg,m4a', 'extensions:mp3,ogg,m4a', 'max:10240'],
            'video' => ['prohibited'],
            'video_url' => ['bail', Rule::prohibitedIf(! ($limits['video'] ?? false)), 'nullable', 'string', 'max:2048', new YouTubeVideoUrl],
            'accent' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'theme_palette' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', Rule::in(array_keys(config('rimba.invitation_palettes')))],
            'theme_colors_enabled' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'sometimes', 'boolean'],
            'theme_colors' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'array:'.implode(',', InvitationAppearance::COLOR_KEYS)],
            'theme_colors.*' => ['nullable', 'string', 'regex:/\A#[a-f0-9]{6}\z/i'],
            'font_style' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', Rule::in(array_keys(config('rimba.invitation_fonts')))],
            'inviting' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'string', 'max:1500'],
            'rundown' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'string', 'max:3000'],
            'rundown_items' => [Rule::prohibitedIf(! ($limits['custom_style'] ?? false)), 'nullable', 'array:akad,resepsi'],
            'rundown_items.akad' => ['nullable', 'array', 'max:12'],
            'rundown_items.resepsi' => ['nullable', 'array', 'max:12'],
            'rundown_items.*.*' => ['required', 'array:time,title'],
            'rundown_items.*.*.time' => ['nullable', 'date_format:H:i'],
            'rundown_items.*.*.title' => ['nullable', 'string', 'max:200'],
        ];
        $photoFields = app(InvitationTemplateContent::class)->photos($this->route('invitation')->theme, $limits);
        foreach (InvitationTemplateContent::PHOTO_FIELDS as $field) {
            $formats = ($photoFields[$field]['presentation'] ?? null) === 'cutout' ? 'png,webp' : 'jpg,jpeg,png,webp';
            $rules[$field] = [Rule::prohibitedIf(! isset($photoFields[$field])), 'nullable', 'image', 'mimes:'.$formats, 'extensions:'.$formats, 'max:'.UploadLimits::PHOTO_MAX_KILOBYTES, 'dimensions:max_width=6000,max_height=6000'];
        }

        return $rules;
    }
}
