<?php

namespace App\Services;

use App\Models\Theme;

class CatalogPreviewProfile
{
    public function __construct(private WorkspaceThemeCatalog $catalog) {}

    /** @return array<string, mixed> */
    public function forTheme(Theme $theme): array
    {
        $definition = $this->catalog->presentation($theme);
        $sample = $definition['sample'];
        $reference = $this->catalog->definition('minimalis-burgundy')['sample'];
        $sample['previewPackage'] = 'warisan';
        $sample['entitlements'] = ['photos' => null, 'story' => true, 'video' => true, 'customMusic' => true, 'customStyle' => true, 'shipping' => true];
        $localPhotos = array_values(array_filter($sample['gallery'] ?? [], fn (array $photo): bool => is_string($photo['src'] ?? null)
            && (($theme->template_package['source'] ?? null) === 'master' || (str_starts_with($photo['src'], '/assets/renderers/') && is_file(public_path(ltrim($photo['src'], '/')))))));
        $sample['gallery'] = $localPhotos ?: $reference['gallery'];
        if ($localPhotos === [] && ($theme->template_package['theme_id'] ?? null) === 'twilight-castle') {
            $renderedPhotos = $this->catalog->definition('sage-amour-scroll')['sample']['gallery'];
            foreach ($renderedPhotos as $photo) {
                if (str_starts_with($photo['src'], '/assets/renderers/') && is_file(public_path(ltrim($photo['src'], '/')))
                    && ! in_array($photo['src'], array_column($sample['gallery'], 'src'), true)) {
                    $sample['gallery'][] = $photo;
                }
            }
        }
        if (empty($sample['loveStory'])) {
            $sample['loveStory'] = $reference['loveStory'];
        }
        $sample['rundown'] = ! empty($sample['rundown']['akad']) || ! empty($sample['rundown']['resepsi']) ? $sample['rundown'] : $reference['rundown'];
        $sample['turutMengundang'] = ! empty($sample['turutMengundang']) ? $sample['turutMengundang'] : $reference['turutMengundang'];
        if (empty($sample['dressCode']['description'])) {
            $sample['dressCode'] = $reference['dressCode'];
        }
        $sample['bankAccounts'] = [['bank' => 'BANK DEMO', 'name' => 'DEMO - Jangan melakukan transfer', 'number' => '0000 0000 0000']];
        $sample['giftShipping'] = $reference['giftShipping'];
        $music = $sample['music']['src'] ?? '';
        if (! is_string($music) || (($theme->template_package['source'] ?? null) !== 'master' && (! str_starts_with($music, '/assets/renderers/') || ! is_file(public_path(ltrim($music, '/')))))) {
            $sample['music'] = $reference['music'];
        }
        $sample['demoVideo'] = $sample['demoVideo'] ?? $reference['demoVideo'];
        $sample['shareUrl'] = route('preview', $theme->slug);
        $sample['rsvp'] = null;
        $supported = array_column($definition['manifest']['slides'] ?? $definition['manifest']['sections'] ?? [], 'id');
        if ($supported === []) {
            $supported = ['cover', 'greeting', 'couple', 'lovestory', 'akad', 'resepsi', 'dresscode', 'gallery', 'rsvp', 'gift', 'rundown', 'turut', 'closing'];
        }
        foreach ($supported as $id) {
            if (! in_array($id, $sample['sections']['order'], true)) {
                $sample['sections']['order'][] = $id;
            }
            $sample['sections']['enabled'][$id] = true;
        }
        if (in_array('closing', $sample['sections']['order'], true)) {
            $sample['sections']['order'] = array_merge(array_values(array_filter(
                $sample['sections']['order'], fn (string $id): bool => $id !== 'closing'
            )), ['closing']);
        }

        return $sample;
    }
}
