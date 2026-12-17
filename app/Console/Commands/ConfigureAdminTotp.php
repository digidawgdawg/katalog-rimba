<?php

namespace App\Console\Commands;

use App\Auth\AdminTotp;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

#[Signature('rimba:admin-totp {email : Email akun admin terverifikasi}')]
#[Description('Pasang atau ganti autentikator admin melalui terminal tepercaya')]
class ConfigureAdminTotp extends Command
{
    public function handle(AdminTotp $totp): int
    {
        if (! $this->input->isInteractive()) {
            $this->error('Gunakan terminal interaktif yang privat.');

            return self::FAILURE;
        }

        $user = User::where('email', Str::lower(trim($this->argument('email'))))->where('is_admin', true)->whereNotNull('email_verified_at')->first();
        if (! $user) {
            $this->error('Akun admin terverifikasi tidak ditemukan.');

            return self::FAILURE;
        }
        if ($user->admin_two_factor_confirmed_at && ! $this->confirm('Ganti autentikator dan akhiri sesi admin yang lama?')) {
            return self::FAILURE;
        }

        $secret = $totp->generateSecret();
        $this->line('Tambahkan akun Rimba ke aplikasi autentikator dengan kunci di bawah. Gunakan kode berbasis waktu, 6 digit, 30 detik, SHA-1.');
        $this->line($secret);
        $code = $this->secret('Masukkan kode pertama dari autentikator');
        $counter = is_string($code) ? $totp->matchingCounter($secret, trim($code)) : null;
        if ($counter === null) {
            $this->error('Kode tidak cocok. Jalankan perintah lagi untuk memulai pemasangan.');

            return self::FAILURE;
        }

        $saved = DB::transaction(function () use ($user, $secret, $counter): bool {
            $current = User::whereKey($user->id)->where('is_admin', true)->whereNotNull('email_verified_at')->lockForUpdate()->first();
            if (! $current || $current->getRawOriginal('admin_two_factor_secret') !== $user->getRawOriginal('admin_two_factor_secret')) {
                return false;
            }

            return $current->forceFill([
                'admin_two_factor_secret' => $secret,
                'admin_two_factor_confirmed_at' => now(),
                'admin_two_factor_last_counter' => $counter,
                'admin_two_factor_recovery_codes' => null,
            ])->save();
        });
        if (! $saved) {
            $this->error('Akun berubah selama pemasangan. Jalankan perintah lagi.');

            return self::FAILURE;
        }

        Log::notice('rimba.auth.admin_totp_configured', ['admin_id' => $user->id]);
        $this->info('Autentikator terpasang. Gunakan kode berikutnya untuk masuk.');

        return self::SUCCESS;
    }
}
