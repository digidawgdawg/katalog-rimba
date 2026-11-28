<?php

namespace App\Services;

class UploadLimits
{
    public const PHOTO_MAX_KILOBYTES = 20480;

    public function fileMaxBytes(): ?int
    {
        return $this->bytes((string) ini_get('upload_max_filesize'));
    }

    public function postMaxBytes(): ?int
    {
        return $this->bytes((string) ini_get('post_max_size'));
    }

    public function maxFiles(): int
    {
        return max(0, (int) ini_get('max_file_uploads'));
    }

    public function bytes(string $value): ?int
    {
        $value = trim($value);
        $size = (int) $value;
        if ($size <= 0) {
            return null;
        }

        return $size * match (strtolower(substr($value, -1))) {
            'g' => 1073741824,
            'm' => 1048576,
            'k' => 1024,
            default => 1,
        };
    }
}
