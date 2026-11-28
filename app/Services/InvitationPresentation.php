<?php

namespace App\Services;

use App\Models\Invitation;
use App\Models\MusicTrack;
use App\Rules\TrustedHttpsUrl;
use App\Rules\YouTubeVideoUrl;

class InvitationPresentation
{
    public function __construct(private InvitationAppearance $appearance, private InstagramProfile $instagram) {}

    /** @return array{details: array<string, mixed>, photos: list<string>, sectionPhotos: array<string, list<array{src: string, alt: string}>>, sectionPhotoFields: array<string, string>, portraits: array{bride: ?string, groom: ?string}, appearance: array{palette: array<string, string>|null, fontFamily: ?string, customColors: array<string, string>|null}, audioUrl: ?string, videoUrl: ?string} */
    public function data(Invitation $invitation): array
    {
        $invitation->loadMissing('order', 'theme');
        $details = $invitation->details ?? [];
        $limits = $invitation->order->plan_snapshot['limits'];
        foreach ([
            'video' => ['video_url'],
            'story' => ['story', 'story_heading', 'story_year', 'story_chapters', 'dresscode', 'dresscode_theme', 'dresscode_avoid', 'dresscode_colors', 'loading_text', 'reception_venue', 'reception_time', 'reception_map_url', 'reception_label'],
            'custom_style' => ['accent', 'font_style', 'theme_palette', 'theme_colors_enabled', 'theme_colors', 'animation', 'inviting', 'rundown', 'rundown_items', 'gift_recipient', 'gift_address', 'gift_notes', 'guest_transport', 'guest_accommodation', 'rsvp_deadline', 'guest_notes', 'share_message'],
        ] as $capability => $fields) {
            if (! ($limits[$capability] ?? false)) {
                $details = array_diff_key($details, array_flip($fields));
            }
        }
        foreach (['map_url' => 'maps', 'reception_map_url' => 'maps', 'instagram' => 'instagram'] as $field => $service) {
            if (isset($details[$field]) && ! (new TrustedHttpsUrl(config('rimba.trusted_links.'.$service)))->isAllowed($details[$field])) {
                unset($details[$field]);
            }
        }
        $media = collect($invitation->media ?? [])->filter(fn (array $item): bool => match ($item['kind']) {
            'audio' => (bool) ($limits['custom_music'] ?? false),
            'video' => (bool) ($limits['video'] ?? false),
            default => true,
        });
        $mediaUrl = fn (int $index): string => route('invitations.media', [$invitation->id, $index]);
        $sectionPhotos = [];
        $sectionPhotoFields = [];
        foreach (app(InvitationTemplateContent::class)->photos($invitation->theme, $limits) as $field => $definition) {
            $index = $media->search(fn (array $item): bool => $item['kind'] === $field);
            if ($index !== false) {
                $sectionPhotos[$definition['slot']][] = ['src' => $mediaUrl($index), 'alt' => $definition['label']];
                $sectionPhotoFields[$field] = $mediaUrl($index);
            }
        }
        $sectionPhotoCount = $media->filter(fn (array $item): bool => in_array($item['kind'], InvitationTemplateContent::PHOTO_FIELDS, true))->count();
        $portraits = [];
        foreach (['bride', 'groom'] as $person) {
            $index = $media->search(fn (array $item): bool => $item['kind'] === $person.'_photo');
            $portraits[$person] = $index !== false ? $mediaUrl($index) : null;
            $field = $person.'_instagram';
            if (isset($details[$field])) {
                $details[$field] = $this->instagram->username($details[$field]);
            }
        }
        $track = filled($details['music_track_id'] ?? null) ? MusicTrack::where('is_active', true)->find($details['music_track_id']) : null;

        return [
            'details' => $details,
            'sectionPhotos' => $sectionPhotos,
            'sectionPhotoFields' => $sectionPhotoFields,
            'portraits' => $portraits,
            'appearance' => $this->appearance->forDetails($details),
            'photos' => $media->filter(fn (array $item): bool => $item['kind'] === 'photo')->take(isset($limits['photos']) ? max(0, $limits['photos'] - $sectionPhotoCount) : PHP_INT_MAX)->keys()->map($mediaUrl)->all(),
            'audioUrl' => $media->contains('kind', 'audio') ? $mediaUrl($media->search(fn (array $item): bool => $item['kind'] === 'audio')) : ($track ? route('music.show', $track) : null),
            'videoUrl' => app(InvitationSectionVisibility::class)->isEnabled($details, 'video')
                ? (array_key_exists('video_url', $details)
                    ? app(YouTubeVideoUrl::class)->embedUrl($details['video_url'])
                    : ($media->contains('kind', 'video') ? $mediaUrl($media->search(fn (array $item): bool => $item['kind'] === 'video')) : null))
                : null,
        ];
    }
}
