<?php

namespace App\Services;

class BundledInvitationRenderer
{
    private const DEMOS = ['soft-bloom', 'pavilion-romance'];

    public function __construct(private WorkspaceThemeCatalog $catalog) {}

    public function assetPath(string $key, string $filename, bool $source = false): ?string
    {
        if (! $this->catalog->contains($key) || ($source && ! in_array($key, self::DEMOS, true))
            || str_contains($filename, '..') || str_contains($filename, '\\')
            || (! in_array($filename, ['renderer.js', 'renderer.css'], true)
                && ! preg_match('~\A(?:images|audio|video|fonts)/[a-zA-Z0-9_./-]+\.(?:jpg|jpeg|png|webp|svg|wav|mp3|webm|mp4|woff2?|ttf|otf)\z~i', $filename))) {
            return null;
        }
        $locations = [[public_path('assets/renderers/'.$key.($source ? '/source' : '')), $filename]];
        if (str_starts_with($filename, 'fonts/')) {
            $locations[] = [public_path('assets/fonts'), substr($filename, 6)];
        }
        foreach ($locations as [$directory, $relative]) {
            $root = realpath($directory);
            $path = $root ? realpath($root.'/'.$relative) : false;
            if ($path && is_file($path) && str_starts_with($path, $root.DIRECTORY_SEPARATOR)) {
                return $path;
            }
        }

        return null;
    }

    public function version(string $key, bool $source = false): string
    {
        $paths = [];
        foreach (['renderer.js', 'renderer.css'] as $filename) {
            $path = $this->assetPath($key, $filename, $source);
            abort_unless($path, 503, 'Renderer master belum lengkap.');
            $paths[] = $path;
        }

        return app(InvitationAssetVersion::class)->files($paths);
    }

    public function available(string $key): bool
    {
        if (! $this->catalog->contains($key) || ! config('rimba.bundled_renderers', true)
            || ($key === 'noir-vow' && ! config('rimba.bundled_noir_vow', true))) {
            return false;
        }
        foreach (['renderer.json', 'renderer.js', 'renderer.css'] as $file) {
            if (! is_file(public_path('assets/renderers/'.$key.'/'.$file))) {
                return false;
            }
        }

        $metadata = $this->metadata($key);

        return ($metadata['templateId'] ?? null) === $key && ($metadata['kind'] ?? 'integrated') === 'integrated';
    }

    public function demoAvailable(string $key): bool
    {
        if (! in_array($key, self::DEMOS, true)) {
            return false;
        }
        foreach (['renderer.json', 'renderer.js', 'renderer.css'] as $file) {
            if (! is_file(public_path('assets/renderers/'.$key.'/source/'.$file))) {
                return false;
            }
        }
        $metadata = $this->metadata($key, true);

        return ($metadata['templateId'] ?? null) === $key && ($metadata['kind'] ?? null) === 'source-demo';
    }

    /** @return array<string, mixed> */
    public function metadata(string $key, bool $source = false): array
    {
        if (! $this->catalog->contains($key)) {
            return [];
        }

        $path = public_path('assets/renderers/'.$key.($source ? '/source' : '').'/renderer.json');
        $metadata = is_file($path) ? json_decode(file_get_contents($path), true) : null;

        return is_array($metadata) ? $metadata : [];
    }
}
