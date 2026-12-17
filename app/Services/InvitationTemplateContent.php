<?php

namespace App\Services;

use App\Models\Theme;

class InvitationTemplateContent
{
    /** @var list<string> */
    public const PHOTO_FIELDS = ['event_photo', 'cover_photo', 'cover_bride_photo', 'cover_groom_photo', 'hero_photo', 'story_photo', 'story_photo_2', 'story_photo_3', 'story_photo_4', 'story_photo_5', 'story_photo_6', 'closing_photo', 'video_photo'];

    public function __construct(private WorkspaceThemeCatalog $catalog) {}

    /** @return array<string, mixed> */
    public function schema(Theme $theme): array
    {
        $sample = $theme->isWorkspace() ? $this->catalog->presentation($theme)['sample'] : [];
        $order = $sample['sections']['order'] ?? [];
        if ($order !== [] && ! in_array('extras', $order, true)) {
            $closing = array_search('closing', $order, true);
            foreach (['rundown', 'turut'] as $id) {
                if (! in_array($id, $order, true)) {
                    array_splice($order, $closing === false ? count($order) : $closing, 0, [$id]);
                    $closing = array_search('closing', $order, true);
                }
            }
            if (! in_array('video', $order, true)) {
                $couple = array_search('couple', $order, true);
                array_splice($order, $couple === false ? count($order) : $couple + 1, 0, ['video']);
            }
        }
        $editorIds = ['lovestory' => 'story', 'akad' => 'event', 'resepsi' => 'event', 'guestinfo' => 'guest-info', 'turut' => 'inviting', 'location' => 'event'];
        $editorOrder = array_values(array_unique(array_map(fn (string $id): string => $editorIds[$id] ?? $id, $order)));

        $key = $theme->template_package['theme_id'] ?? '';

        return ['sample' => $sample, 'order' => $editorOrder, 'profileEmbedded' => $theme->isWorkspace() && in_array('greeting', $order, true) && ! in_array('couple', $order, true), 'extras' => in_array('extras', $order, true), 'storyPhotoLayout' => $key === 'ivory-bloom-scroll' ? 'collage' : (in_array($key, ['olive-vow-scroll', 'sage-amour-scroll', 'lentera-xi-scroll', 'emerald-bloom-scroll'], true) ? 'section' : 'chapter')];
    }

    /** @param array<string, mixed> $details
     * @return array{greeting: array{heading: string, text: string}, closing: array{heading: string, text: string, source: string}}
     */
    public function defaults(Theme $theme, array $details = []): array
    {
        $sample = $this->schema($theme)['sample'];
        $english = ($details['language'] ?? 'id') === 'en';
        $fallback = [
            'greeting' => ['heading' => $english ? 'Welcome' : 'Salam Hangat', 'text' => $english ? 'With joy and gratitude, we invite you to celebrate our wedding with us.' : 'Dengan penuh sukacita, kami mengundang Anda untuk hadir dan turut berbahagia di hari pernikahan kami.'],
            'closing' => ['heading' => $english ? 'Thank You' : 'Terima Kasih', 'text' => $english ? 'Thank you for your presence, love, and blessings on our special day.' : 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir untuk memberikan doa restu.', 'source' => ''],
        ];
        foreach ($fallback as $section => $fields) {
            foreach ($fields as $field => $value) {
                $preset = $sample[$section][$field] ?? null;
                if (is_string($preset) && trim($preset) !== '') {
                    $fallback[$section][$field] = $preset;
                }
            }
        }
        if (str_starts_with($fallback['closing']['source'], '#')) {
            $fallback['closing']['source'] = (string) ($details['hashtag'] ?? '');
        }

        return $fallback;
    }

    /** @param array<string, mixed> $details
     * @return array<string, array<string, string>>
     */
    public function copy(Theme $theme, array $details): array
    {
        $copy = $this->defaults($theme, $details);
        foreach ($copy as $section => $fields) {
            foreach ($fields as $field => $preset) {
                $value = $details[$section.'_'.$field] ?? null;
                $copy[$section][$field] = is_string($value) && trim($value) !== '' ? $value : $preset;
            }
        }

        return $copy;
    }

    /** @param array<string, mixed> $details
     * @return list<array{chapter: string, year: string, description: string, visible: bool}>
     */
    public function storyChapters(Theme $theme, array $details): array
    {
        $sample = $this->schema($theme)['sample'];
        $presets = $sample['loveStory'] ?? [['chapter' => 'Kisah Kami', 'description' => 'Kami bersyukur dapat memulai babak baru ini bersama.']];
        $saved = array_key_exists('story_chapters', $details) ? ($details['story_chapters'] ?? []) : null;
        $legacy = filled($details['story'] ?? null);
        $chapters = [];
        for ($index = 0; $index < min(6, max(count($presets), count($saved ?? []))); $index++) {
            $preset = $presets[$index] ?? ['chapter' => 'Bab cerita', 'description' => 'Kami bersyukur dapat memulai babak baru ini bersama.'];
            $chapter = $saved[$index] ?? ($legacy && $index === 0 ? ['chapter' => $details['story_heading'] ?? '', 'year' => $details['story_year'] ?? '', 'description' => $details['story']] : []);
            $text = $preset['description'] ?? '';
            foreach (['bride', 'groom'] as $person) {
                foreach (['fullName', 'name'] as $field) {
                    $demoName = $sample['couple'][$person][$field] ?? '';
                    if ($demoName !== '') {
                        $text = str_replace($demoName, $details[$person.'_full_name'] ?? $details[$person] ?? '', $text);
                    }
                }
            }
            $chapters[] = [
                'chapter' => filled($chapter['chapter'] ?? null) ? $chapter['chapter'] : ($preset['chapter'] ?? 'Kisah Kami'),
                'year' => $chapter['year'] ?? '',
                'description' => filled($chapter['description'] ?? null) ? $chapter['description'] : $text,
                'visible' => (bool) ($chapter['visible'] ?? (is_array($saved) ? isset($saved[$index]) : ! $legacy || $index === 0)),
            ];
        }

        return $chapters;
    }

    /** @param array<string, mixed> $details
     * @return array{akad: list<array{time: string, title: string}>, resepsi: list<array{time: string, title: string}>}
     */
    public function agenda(Theme $theme, array $details, bool $useMaster = false): array
    {
        if (array_key_exists('rundown_items', $details)) {
            $source = $details['rundown_items'] ?? [];
        } elseif (filled($details['rundown'] ?? null)) {
            $source = ['akad' => array_map(function (string $line): array {
                preg_match('/^\s*(\d{1,2}[:.]\d{2})\s*(?:[-–—|]\s*)?(.*)$/u', $line, $parts);

                return ['time' => isset($parts[1]) ? str_pad(str_replace('.', ':', $parts[1]), 5, '0', STR_PAD_LEFT) : '', 'title' => $parts[2] ?? trim($line)];
            }, preg_split('/\R/u', $details['rundown'], -1, PREG_SPLIT_NO_EMPTY))];
        } else {
            $source = $useMaster ? ($this->schema($theme)['sample']['rundown'] ?? $this->catalog->definition('minimalis-burgundy')['sample']['rundown']) : [];
        }
        $agenda = [];
        foreach (['akad', 'resepsi'] as $group) {
            $agenda[$group] = array_values(array_map(fn (array $row): array => ['time' => str_replace('.', ':', $row['time'] ?? ''), 'title' => $row['title'] ?? ''], array_filter($source[$group] ?? [], fn (array $row): bool => filled($row['title'] ?? null))));
        }

        return $agenda;
    }

    /** @param array<string, mixed> $limits
     * @return array<string, array{section: string, slot: string, label: string, presentation?: string, legacy?: bool}>
     */
    public function photos(Theme $theme, array $limits): array
    {
        $key = $theme->template_package['theme_id'] ?? '';
        $fields = [];
        if (! $theme->isWorkspace()) {
            return $theme->isImported() ? [] : ['cover_photo' => ['section' => 'cover', 'slot' => 'cover', 'label' => 'Foto sampul']];
        }
        if ($limits['story'] ?? false) {
            $fields['story_photo'] = ['section' => 'story', 'slot' => 'lovestory', 'label' => 'Foto cerita cinta'];
            $schema = $this->schema($theme);
            $chapterCount = match ($schema['storyPhotoLayout']) {
                'section' => 1,
                'collage' => 3,
                default => min(6, max(1, count($schema['sample']['loveStory'] ?? []))),
            };
            if ($chapterCount > 1) {
                foreach (range(2, $chapterCount) as $index) {
                    $fields['story_photo_'.$index] = ['section' => 'story', 'slot' => 'lovestory', 'label' => 'Foto cerita cinta '.$index];
                }
            }
        }
        if (in_array($key, ['pinto-seulanga-scroll', 'jardin-reverie-scroll', 'clair-obscur-scroll', 'perle-azure-scroll', 'maison-monochrome-scroll', 'villa-serene-scroll', 'timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll', 'swan-reverie-scroll', 'amour-lace-scroll', 'linen-vow-scroll', 'dayak', 'olive-vow-scroll', 'sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll', 'eternal-harmony', 'emerald-bloom-scroll', 'bleu-vow-scroll', 'serambi-kencana', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'aurea-vow-scroll', 'vellum-vow-scroll', 'forma-vow-scroll', 'cherie-rouge-scroll'], true)) {
            $fields['cover_photo'] = ['section' => 'cover', 'slot' => 'cover', 'label' => 'Foto sampul'];
            $fields['closing_photo'] = ['section' => 'closing', 'slot' => 'closing', 'label' => 'Foto penutup'];
        }
        if (in_array($key, ['pinto-seulanga-scroll', 'jardin-reverie-scroll', 'clair-obscur-scroll'], true)) {
            $fields['event_photo'] = ['section' => 'event', 'slot' => 'event', 'label' => 'Foto lokasi acara'];
        }
        if ($key === 'minimalis-burgundy') {
            $fields['hero_photo'] = ['section' => 'hero', 'slot' => 'hero', 'label' => 'Foto halaman pembuka'];
        }
        if ($key === 'pavilion-romance') {
            $fields['cover_bride_photo'] = ['section' => 'cover', 'slot' => 'cover_bride', 'label' => 'Foto mempelai wanita pada sampul'];
            $fields['cover_groom_photo'] = ['section' => 'cover', 'slot' => 'cover_groom', 'label' => 'Foto mempelai pria pada sampul'];
        }
        if ($key === 'cherie-rouge-scroll') {
            $fields['cover_photo']['legacy'] = true;
            $fields['cover_bride_photo'] = ['section' => 'cover', 'slot' => 'cover_bride', 'label' => 'Foto pengantin wanita tanpa latar', 'presentation' => 'cutout'];
            $fields['cover_groom_photo'] = ['section' => 'cover', 'slot' => 'cover_groom', 'label' => 'Foto pengantin pria tanpa latar', 'presentation' => 'cutout'];
        }
        if (in_array($key, ['bleuet-jardin-scroll', 'melayu'], true)) {
            $fields['closing_photo'] = ['section' => 'closing', 'slot' => 'closing', 'label' => 'Foto penutup'];
        }
        if (($limits['video'] ?? false) && in_array($key, ['bleuet-jardin-scroll', 'pinto-seulanga-scroll', 'jardin-reverie-scroll', 'clair-obscur-scroll', 'perle-azure-scroll', 'maison-monochrome-scroll', 'villa-serene-scroll', 'timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll', 'swan-reverie-scroll', 'amour-lace-scroll', 'linen-vow-scroll', 'dayak', 'melayu', 'ivory-bloom-scroll', 'olive-vow-scroll', 'sage-amour-scroll', 'roseraie-scroll', 'lentera-xi-scroll', 'eternal-harmony', 'emerald-bloom-scroll', 'bleu-vow-scroll', 'serambi-kencana', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'aurea-vow-scroll', 'vellum-vow-scroll', 'forma-vow-scroll', 'cherie-rouge-scroll'], true)) {
            $fields['video_photo'] = ['section' => 'video', 'slot' => 'video', 'label' => 'Foto poster video'];
        }

        return $fields;
    }
}
