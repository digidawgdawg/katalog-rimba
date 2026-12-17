<?php

namespace App\Auth;

use App\Models\User;
use Illuminate\Contracts\Session\Session;
use Illuminate\Database\Eloquent\Builder;

class AdminTotp
{
    public const SessionKey = 'admin_totp_verified';

    private const Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

    public function required(): bool
    {
        return app()->isProduction() || config('rimba.admin_totp_required', false);
    }

    public function sessionIsVerified(User $user, Session $session): bool
    {
        $verified = $session->get(self::SessionKey);

        return ! $this->required() || (is_string($verified) && $user->admin_two_factor_confirmed_at !== null
            && is_string($user->getRawOriginal('admin_two_factor_secret'))
            && hash_equals($this->sessionFingerprint($user), $verified));
    }

    public function sessionFingerprint(User $user): string
    {
        return hash('sha256', $user->getAuthIdentifier().'|'.$user->getRawOriginal('admin_two_factor_secret'));
    }

    public function consume(User $user, #[\SensitiveParameter] string $code): bool
    {
        if ($user->admin_two_factor_confirmed_at === null || ! is_string($user->admin_two_factor_secret)) {
            return false;
        }
        $counter = $this->matchingCounter($user->admin_two_factor_secret, $code);
        if ($counter === null) {
            return false;
        }

        return User::query()->whereKey($user->id)->where('is_admin', true)->whereNotNull('email_verified_at')
            ->where('password', $user->getAuthPassword())
            ->whereNotNull('admin_two_factor_confirmed_at')
            ->where('admin_two_factor_secret', $user->getRawOriginal('admin_two_factor_secret'))
            ->where(function (Builder $query) use ($counter): void {
                $query->whereNull('admin_two_factor_last_counter')->orWhere('admin_two_factor_last_counter', '<', $counter);
            })->update(['admin_two_factor_last_counter' => $counter]) === 1;
    }

    public function generateSecret(): string
    {
        return implode('', array_map(fn (string $byte): string => self::Alphabet[ord($byte) & 31], str_split(random_bytes(32))));
    }

    public function matchingCounter(#[\SensitiveParameter] string $secret, #[\SensitiveParameter] string $code): ?int
    {
        if (! preg_match('/\A[A-Z2-7]{16,128}\z/', $secret) || ! preg_match('/\A[0-9]{6}\z/', $code)) {
            return null;
        }
        $key = '';
        $buffer = $bits = 0;
        foreach (str_split($secret) as $character) {
            $buffer = ($buffer << 5) | strpos(self::Alphabet, $character);
            $bits += 5;
            if ($bits >= 8) {
                $bits -= 8;
                $key .= chr($buffer >> $bits);
                $buffer &= (1 << $bits) - 1;
            }
        }

        $current = intdiv(now()->timestamp, 30);
        foreach ([$current, $current - 1, $current + 1] as $counter) {
            $digest = hash_hmac('sha1', pack('J', $counter), $key, true);
            $offset = ord($digest[19]) & 0x0F;
            $value = (unpack('N', substr($digest, $offset, 4))[1] & 0x7FFFFFFF) % 1000000;
            if (hash_equals(sprintf('%06d', $value), $code)) {
                return $counter;
            }
        }

        return null;
    }
}
