<?php

namespace App\Services;

use App\Models\Theme;
use Carbon\Carbon;

class ImportedTemplateRenderer
{
    public function __construct(private TemplatePackage $packages) {}

    /** @param array<string, mixed> $details
     * @return array{cover: string, stylesheet: string}|null
     */
    public function render(Theme $theme, array $details, string $guest): ?array
    {
        if (! $theme->isImported()) {
            return null;
        }
        $path = $this->packages->path($theme, 'cover.html');
        if ($path === null || $this->packages->path($theme, 'style.css') === null) {
            return null;
        }
        $language = $details['language'] ?? 'id';
        $labels = config('rimba.invitation_strings.'.$language);
        $values = [
            'bride' => $details['bride'], 'groom' => $details['groom'], 'title' => $details['title'] ?? 'The Wedding of',
            'guest' => $guest === 'Tamu Undangan' ? $labels['guest'] : $guest, 'open_label' => $labels['open'],
            'date' => filled($details['date'] ?? null) ? Carbon::parse($details['date'])->locale($language)->translatedFormat('d F Y') : $labels['date_tba'],
        ];
        $bindings = [];
        foreach ($values as $key => $value) {
            $bindings['[['.$key.']]'] = e($value);
        }
        foreach ($this->packages->assetUrls($theme) as $key => $url) {
            $escapedUrl = e($url);
            $encodedAssetToken = strtr($key, ['[' => '%5B', ']' => '%5D']);
            $bindings[$key] = $escapedUrl;
            $bindings[' src="'.$encodedAssetToken.'"'] = ' src="'.$escapedUrl.'"';
        }

        return ['cover' => strtr(file_get_contents($path), $bindings), 'stylesheet' => route('templates.asset', [$theme, 'style.css'])];
    }
}
