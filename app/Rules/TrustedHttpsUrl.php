<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

class TrustedHttpsUrl implements ValidationRule
{
    /** @param array<string, string> $allowedPaths */
    public function __construct(private array $allowedPaths) {}

    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! $this->isAllowed($value)) {
            $fail('Gunakan tautan HTTPS dari layanan yang didukung, tanpa kredensial atau port khusus.');
        }
    }

    public function isAllowed(mixed $value): bool
    {
        $parts = is_string($value) && filter_var($value, FILTER_VALIDATE_URL) ? parse_url($value) : false;
        $prefix = $parts ? ($this->allowedPaths[strtolower($parts['host'] ?? '')] ?? null) : null;
        $path = $parts['path'] ?? '/';
        if (! $parts || strtolower($parts['scheme'] ?? '') !== 'https' || isset($parts['user']) || isset($parts['pass'])
            || (isset($parts['port']) && $parts['port'] !== 443) || $prefix === null
            || preg_match('~(?:^|/)\.{1,2}(?:/|$)~', str_replace('\\', '/', rawurldecode($path)))
            || ($prefix !== '/' && $path !== $prefix && ! str_starts_with($path, $prefix.'/'))) {
            return false;
        }

        return true;
    }
}
