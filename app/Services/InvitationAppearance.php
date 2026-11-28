<?php

namespace App\Services;

class InvitationAppearance
{
    public const COLOR_KEYS = ['bg', 'surface', 'text', 'accent', 'floral', 'frame'];

    /** @param array<string, mixed> $details
     * @return array{palette: array<string, string>|null, fontFamily: ?string, customColors: array<string, string>|null}
     */
    public function forDetails(array $details): array
    {
        $paletteKey = is_string($details['theme_palette'] ?? null) ? $details['theme_palette'] : 'original';
        $fontKey = is_string($details['font_style'] ?? null) ? $details['font_style'] : 'classic';
        $palette = config('rimba.invitation_palettes')[$paletteKey]['colors'] ?? null;
        $font = config('rimba.invitation_fonts')[$fontKey]['family'] ?? null;
        $colors = null;
        if (array_key_exists('theme_colors_enabled', $details)) {
            if (! in_array($details['theme_colors_enabled'], [true, 1, '1'], true)) {
                $palette = null;
            } elseif (is_array($details['theme_colors'] ?? null)) {
                $colors = $this->validColors($details['theme_colors']);
                if ($colors !== []) {
                    $palette = array_replace(config('rimba.invitation_palettes.ivory.colors'), is_array($palette) ? $palette : []);
                    foreach (['bg', 'surface', 'text'] as $key) {
                        $palette[$key] = $colors[$key] ?? $palette[$key];
                    }
                    $accent = $colors['accent'] ?? $palette['gold'];
                    $palette = array_replace($palette, [
                        'surface2' => $this->mix($palette['surface'], $accent, 0.12),
                        'textMuted' => $this->mix($palette['text'], $palette['bg'], 0.25),
                        'textDim' => $this->mix($palette['text'], $palette['bg'], 0.3),
                        'gold' => $accent, 'accent' => $accent,
                        'goldLight' => $this->mix($accent, $palette['bg'], 0.2),
                        'goldDim' => $accent, 'goldDeep' => $this->mix($accent, '#000000', 0.15),
                        'border' => $colors['frame'] ?? $this->mix($palette['text'], $palette['bg'], 0.75),
                    ]);
                }
            }
        }

        return ['palette' => is_array($palette) ? $palette : null, 'fontFamily' => is_string($font) ? $font : null, 'customColors' => $colors ?: null];
    }

    /** @param array<string, mixed> $details
     * @param  array<string, string>  $base
     * @return array<string, string>
     */
    public function editableColors(array $details, array $base = []): array
    {
        $paletteKey = is_string($details['theme_palette'] ?? null) ? $details['theme_palette'] : 'original';
        $palette = config('rimba.invitation_palettes')[$paletteKey]['colors'] ?? $base;
        $palette = array_replace(config('rimba.invitation_palettes.ivory.colors'), $palette);
        $accent = $palette['accent'] ?? $palette['gold'];

        return array_replace([
            'bg' => $palette['bg'], 'surface' => $palette['surface'], 'text' => $palette['text'],
            'accent' => $accent, 'floral' => $accent, 'frame' => $palette['gold'] ?? $accent,
        ], $this->validColors(is_array($details['theme_colors'] ?? null) ? $details['theme_colors'] : []));
    }

    /** @param array<string, mixed> $colors
     * @return array<string, string>
     */
    private function validColors(array $colors): array
    {
        return array_filter(array_intersect_key($colors, array_flip(self::COLOR_KEYS)), fn (mixed $value): bool => is_string($value) && preg_match('/\A#[a-f0-9]{6}\z/i', $value) === 1);
    }

    private function mix(string $first, string $second, float $amount): string
    {
        $channels = [];
        foreach ([1, 3, 5] as $offset) {
            $channels[] = (int) round(hexdec(substr($first, $offset, 2)) * (1 - $amount) + hexdec(substr($second, $offset, 2)) * $amount);
        }

        return sprintf('#%02x%02x%02x', ...$channels);
    }
}
