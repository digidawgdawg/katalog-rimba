<?php

namespace App\Services;

use App\Models\Invitation;
use App\Models\MusicTrack;
use App\Rules\TrustedHttpsUrl;
use App\Rules\YouTubeVideoUrl;
use Illuminate\Support\Collection;

class InvitationPresentation
{
    public function __construct(private InvitationAppearance $appearance, private InstagramProfile $instagram, private InvitationSectionVisibility $visibility, private InvitationTemplateContent $content) {}

    /** @return array{details: array<string, mixed>, photos: list<string>, sectionPhotos: array<string, list<array{src: string, alt: string}>>, sectionPhotoFields: array<string, string>, portraits: array{bride: ?string, groom: ?string}, appearance: array{palette: array<string, string>|null, fontFamily: ?string, customColors: array<string, string>|null}, audioUrl: ?string, videoUrl: ?string} */
    public function data(Invitation $invitation, bool $public = false): array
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
        $media = $public ? $this->publicMedia($invitation) : $this->media($invitation);
        $mediaUrl = fn (int $index): string => route('invitations.media', [$invitation->id, $index]);
        $sectionPhotos = [];
        $sectionPhotoFields = [];
        foreach ($this->content->photos($invitation->theme, $limits) as $field => $definition) {
            $index = $media->search(fn (array $item): bool => $item['kind'] === $field);
            if ($index !== false) {
                $sectionPhotos[$definition['slot']][] = ['src' => $mediaUrl($index), 'alt' => $definition['label']];
                $sectionPhotoFields[$field] = $mediaUrl($index);
            }
        }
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
            'photos' => $media->where('kind', 'photo')->take($this->galleryLimit($invitation))->keys()->map($mediaUrl)->all(),
            'audioUrl' => $media->contains('kind', 'audio') ? $mediaUrl($media->search(fn (array $item): bool => $item['kind'] === 'audio')) : ($track ? route('music.show', $track) : null),
            'videoUrl' => $this->visibility->isEnabled($details, 'video')
                ? (array_key_exists('video_url', $details)
                    ? app(YouTubeVideoUrl::class)->embedUrl($details['video_url'])
                    : ($media->contains('kind', 'video') ? $mediaUrl($media->search(fn (array $item): bool => $item['kind'] === 'video')) : null))
                : null,
        ];
    }

    /** @return Collection<int, array{kind: string, path: string}> */
    public function publicMedia(Invitation $invitation): Collection
    {
        $invitation->loadMissing('order', 'theme');
        $details = $invitation->details ?? [];
        $media = $this->media($invitation);
        $gallery = $this->visibility->isEnabled($details, 'gallery')
            ? $media->where('kind', 'photo')->take($this->galleryLimit($invitation)) : collect();
        $fields = $this->content->photos($invitation->theme, $invitation->order->plan_snapshot['limits']);

        return $media->filter(function (array $item, int $index) use ($details, $gallery, $fields): bool {
            $kind = $item['kind'];

            return match ($kind) {
                'photo' => $gallery->has($index),
                'video' => $this->visibility->isEnabled($details, 'video'),
                'audio', 'bride_photo', 'groom_photo' => true,
                default => isset($fields[$kind]) && match ($fields[$kind]['slot']) {
                    'cover_bride', 'cover_groom' => $this->visibility->isEnabled($details, 'cover'),
                    'event' => $this->visibility->isEnabled($details, 'akad') || $this->visibility->isEnabled($details, 'resepsi'),
                    default => $this->visibility->isEnabled($details, $fields[$kind]['slot']),
                },
            };
        });
    }

    /** @return Collection<int, array{kind: string, path: string}> */
    private function media(Invitation $invitation): Collection
    {
        $limits = $invitation->order->plan_snapshot['limits'];

        return collect($invitation->media ?? [])->filter(fn (array $item): bool => match ($item['kind']) {
            'audio' => (bool) ($limits['custom_music'] ?? false),
            'video' => (bool) ($limits['video'] ?? false),
            default => true,
        });
    }

    private function galleryLimit(Invitation $invitation): int
    {
        $limit = $invitation->order->plan_snapshot['limits']['photos'] ?? null;
        $sectionPhotoCount = collect($invitation->media ?? [])->whereIn('kind', InvitationTemplateContent::PHOTO_FIELDS)->count();

        return $limit === null ? PHP_INT_MAX : max(0, $limit - $sectionPhotoCount);
    }
}
