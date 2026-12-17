<?php

namespace App\Auth;

use App\Models\User;
use PDO;

class BetterAuthStore
{
    public function secret(): string
    {
        if ($secret = config('better_auth.secret')) {
            if (strlen($secret) < 32) {
                throw new BetterAuthUnavailable;
            }

            return $secret;
        }
        $key = config('app.key');
        $key = str_starts_with($key ?? '', 'base64:') ? base64_decode(substr($key, 7), true) : $key;
        if (! is_string($key) || strlen($key) < 32) {
            throw new BetterAuthUnavailable;
        }

        return bin2hex(hash_hkdf('sha256', $key, 32, 'rimba.better-auth.v1'));
    }

    public function path(): string
    {
        return config('better_auth.database');
    }

    public function isInstalled(): bool
    {
        if (! is_file($this->path().'.ready') || ! is_file($this->path())) {
            return false;
        }

        return (int) $this->connection()->query(
            "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name IN ('user', 'account', 'session', 'verification')"
        )->fetchColumn() === 4;
    }

    public function token(string $ticket): ?string
    {
        if (! preg_match('/\A(?:__Secure-)?rimba-auth\.session_token=([^;\r\n\x00]{1,1024})\z/D', $ticket, $match)) {
            return null;
        }
        $parts = explode('.', rawurldecode($match[1]), 2);
        $token = $parts[0];
        // Matches better-call 1.4.6 signCookieValue: base64(HMAC-SHA256(token, secret)).
        if (count($parts) !== 2 || ! hash_equals(base64_encode(hash_hmac('sha256', $token, $this->secret(), true)), $parts[1])) {
            return null;
        }

        return preg_match('/\A[a-zA-Z0-9_-]{16,256}\z/D', $token) ? $token : null;
    }

    private function connection(): PDO
    {
        if (! is_file($this->path())) {
            throw new BetterAuthUnavailable;
        }
        $database = new PDO('sqlite:'.$this->path(), options: [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $database->exec('PRAGMA busy_timeout = 5000');

        return $database;
    }

    public function validFor(User $user, string $ticket): bool
    {
        $token = $this->token($ticket);
        if (! $token || $user->is_admin) {
            return false;
        }
        $query = $this->connection()->prepare('SELECT "userId", "passwordVersion", "expiresAt" FROM "session" WHERE "token" = ? LIMIT 1');
        $query->execute([$token]);
        $session = $query->fetch(PDO::FETCH_ASSOC);
        if (! $session || $session['userId'] !== 'rimba-'.$user->id
            || ! hash_equals(hash('sha256', $user->getAuthPassword()), $session['passwordVersion'])) {
            return false;
        }
        $expiry = is_numeric($session['expiresAt']) ? (float) $session['expiresAt'] / 1000 : strtotime($session['expiresAt']);

        return $expiry > now()->timestamp;
    }

    public function bindPassword(User $user, string $ticket): void
    {
        $token = $this->token($ticket);
        if (! $token) {
            throw new BetterAuthUnavailable;
        }
        $query = $this->connection()->prepare('UPDATE "session" SET "passwordVersion" = ? WHERE "token" = ? AND "userId" = ?');
        $query->execute([hash('sha256', $user->getAuthPassword()), $token, 'rimba-'.$user->id]);
    }

    public function revoke(string $ticket): void
    {
        if ($token = $this->token($ticket)) {
            $query = $this->connection()->prepare('DELETE FROM "session" WHERE "token" = ?');
            $query->execute([$token]);
        }
    }
}
