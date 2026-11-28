<?php

namespace App\Services;

class InstagramProfile
{
    public function username(?string $value): ?string
    {
        $value = trim($value ?? '');
        if (str_starts_with($value, 'https://')) {
            $parts = parse_url($value);
            if (! is_array($parts) || ! in_array(strtolower($parts['host'] ?? ''), ['instagram.com', 'www.instagram.com'], true)
                || isset($parts['user']) || isset($parts['pass']) || isset($parts['port'])) {
                return null;
            }
            $value = trim($parts['path'] ?? '', '/');
        }
        $value = ltrim($value, '@');

        return preg_match('/\A[A-Za-z0-9._]{1,30}\z/D', $value) ? $value : null;
    }

    public function url(?string $value): ?string
    {
        $username = $this->username($value);

        return $username !== null ? 'https://www.instagram.com/'.$username.'/' : null;
    }
}
