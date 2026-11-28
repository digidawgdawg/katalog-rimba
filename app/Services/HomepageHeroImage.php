<?php

namespace App\Services;

use App\Models\SiteSetting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class HomepageHeroImage
{
    public function __construct(private PrivateFilePath $files) {}

    public function currentPath(): ?string
    {
        $path = SiteSetting::getValue('homepage_hero')['path'] ?? null;

        return is_string($path) && $this->isManagedPath($path) ? $path : null;
    }

    public function url(): ?string
    {
        $path = $this->currentPath();

        return $path && $this->files->resolve('homepage/hero', $path) ? route('home.hero-image', basename($path)) : null;
    }

    public function store(UploadedFile $image): string
    {
        $path = $image->store('homepage/hero', 'local');
        if ($path === false) {
            throw new RuntimeException('Gambar pembuka tidak dapat disimpan.');
        }

        return $path;
    }

    public function delete(?string $path): void
    {
        if ($path !== null && $this->isManagedPath($path) && ($resolved = $this->files->resolve('homepage/hero', $path)) !== null && ! File::delete($resolved)) {
            Log::warning('rimba.homepage_hero.cleanup_failed', ['path' => $path]);
        }
    }

    private function isManagedPath(string $path): bool
    {
        return preg_match('~\Ahomepage/hero/[a-zA-Z0-9]{40}\.(?:jpg|jpeg|png|webp)\z~', $path) === 1;
    }
}
