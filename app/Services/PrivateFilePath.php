<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class PrivateFilePath
{
    public function resolve(string $directory, string $path): ?string
    {
        $disk = Storage::disk('local');
        $root = realpath($disk->path(''));
        if ($root === false || ! str_starts_with($path, $directory.'/') || str_contains($path, '..') || str_contains($path, '\\') || preg_match('/[\x00-\x1F\x7F]/', $path)) {
            Log::warning('rimba.media.path_rejected', ['directory' => $directory, 'path' => substr($path, 0, 200)]);

            return null;
        }
        $resolved = realpath($disk->path($path));
        if ($resolved === false || ! is_file($resolved)) {
            return null;
        }
        $allowed = rtrim(str_replace('\\', '/', $root), '/').'/'.$directory.'/';
        if (! str_starts_with(str_replace('\\', '/', $resolved), $allowed)) {
            Log::warning('rimba.media.path_rejected', ['directory' => $directory, 'path' => substr($path, 0, 200)]);

            return null;
        }

        return $resolved;
    }
}
