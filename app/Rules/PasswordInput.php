<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class PasswordInput implements ValidationRule
{
    public function __construct(private readonly int $maxBytes) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            return;
        }

        if (str_contains($value, "\0")) {
            $fail('Kata sandi mengandung karakter yang tidak didukung.');
        } elseif (strlen($value) > $this->maxBytes) {
            $fail('Kata sandi terlalu panjang. Gunakan frasa yang lebih pendek.');
        }
    }
}
