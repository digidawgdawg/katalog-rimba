<?php

namespace App\Services;

use Closure;
use RuntimeException;
use UnexpectedValueException;

class PhotoMetadata
{
    /**
     * The caller must authorize and resolve the original with PrivateFilePath first.
     * Cache a lossless display copy; never fall back to sending the private original.
     */
    public function publicPath(string $source): string
    {
        return $this->withSourceLock($source, function ($handle) use ($source): string {
            $copy = $this->copyPath($source);
            if (is_link($copy)) {
                throw new RuntimeException('Lokasi salinan foto tidak valid.');
            }
            clearstatcache(true, $copy);
            if (is_file($copy) && filemtime($copy) >= filemtime($source)) {
                return $copy;
            }
            $temporary = tempnam(dirname($source), '.photo-');
            if ($temporary === false) {
                throw new RuntimeException('Salinan foto tidak dapat dibuat.');
            }
            try {
                $bytes = stream_get_contents($handle);
                if ($bytes === false || dirname($temporary) !== dirname($source)
                    || file_put_contents($temporary, $this->strip($bytes), LOCK_EX) === false
                    || ! rename($temporary, $copy)) {
                    throw new RuntimeException('Salinan foto tidak dapat disimpan.');
                }
            } finally {
                if (is_file($temporary)) {
                    unlink($temporary);
                }
            }

            return $copy;
        });
    }

    /** Delete the pair under the same lock so a waiting reader cannot recreate it. */
    public function delete(string $source): void
    {
        try {
            $this->withSourceLock($source, function () use ($source): void {
                $copy = $this->copyPath($source);
                $resolved = realpath($copy);
                if ($resolved !== false && ! is_link($copy) && dirname($resolved) === dirname($source) && is_file($resolved)) {
                    unlink($resolved);
                }
                unlink($source);
            });
        } catch (UnexpectedValueException) {
            // Another request already removed the original while this request waited.
        }
    }

    /** @param Closure(resource): mixed $callback */
    private function withSourceLock(string $source, Closure $callback): mixed
    {
        $handle = @fopen($source, 'rb');
        if ($handle === false) {
            throw new UnexpectedValueException('Foto tidak lagi tersedia.');
        }
        try {
            if (! flock($handle, LOCK_EX)) {
                throw new RuntimeException('Foto sedang tidak dapat diproses.');
            }
            clearstatcache(true, $source);
            $current = @stat($source);
            $opened = fstat($handle);
            if ($current === false || $opened === false || $current['dev'] !== $opened['dev'] || $current['ino'] !== $opened['ino']) {
                throw new UnexpectedValueException('Foto tidak lagi tersedia.');
            }

            return $callback($handle);
        } finally {
            flock($handle, LOCK_UN);
            fclose($handle);
        }
    }

    private function copyPath(string $source): string
    {
        return dirname($source).DIRECTORY_SEPARATOR.'.public-photo-v1-'.basename($source);
    }

    /** Preserve compressed pixels, color profiles and only the EXIF orientation tag. */
    public function strip(string $bytes): string
    {
        return match (true) {
            str_starts_with($bytes, "\xff\xd8") => $this->jpeg($bytes),
            str_starts_with($bytes, "\x89PNG\r\n\x1a\n") => $this->png($bytes),
            str_starts_with($bytes, 'RIFF') && substr($bytes, 8, 4) === 'WEBP' => $this->webp($bytes),
            default => throw new UnexpectedValueException('Format foto tidak didukung.'),
        };
    }

    private function jpeg(string $bytes): string
    {
        $output = "\xff\xd8";
        $size = strlen($bytes);
        $offset = 2;
        $hasScan = false;
        while ($offset < $size) {
            $start = $offset;
            if ($bytes[$offset] !== "\xff") {
                throw new UnexpectedValueException('Struktur JPEG tidak valid.');
            }
            while ($offset < $size && $bytes[$offset] === "\xff") {
                $offset++;
            }
            if ($offset >= $size) {
                break;
            }
            $marker = ord($bytes[$offset++]);
            if ($marker === 0xD9 && $hasScan) {
                return $output."\xff\xd9";
            }
            if ($marker === 1 || ($marker >= 0xD0 && $marker <= 0xD7)) {
                $output .= substr($bytes, $start, $offset - $start);

                continue;
            }
            if ($offset + 2 > $size) {
                break;
            }
            $length = unpack('n', substr($bytes, $offset, 2))[1];
            if ($length < 2 || $offset + $length > $size) {
                break;
            }
            $payload = substr($bytes, $offset + 2, $length - 2);
            $segment = substr($bytes, $start, $offset + $length - $start);
            if ($marker === 0xE1) {
                $orientation = str_starts_with($payload, "Exif\0\0") ? $this->orientation(substr($payload, 6)) : '';
                $segment = $orientation === '' ? '' : "\xff\xe1".pack('n', strlen($orientation) + 8)."Exif\0\0".$orientation;
            } elseif ($marker === 0xE0) {
                $segment = str_starts_with($payload, "JFIF\0") && strlen($payload) >= 14
                    ? "\xff\xe0".pack('n', 16).substr($payload, 0, 12)."\0\0" : '';
            } elseif (($marker >= 0xE2 && $marker <= 0xEF) || $marker === 0xFE) {
                $segment = match (true) {
                    $marker === 0xE2 && str_starts_with($payload, "ICC_PROFILE\0") => $segment,
                    $marker === 0xEE && str_starts_with($payload, 'Adobe') && strlen($payload) >= 12 => "\xff\xee".pack('n', 14).substr($payload, 0, 12),
                    default => '',
                };
            }
            $output .= $segment;
            $offset += $length;
            if ($marker === 0xDA) {
                $hasScan = true;
                $scanStart = $offset;
                while (($next = strpos($bytes, "\xff", $offset)) !== false && $next + 1 < $size) {
                    $code = ord($bytes[$next + 1]);
                    if ($code === 0 || $code === 0xFF || ($code >= 0xD0 && $code <= 0xD7)) {
                        $offset = $next + ($code === 0xFF ? 1 : 2);

                        continue;
                    }
                    $output .= substr($bytes, $scanStart, $next - $scanStart);
                    $offset = $next;

                    continue 2;
                }
                break;
            }
        }
        throw new UnexpectedValueException('Struktur JPEG tidak lengkap.');
    }

    private function png(string $bytes): string
    {
        $output = substr($bytes, 0, 8);
        $size = strlen($bytes);
        $allowed = ['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'cHRM', 'gAMA', 'iCCP', 'sRGB', 'sBIT', 'bKGD', 'pHYs', 'cICP', 'mDCV', 'cLLI', 'acTL', 'fcTL', 'fdAT'];
        for ($offset = 8; $offset + 12 <= $size; $offset += $length + 12) {
            $length = unpack('N', substr($bytes, $offset, 4))[1];
            if ($length > $size - $offset - 12) {
                break;
            }
            $type = substr($bytes, $offset + 4, 4);
            if ($type === 'eXIf') {
                $orientation = $this->orientation(substr($bytes, $offset + 8, $length));
                if ($orientation !== '') {
                    $output .= pack('N', strlen($orientation)).'eXIf'.$orientation.pack('N', crc32('eXIf'.$orientation));
                }
            } elseif (in_array($type, $allowed, true)) {
                $output .= substr($bytes, $offset, $length + 12);
            }
            if ($type === 'IEND' && $length === 0) {
                return $output;
            }
        }
        throw new UnexpectedValueException('Struktur PNG tidak lengkap.');
    }

    private function webp(string $bytes): string
    {
        $size = strlen($bytes);
        if ($size < 12) {
            throw new UnexpectedValueException('Struktur WebP tidak lengkap.');
        }
        $end = unpack('V', substr($bytes, 4, 4))[1] + 8;
        if ($end > $size || $end < 12) {
            throw new UnexpectedValueException('Ukuran WebP tidak valid.');
        }
        $chunks = '';
        $flags = null;
        $hasExif = false;
        for ($offset = 12; $offset + 8 <= $end; $offset += $length + 8 + ($length % 2)) {
            $type = substr($bytes, $offset, 4);
            $length = unpack('V', substr($bytes, $offset + 4, 4))[1];
            if ($length + ($length % 2) > $end - $offset - 8) {
                throw new UnexpectedValueException('Bagian WebP tidak lengkap.');
            }
            $payload = substr($bytes, $offset + 8, $length);
            if ($type === 'EXIF') {
                $prefix = str_starts_with($payload, "Exif\0\0") ? "Exif\0\0" : '';
                $orientation = $this->orientation(substr($payload, strlen($prefix)));
                if ($orientation === '' || $hasExif) {
                    continue;
                }
                $payload = $prefix.$orientation;
                $hasExif = true;
            } elseif (! in_array($type, ['VP8X', 'ICCP', 'ALPH', 'VP8 ', 'VP8L', 'ANIM', 'ANMF'], true)) {
                continue;
            }
            if ($type === 'VP8X') {
                if ($length !== 10 || $flags !== null) {
                    throw new UnexpectedValueException('Header WebP tidak valid.');
                }
                $flags = strlen($chunks) + 8;
            }
            $chunks .= $type.pack('V', strlen($payload)).$payload.(strlen($payload) % 2 ? "\0" : '');
        }
        if ($offset !== $end || $chunks === '') {
            throw new UnexpectedValueException('Struktur WebP tidak lengkap.');
        }
        if ($flags !== null) {
            $chunks[$flags] = chr((ord($chunks[$flags]) & ~0x0C) | ($hasExif ? 0x08 : 0));
        }

        return 'RIFF'.pack('V', strlen($chunks) + 4).'WEBP'.$chunks;
    }

    /** Read IFD0 only, discarding GPS, device IDs, thumbnails and nested metadata. */
    private function orientation(string $tiff): string
    {
        if (strlen($tiff) < 8 || ! in_array(substr($tiff, 0, 2), ['II', 'MM'], true)) {
            return '';
        }
        $short = str_starts_with($tiff, 'II') ? 'v' : 'n';
        $long = $short === 'v' ? 'V' : 'N';
        if (unpack($short, substr($tiff, 2, 2))[1] !== 42) {
            return '';
        }
        $offset = unpack($long, substr($tiff, 4, 4))[1];
        if ($offset < 8 || $offset > strlen($tiff) - 2) {
            return '';
        }
        $count = unpack($short, substr($tiff, $offset, 2))[1];
        for ($index = 0; $index < $count; $index++) {
            $entry = $offset + 2 + $index * 12;
            if ($entry + 12 > strlen($tiff)) {
                return '';
            }
            if (unpack($short, substr($tiff, $entry, 2))[1] === 0x112
                && unpack($short, substr($tiff, $entry + 2, 2))[1] === 3
                && unpack($long, substr($tiff, $entry + 4, 4))[1] === 1) {
                $value = unpack($short, substr($tiff, $entry + 8, 2))[1];

                return $value >= 2 && $value <= 8
                    ? "II\x2a\0\x08\0\0\0".pack('v', 1).pack('vvVv', 0x112, 3, 1, $value)."\0\0".pack('V', 0) : '';
            }
        }

        return '';
    }
}
