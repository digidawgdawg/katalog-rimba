<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

class YouTubeVideoUrl implements ValidationRule
{
    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($this->videoId($value) === null) {
            $fail('Masukkan tautan video YouTube yang valid, misalnya https://youtu.be/M7lc1UVf-VE.');
        }
    }

    public function videoId(mixed $value): ?string
    {
        if (! is_string($value) || strlen($value) > 2048 || preg_match('/[\x00-\x20\\\\]/', $value) || ! filter_var($value, FILTER_VALIDATE_URL)) {
            return null;
        }
        $parts = parse_url($value);
        if ($parts === false || strtolower($parts['scheme'] ?? '') !== 'https' || isset($parts['user']) || isset($parts['pass'])
            || (isset($parts['port']) && $parts['port'] !== 443)) {
            return null;
        }
        $host = strtolower($parts['host'] ?? '');
        $path = rtrim($parts['path'] ?? '', '/');
        $id = null;
        if (in_array($host, ['youtu.be', 'www.youtu.be'], true)) {
            $id = substr($path, 1);
        } elseif (in_array($host, ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'], true)) {
            if ($path === '/watch' && ! str_contains($host, 'nocookie')) {
                parse_str($parts['query'] ?? '', $query);
                $id = $query['v'] ?? null;
            } elseif (preg_match('~^/(?:embed|shorts|live)/([A-Za-z0-9_-]{11})$~D', $path, $match)) {
                $id = $match[1];
            }
        }

        return is_string($id) && preg_match('/\A[A-Za-z0-9_-]{11}\z/D', $id) ? $id : null;
    }

    public function watchUrl(mixed $value): ?string
    {
        $id = $this->videoId($value);

        return $id === null ? null : 'https://www.youtube.com/watch?v='.$id;
    }

    public function embedUrl(mixed $value): ?string
    {
        $id = $this->videoId($value);

        return $id === null ? null : 'https://www.youtube-nocookie.com/embed/'.$id.'?rel=0';
    }
}
