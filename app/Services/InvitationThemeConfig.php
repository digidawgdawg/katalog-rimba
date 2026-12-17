<?php

namespace App\Services;

use App\Models\Invitation;
use App\Models\Theme;
use Carbon\Carbon;

class InvitationThemeConfig
{
    public function __construct(private InvitationPresentation $presentation, private InstagramProfile $instagram, private WorkspaceThemeCatalog $catalog) {}

    /** @return array<string, mixed> */
    public function forInvitation(Invitation $invitation): array
    {
        $data = $this->presentation->data($invitation, public: true);

        return $this->fromData($invitation->theme, $data, $invitation);
    }

    /** @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    public function fromData(Theme $theme, array $data, ?Invitation $invitation = null): array
    {
        $details = $data['details'];
        $themeId = $theme->isWorkspace() ? $theme->template_package['theme_id'] : null;
        $copyDefaults = $theme->isWorkspace() ? $this->catalog->presentation($theme)['sample'] : [];
        $copy = app(InvitationTemplateContent::class)->copy($theme, $details);
        $person = fn (string $key): array => [
            'name' => $details[$key], 'fullName' => $details[$key.'_full_name'] ?? $details[$key], 'parents' => $details[$key.'_parents'] ?? '',
            'photo' => $data['portraits'][$key] ?? '',
            'instagram' => $this->instagram->url(array_key_exists($key.'_instagram', $details) ? $details[$key.'_instagram'] : ($details['instagram'] ?? null)) ?? '',
        ];
        $event = function (bool $reception) use ($details, $copyDefaults): array {
            $date = filled($details['date'] ?? null) ? Carbon::parse($details['date'], 'Asia/Jakarta')->locale($details['language'] ?? 'id') : null;
            $time = $details[$reception ? 'reception_time' : 'time'] ?? '09:00';
            $start = $date ? Carbon::parse($details['date'].' '.$time, 'Asia/Jakarta') : null;
            $title = $reception ? 'Resepsi' : 'Akad Nikah';
            $field = $reception ? 'reception_label' : 'ceremony_label';
            $title = filled($details[$field] ?? null) ? $details[$field] : ($copyDefaults['events'][$reception ? 'resepsi' : 'akad']['title'] ?? $title);

            return [
                'title' => $title, 'day' => $date?->translatedFormat('l') ?? '',
                'date' => $date?->translatedFormat('d F Y') ?? 'Tanggal akan diumumkan', 'time' => $time.' WIB',
                'venue' => $details[$reception ? 'reception_venue' : 'venue'] ?? '',
                'address' => '', 'mapsUrl' => $details[$reception ? 'reception_map_url' : 'map_url'] ?? '', 'embedUrl' => '',
                'startISO' => $start?->toIso8601String() ?? '', 'endISO' => $start?->copy()->addHours(2)->toIso8601String() ?? '',
            ];
        };
        $story = filled($details['story'] ?? null) || ! empty($data['sectionPhotos']['lovestory']) ? [['chapter' => filled($details['story_heading'] ?? null) ? $details['story_heading'] : 'Kisah Kami', 'year' => $details['story_year'] ?? '', 'description' => $details['story'] ?? 'Kami bersyukur dapat memulai babak baru ini bersama.', 'image' => $data['sectionPhotos']['lovestory'][0]['src'] ?? $data['photos'][0] ?? '']] : [];
        if (array_key_exists('story_chapters', $details)) {
            $story = [];
            foreach (app(InvitationTemplateContent::class)->storyChapters($theme, $details) as $index => $chapter) {
                if (! $chapter['visible']) {
                    continue;
                }
                $photoField = $index === 0 ? 'story_photo' : 'story_photo_'.($index + 1);
                $story[] = array_diff_key($chapter, ['visible' => true]) + ['image' => $data['sectionPhotoFields'][$photoField] ?? $data['photos'][$index] ?? ''];
            }
        }
        $accounts = filled($details['bank_number'] ?? null) ? [['bank' => $details['bank_name'] ?? '', 'name' => $details['bank_holder'] ?? '', 'number' => $details['bank_number']]] : [];
        $inviting = filled($details['inviting'] ?? null) ? [['name' => $details['inviting'], 'note' => '']] : [];
        $rundown = app(InvitationTemplateContent::class)->agenda($theme, $details);
        $dresscodeColors = is_array($details['dresscode_colors'] ?? null) ? array_values(array_filter($details['dresscode_colors'],
            fn (mixed $color): bool => is_array($color) && is_string($color['hex'] ?? null)
                && preg_match('/^#[0-9a-fA-F]{6}$/D', $color['hex']) === 1 && is_string($color['name'] ?? null)
        )) : [];
        $dresscode = [
            'theme' => $details['dresscode_theme'] ?? '', 'description' => $details['dresscode'] ?? '',
            'colors' => $dresscodeColors,
            'avoid' => ($details['dresscode_avoid_enabled'] ?? true) ? array_values(array_filter(array_map('trim', preg_split('/\R/u', $details['dresscode_avoid'] ?? '')))) : [],
        ];
        if (array_key_exists('dresscode_theme', $details)) {
            foreach (['theme' => 'dresscode_theme', 'description' => 'dresscode'] as $key => $field) {
                if (! filled($details[$field] ?? null)) {
                    $dresscode[$key] = $copyDefaults['dressCode'][$key] ?? '';
                }
            }
        }
        $enabled = [
            'cover' => true, 'greeting' => true, 'couple' => true, 'lovestory' => count($story) > 0,
            'akad' => true, 'resepsi' => filled($details['reception_venue'] ?? null),
            'dresscode' => filled($dresscode['theme']) || filled($dresscode['description']) || $dresscodeColors !== [], 'gallery' => count($data['photos']) > 0,
            'rsvp' => true, 'gift' => count($accounts) > 0, 'rundown' => $rundown['akad'] !== [] || $rundown['resepsi'] !== [],
            'turut' => count($inviting) > 0, 'closing' => true,
        ];
        if ($themeId === 'cherie-rouge-scroll') {
            $enabled['dresscode'] = $enabled['dresscode'] || ($dresscode['avoid'] ?? []) !== [];
        }
        $metadata = ['textOverrides' => app(InvitationTextOverrides::class)->replacements($theme, $details)];
        if (($theme->template_package['source'] ?? null) === 'master') {
            $metadata['theme'] = $this->catalog->presentation($theme)['theme'];
        }
        if (in_array($themeId, ['elan-noir', 'jardin-soleil', 'fleur-de-givre', 'violette-lettre', 'celeste-amour', 'sienna-tapestry', 'bleuet-jardin-scroll', 'pinto-seulanga-scroll', 'jardin-reverie-scroll', 'clair-obscur-scroll', 'perle-azure-scroll', 'maison-monochrome-scroll', 'villa-serene-scroll', 'timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll', 'swan-reverie-scroll', 'amour-lace-scroll', 'linen-letter', 'linen-vow-scroll', 'dayak', 'modern-editorial-slideshow', 'minimalis-burgundy', 'ivory-bloom-scroll', 'olive-vow-scroll', 'sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll', 'eternal-harmony', 'emerald-bloom-scroll', 'bleu-vow-scroll', 'serambi-kencana', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'aurea-vow-scroll', 'vellum-vow-scroll', 'forma-vow-scroll', 'cherie-rouge-scroll'], true)) {
            $metadata += ['schemaVersion' => 1, 'templateVersion' => '1.0.0', 'locale' => $details['language'] ?? 'id'];
            $enabled['gallery'] = true;
            $enabled['wishes'] = true;
            $enabled['extras'] = $enabled['rundown'] || $enabled['turut'];
            unset($enabled['rundown'], $enabled['turut']);
            $order = ['cover', 'greeting', 'couple', 'akad', 'lovestory', 'resepsi', 'dresscode', 'gallery', 'rsvp', 'wishes', 'gift', 'extras', 'closing'];
        }
        if (in_array($themeId, ['elan-noir', 'jardin-soleil', 'fleur-de-givre', 'violette-lettre', 'celeste-amour', 'sienna-tapestry', 'bleuet-jardin-scroll', 'pinto-seulanga-scroll', 'jardin-reverie-scroll', 'clair-obscur-scroll', 'perle-azure-scroll', 'maison-monochrome-scroll', 'villa-serene-scroll', 'timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll', 'swan-reverie-scroll', 'amour-lace-scroll', 'linen-letter', 'linen-vow-scroll', 'dayak', 'minimalis-burgundy', 'ivory-bloom-scroll', 'olive-vow-scroll', 'sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll', 'eternal-harmony', 'emerald-bloom-scroll', 'bleu-vow-scroll', 'serambi-kencana', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'aurea-vow-scroll', 'vellum-vow-scroll', 'forma-vow-scroll', 'cherie-rouge-scroll'], true)) {
            $subject = $invitation ?? $data['invitation'] ?? null;
            $limits = $subject?->order?->plan_snapshot['limits'] ?? [];
            $metadata += [
                'timeZone' => 'Asia/Jakarta',
                'shareUrl' => $subject?->isPublic() ? route('invitations.show', $subject->slug) : '',
                'entitlements' => [
                    'photos' => isset($limits['photos']) ? (int) $limits['photos'] : null, 'story' => (bool) ($limits['story'] ?? false),
                    'video' => (bool) ($limits['video'] ?? false), 'customMusic' => (bool) ($limits['custom_music'] ?? false),
                    'customStyle' => (bool) ($limits['custom_style'] ?? false), 'shipping' => (bool) ($limits['custom_style'] ?? false),
                ],
                'giftShipping' => filled($details['gift_address'] ?? null) ? [
                    'recipient' => $details['gift_recipient'] ?? '', 'address' => $details['gift_address'], 'notes' => $details['gift_notes'] ?? '',
                ] : null,
            ];
            $enabled['hero'] = true;
            $enabled['dresscode'] = $enabled['dresscode'] || $dresscodeColors !== [];
            $enabled['countdown'] = true;
            $enabled['video'] = (bool) ($limits['video'] ?? false) && filled($data['videoUrl'] ?? null);
            $enabled['gift'] = $enabled['gift'] || $metadata['giftShipping'] !== null;
            unset($enabled['wishes']);
            $order = ['cover', 'hero', 'greeting', 'couple', 'countdown', 'akad', 'resepsi', 'gallery', 'lovestory', 'dresscode', 'gift', 'rsvp', 'video', 'extras', 'closing'];
        }
        if (in_array($themeId, ['ivory-bloom-scroll', 'olive-vow-scroll', 'sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll', 'eternal-harmony', 'emerald-bloom-scroll', 'bleu-vow-scroll', 'serambi-kencana', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'aurea-vow-scroll', 'vellum-vow-scroll', 'forma-vow-scroll', 'cherie-rouge-scroll'], true)) {
            unset($enabled['hero'], $enabled['couple'], $enabled['countdown']);
            $enabled['location'] = filled($details['venue'] ?? null) || filled($details['map_url'] ?? null);
            $order = ['cover', 'greeting', 'akad', 'resepsi', 'extras', 'location', 'lovestory', 'gallery', 'dresscode', 'gift', 'video', 'rsvp', 'closing'];
        }

        if (in_array($themeId, ['olive-vow-scroll', 'sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll', 'eternal-harmony', 'emerald-bloom-scroll', 'bleu-vow-scroll', 'serambi-kencana', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'aurea-vow-scroll', 'vellum-vow-scroll', 'forma-vow-scroll', 'cherie-rouge-scroll'], true)) {
            $metadata['guestInfo'] = [
                'transport' => $details['guest_transport'] ?? '',
                'accommodation' => $details['guest_accommodation'] ?? '',
            ];
            $metadata['rsvpDeadline'] = $details['rsvp_deadline'] ?? '';
            $enabled['guestinfo'] = filled($details['guest_transport'] ?? null) || filled($details['guest_accommodation'] ?? null) || filled($details['hashtag'] ?? null);
            $order = ['cover', 'greeting', 'akad', 'resepsi', 'extras', 'dresscode', 'gift', 'location', 'lovestory', 'gallery', 'video', 'rsvp', 'guestinfo', 'closing'];
        }

        if (in_array($themeId, ['sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll', 'eternal-harmony', 'emerald-bloom-scroll', 'bleu-vow-scroll', 'serambi-kencana', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'aurea-vow-scroll', 'vellum-vow-scroll', 'forma-vow-scroll', 'cherie-rouge-scroll'], true)) {
            $metadata['guestInfo']['note'] = $details['guest_notes'] ?? '';
            $enabled['guestinfo'] = $enabled['guestinfo'] || filled($details['guest_notes'] ?? null);
            unset($enabled['location']);
            $order = ['cover', 'greeting', 'akad', 'resepsi', 'extras', 'lovestory', 'gallery', 'dresscode', 'gift', 'video', 'rsvp', 'guestinfo', 'closing'];
        }

        if (in_array($themeId, ['lentera-xi-scroll', 'eternal-harmony', 'emerald-bloom-scroll', 'bleu-vow-scroll', 'serambi-kencana', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'aurea-vow-scroll', 'vellum-vow-scroll', 'forma-vow-scroll', 'cherie-rouge-scroll', 'roseraie-scroll'], true)) {
            $metadata['shareMessage'] = $details['share_message'] ?? '';
            $order = $copyDefaults['sections']['order'];
        }

        if (in_array($themeId, ['emerald-bloom-scroll', 'bleu-vow-scroll', 'serambi-kencana', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'aurea-vow-scroll', 'vellum-vow-scroll', 'forma-vow-scroll', 'cherie-rouge-scroll'], true)) {
            $enabled['couple'] = true;
        }

        if ($themeId === 'melayu') {
            $subject = $invitation ?? $data['invitation'] ?? null;
            $limits = $subject?->order?->plan_snapshot['limits'] ?? [];
            $metadata += [
                'schemaVersion' => 1, 'templateVersion' => '1.0.0', 'locale' => $details['language'] ?? 'id',
                'timeZone' => 'Asia/Jakarta',
                'shareUrl' => $subject?->isPublic() ? route('invitations.show', $subject->slug) : '',
                'entitlements' => [
                    'photos' => isset($limits['photos']) ? (int) $limits['photos'] : null, 'story' => (bool) ($limits['story'] ?? false),
                    'video' => (bool) ($limits['video'] ?? false), 'customMusic' => (bool) ($limits['custom_music'] ?? false),
                    'customStyle' => (bool) ($limits['custom_style'] ?? false), 'shipping' => (bool) ($limits['custom_style'] ?? false),
                ],
                'giftShipping' => filled($details['gift_address'] ?? null) ? [
                    'recipient' => $details['gift_recipient'] ?? '', 'address' => $details['gift_address'], 'notes' => $details['gift_notes'] ?? '',
                ] : null,
            ];
            $enabled['video'] = $metadata['entitlements']['video'] && filled($data['videoUrl'] ?? null);
            $enabled['gift'] = $enabled['gift'] || $metadata['giftShipping'] !== null;
            $order = $copyDefaults['sections']['order'];
        }

        if (in_array($themeId, ['elan-noir', 'jardin-soleil', 'fleur-de-givre', 'violette-lettre', 'celeste-amour', 'sienna-tapestry', 'linen-letter'], true)) {
            unset($enabled['hero'], $enabled['countdown']);
            $enabled['location'] = filled($details['venue'] ?? null) || filled($details['map_url'] ?? null);
            $order = $copyDefaults['sections']['order'];
            $metadata['shareMessage'] = $details['share_message'] ?? '';
        }

        if (in_array($themeId, ['elan-noir', 'jardin-soleil', 'fleur-de-givre', 'violette-lettre', 'celeste-amour', 'sienna-tapestry'], true)) {
            $metadata['guestInfo'] = ['transport' => $details['guest_transport'] ?? '', 'accommodation' => $details['guest_accommodation'] ?? '', 'note' => $details['guest_notes'] ?? ''];
            $metadata['rsvpDeadline'] = $details['rsvp_deadline'] ?? '';
            $enabled['guestinfo'] = collect($metadata['guestInfo'])->contains(fn ($text) => filled($text));
        }

        if ($themeId === 'insang-kencana') {
            $subject = $invitation ?? $data['invitation'] ?? null;
            $metadata['entitlements'] = [
                'customStyle' => (bool) ($subject?->order?->plan_snapshot['limits']['custom_style'] ?? false),
            ];
        }

        if (in_array($themeId, ['bleuet-jardin-scroll', 'pinto-seulanga-scroll', 'jardin-reverie-scroll', 'clair-obscur-scroll', 'perle-azure-scroll', 'maison-monochrome-scroll', 'villa-serene-scroll', 'timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll', 'swan-reverie-scroll', 'amour-lace-scroll', 'linen-vow-scroll', 'dayak'], true)) {
            unset($enabled['hero'], $enabled['countdown'], $enabled['extras']);
            $enabled['rundown'] = $rundown['akad'] !== [] || $rundown['resepsi'] !== [];
            $enabled['turut'] = $inviting !== [];
            $order = $copyDefaults['sections']['order'];
        }

        if (in_array($themeId, ['bleuet-jardin-scroll', 'pinto-seulanga-scroll', 'jardin-reverie-scroll', 'clair-obscur-scroll', 'perle-azure-scroll', 'maison-monochrome-scroll', 'villa-serene-scroll', 'timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll', 'swan-reverie-scroll', 'amour-lace-scroll', 'linen-vow-scroll'], true)) {
            $metadata['shareMessage'] = $details['share_message'] ?? '';
        }

        if (in_array($themeId, ['bleuet-jardin-scroll', 'pinto-seulanga-scroll', 'jardin-reverie-scroll', 'clair-obscur-scroll', 'perle-azure-scroll', 'maison-monochrome-scroll', 'villa-serene-scroll', 'timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll', 'swan-reverie-scroll', 'amour-lace-scroll'], true)) {
            $metadata['rsvpDeadline'] = $metadata['entitlements']['customStyle'] ? ($details['rsvp_deadline'] ?? '') : '';
        }

        if (in_array($themeId, ['bleuet-jardin-scroll', 'pinto-seulanga-scroll', 'jardin-reverie-scroll', 'clair-obscur-scroll', 'perle-azure-scroll', 'maison-monochrome-scroll'], true)) {
            $guestDetailsAllowed = $metadata['entitlements']['customStyle'] ?? false;
            $metadata['guestInfo'] = [
                'transport' => $guestDetailsAllowed ? ($details['guest_transport'] ?? '') : '',
                'accommodation' => $guestDetailsAllowed ? ($details['guest_accommodation'] ?? '') : '',
                'note' => $guestDetailsAllowed ? ($details['guest_notes'] ?? '') : '',
            ];
        }

        $subject = $invitation ?? $data['invitation'] ?? null;
        $limits = $subject?->order?->plan_snapshot['limits'] ?? [];
        $metadata['entitlements'] ??= [
            'photos' => isset($limits['photos']) ? (int) $limits['photos'] : null,
            'story' => (bool) ($limits['story'] ?? false),
            'video' => (bool) ($limits['video'] ?? false),
            'customMusic' => (bool) ($limits['custom_music'] ?? false),
            'customStyle' => (bool) ($limits['custom_style'] ?? false),
            'shipping' => (bool) ($limits['custom_style'] ?? false),
        ];

        $visibility = app(InvitationSectionVisibility::class)->apply($enabled, $details);
        if ($invitation !== null && ! ($visibility['gift'] ?? false)) {
            $accounts = [];
            if (array_key_exists('giftShipping', $metadata)) {
                $metadata['giftShipping'] = null;
            }
        }
        if ($invitation?->rsvpIsClosed()) {
            $visibility['rsvp'] = false;
        }

        return [
            'templateId' => $themeId,
            'coverTitle' => $details['title'] ?? 'Undangan Pernikahan',
            'greeting' => $copy['greeting'],
            'closing' => $copy['closing'],
            'sectionPhotos' => $data['sectionPhotos'] ?? [],
            'storyPhotosAssigned' => array_key_exists('story_chapters', $details),
            'couple' => ['bride' => $person('bride'), 'groom' => $person('groom'), 'hashtag' => $details['hashtag'] ?? '', 'quote' => $details['couple_quote'] ?? ''],
            'events' => ['akad' => $event(false), 'resepsi' => $event(true)],
            'weddingDate' => filled($details['date'] ?? null) ? Carbon::parse($details['date'].' '.($details['time'] ?? '09:00'), 'Asia/Jakarta')->toIso8601String() : '',
            'gallery' => array_map(fn (string $src): array => ['src' => $src, 'alt' => 'Foto kenangan'], $data['photos']),
            'music' => ['src' => $data['audioUrl'] ?? '', 'file' => '', 'cover' => $data['photos'][0] ?? '', 'coverArt' => $data['photos'][0] ?? '', 'title' => '', 'artist' => ''],
            'bankAccounts' => $accounts, 'loveStory' => $story, 'rundown' => $rundown, 'turutMengundang' => $inviting,
            'dressCode' => $dresscode,
            'sections' => ['order' => $order ?? array_keys($enabled), 'enabled' => $visibility],
            'rsvp' => $invitation ? ['slug' => $invitation->slug, 'closed' => $invitation->rsvpIsClosed()] : null,
        ] + $metadata;
    }
}
