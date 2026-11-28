<?php

namespace App\Services;

use App\Models\Theme;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class ThemeThumbnail
{
    public function __construct(private PrivateFilePath $files, private TemplatePackage $packages) {}

    public function store(Theme $theme, UploadedFile $image): void
    {
        $path = $image->store($this->directory($theme), 'local');
        if ($path === false) {
            throw new RuntimeException('Thumbnail tidak dapat disimpan.');
        }
        try {
            $this->replace($theme, $path, false);
        } catch (Throwable $exception) {
            $this->discard($theme, $path);
            throw $exception;
        }
    }

    public function remove(Theme $theme): void
    {
        $this->replace($theme, null, true);
    }

    public function restore(Theme $theme): void
    {
        $this->replace($theme, null, false);
    }

    public function url(Theme $theme): ?string
    {
        return $this->path($theme) ? route('templates.thumbnail', [$theme, basename($theme->thumbnail_path)]) : null;
    }

    public function path(Theme $theme): ?string
    {
        $path = $theme->thumbnail_path;

        return ! $theme->thumbnail_removed && is_string($path) && $this->isManagedPath($theme, $path)
            ? $this->files->resolve($this->directory($theme), $path) : null;
    }

    public function publishedUrl(Theme $theme): ?string
    {
        if ($theme->usesMasterCatalogPreview()) {
            return null;
        }
        try {
            $source = $this->publicationSource($theme);
            if ($source === null || ! Storage::disk('catalog_thumbnails')->exists($source['name'])) {
                return null;
            }

            return asset('assets/catalog-thumbnails/'.$source['name']);
        } catch (Throwable) {
            return null;
        }
    }

    /** Publish the original bytes once, never resize or recompress the artwork. */
    public function publish(Theme $theme): bool
    {
        $temporary = null;
        $stream = null;
        $disk = null;
        try {
            $disk = Storage::disk('catalog_thumbnails');
            $source = $this->publicationSource($theme);
            if ($source === null) {
                return false;
            }
            $image = @getimagesize($source['path']);
            if (! $image || ! in_array($image[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
                return false;
            }
            $temporary = '.'.$source['name'].'.'.Str::random(12).'.tmp';
            $stream = fopen($source['path'], 'rb');
            if ($stream === false || ! $disk->put($temporary, $stream)) {
                return false;
            }
            $sourceHash = hash_file('sha256', $source['path']);
            if (! hash_equals($sourceHash, hash_file('sha256', $disk->path($temporary)))) {
                return false;
            }

            return DB::transaction(function () use ($theme, $source, $sourceHash, $temporary, $disk): bool {
                $current = Theme::lockForUpdate()->find($theme->id);
                if ($current === null || ($this->publicationSource($current)['name'] ?? null) !== $source['name']) {
                    return false;
                }
                if ($disk->exists($source['name']) && hash_equals($sourceHash, hash_file('sha256', $disk->path($source['name'])))) {
                    $disk->setVisibility($source['name'], 'public');

                    return true;
                }

                return $disk->move($temporary, $source['name']);
            });
        } catch (Throwable $exception) {
            Log::warning('rimba.theme_thumbnail.publication_failed', ['theme_id' => $theme->id, 'exception' => $exception::class]);

            return false;
        } finally {
            if (is_resource($stream)) {
                fclose($stream);
            }
            if ($temporary !== null && $disk !== null) {
                try {
                    $disk->delete($temporary);
                } catch (Throwable $exception) {
                    Log::warning('rimba.theme_thumbnail.publication_cleanup_failed', ['theme_id' => $theme->id, 'exception' => $exception::class]);
                }
            }
        }
    }

    public function clearPublished(Theme $theme, ?string $keep = null): void
    {
        try {
            $disk = Storage::disk('catalog_thumbnails');
            foreach ($disk->files() as $filename) {
                if ($filename !== $keep && preg_match('/\A'.preg_quote((string) $theme->id, '/').'-[a-f0-9]{64}\.(?:jpg|jpeg|png|webp)\z/', $filename)) {
                    $disk->delete($filename);
                }
            }
        } catch (Throwable $exception) {
            Log::warning('rimba.theme_thumbnail.publication_cleanup_failed', ['theme_id' => $theme->id, 'exception' => $exception::class]);
        }
    }

    public function refreshPublished(Theme $theme): bool
    {
        $published = $this->publish($theme);
        try {
            DB::transaction(function () use ($theme): void {
                $current = Theme::lockForUpdate()->find($theme->id);
                $keep = $current === null ? null : ($this->publicationSource($current)['name'] ?? null);
                $this->clearPublished($theme, $keep);
            });
        } catch (Throwable $exception) {
            Log::warning('rimba.theme_thumbnail.publication_cleanup_failed', ['theme_id' => $theme->id, 'exception' => $exception::class]);
        }

        return $published;
    }

    /** @return array{path: string, name: string}|null */
    private function publicationSource(Theme $theme): ?array
    {
        if (! $theme->is_active || $theme->thumbnail_removed || $theme->usesMasterCatalogPreview()) {
            return null;
        }
        if ($theme->thumbnail_path !== null) {
            $identity = $theme->thumbnail_path;
            $path = $this->path($theme);
        } elseif ($theme->isImported() && is_string($theme->template_package['thumbnail'] ?? null)) {
            $identity = $theme->template_package['directory'].'/'.$theme->template_package['thumbnail'];
            $path = $this->packages->path($theme, $theme->template_package['thumbnail']);
        } else {
            return null;
        }
        if ($path === null || ! in_array($extension = strtolower(pathinfo($path, PATHINFO_EXTENSION)), ['jpg', 'jpeg', 'png', 'webp'], true)) {
            return null;
        }
        $version = $identity.'|'.filemtime($path).'|'.filesize($path);

        return ['path' => $path, 'name' => $theme->id.'-'.hash('sha256', $version).'.'.$extension];
    }

    public function discard(Theme $theme, ?string $path): void
    {
        if ($path === null || ! $this->isManagedPath($theme, $path) || Theme::where('thumbnail_path', $path)->exists()) {
            return;
        }
        $resolved = $this->files->resolve($this->directory($theme), $path);
        if ($resolved !== null && ! File::delete($resolved)) {
            Log::warning('rimba.theme_thumbnail.cleanup_failed', ['theme_id' => $theme->id]);
        }
    }

    public function selectSource(Theme $theme, string $source): void
    {
        if (! in_array($source, ['master', 'upload'], true)) {
            throw new \InvalidArgumentException('Sumber thumbnail tidak valid.');
        }
        DB::transaction(function () use ($theme, $source): void {
            $locked = Theme::lockForUpdate()->findOrFail($theme->id);
            $locked->forceFill(['template_package' => array_replace($locked->template_package ?? [], ['catalog_image_source' => $source]), 'thumbnail_removed' => false])->save();
        });
        $this->refreshPublished($theme->fresh());
    }

    private function replace(Theme $theme, ?string $path, bool $removed): void
    {
        $oldPath = DB::transaction(function () use ($theme, $path, $removed): ?string {
            $locked = Theme::lockForUpdate()->findOrFail($theme->id);
            $oldPath = $locked->thumbnail_path;
            if ($locked->isWorkspace() && ! $locked->isImported()) {
                $locked->template_package = array_replace($locked->template_package, ['catalog_image_source' => $path === null && ! $removed ? 'master' : 'upload']);
            }
            $locked->forceFill(['thumbnail_path' => $path, 'thumbnail_removed' => $removed])->save();

            return $oldPath;
        });
        if ($oldPath !== $path) {
            $this->discard($theme, $oldPath);
        }
        $this->refreshPublished($theme->fresh());
    }

    private function directory(Theme $theme): string
    {
        return 'theme-thumbnails/'.$theme->id;
    }

    private function isManagedPath(Theme $theme, string $path): bool
    {
        return preg_match('~\A'.preg_quote($this->directory($theme), '~').'/[a-zA-Z0-9]{40}\.(?:jpg|jpeg|png|webp)\z~', $path) === 1;
    }
}
