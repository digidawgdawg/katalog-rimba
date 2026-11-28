<?php

namespace App\Services;

use App\Models\SiteSetting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class AuthPageImage
{
    public function __construct(private PrivateFilePath $files, private PhotoMetadata $metadata) {}

    private function directory(string $page): string
    {
        abort_unless(in_array($page, ['login', 'register'], true), 404);

        return 'auth-pages/'.$page;
    }

    public function currentPath(string $page): ?string
    {
        $this->directory($page);
        $path = SiteSetting::getValue('auth_photo_'.$page)['path'] ?? null;

        return is_string($path) && $this->isManagedPath($page, $path) ? $path : null;
    }

    public function url(string $page): string
    {
        $path = $this->currentPath($page);

        return $path && $this->files->resolve($this->directory($page), $path)
            ? route('auth.photo', ['page' => $page, 'filename' => basename($path)])
            : asset('assets/hero-couple.webp');
    }

    public function replace(string $page, UploadedFile $image): void
    {
        $path = $this->directory($page).'/'.Str::random(40).'.'.$image->extension();
        try {
            $bytes = $this->metadata->strip($image->getContent());
            abort_unless(Storage::disk('local')->put($path, $bytes), 503, 'Foto belum berhasil disimpan. Silakan coba kembali.');
            $previous = $this->persist($page, $path);
        } catch (Throwable $exception) {
            $this->deleteFile($page, $path);
            throw $exception;
        }
        $this->deleteFile($page, $previous);
    }

    public function reset(string $page): void
    {
        $this->directory($page);
        $this->deleteFile($page, $this->persist($page, null));
    }

    private function persist(string $page, ?string $path): ?string
    {
        return DB::transaction(function () use ($page, $path): ?string {
            $setting = SiteSetting::firstOrCreate(['key' => 'auth_photo_'.$page], ['value' => []]);
            $setting = SiteSetting::whereKey($setting->id)->lockForUpdate()->firstOrFail();
            $previous = $setting->value['path'] ?? null;
            $setting->update(['value' => $path === null ? [] : ['path' => $path]]);

            return is_string($previous) ? $previous : null;
        });
    }

    private function isManagedPath(string $page, string $path): bool
    {
        return preg_match('~\A'.preg_quote($this->directory($page), '~').'/[a-zA-Z0-9]{40}\.(?:jpg|jpeg|png|webp)\z~', $path) === 1;
    }

    private function deleteFile(string $page, ?string $path): void
    {
        if ($path !== null && $this->isManagedPath($page, $path)
            && ($resolved = $this->files->resolve($this->directory($page), $path)) && ! File::delete($resolved)) {
            Log::warning('rimba.auth_photo.cleanup_failed', ['page' => $page]);
        }
    }
}
