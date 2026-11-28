<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

class CreateAdmin extends Command
{
    protected $signature = 'rimba:admin {email : Email pemilik akun admin}';

    protected $description = 'Buat atau promosikan akun admin Rimba melalui terminal tepercaya';

    public function handle(): int
    {
        $email = strtolower(trim($this->argument('email')));
        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->error('Email tidak valid.');

            return self::FAILURE;
        }
        $user = User::where('email', $email)->first();
        if (! $this->input->isInteractive()) {
            $this->error('Gunakan terminal interaktif agar kata sandi tidak berada di riwayat perintah.');

            return self::FAILURE;
        }
        if ($user && ! $this->confirm('Berikan hak admin kepada akun yang sudah ada ini?', false)) {
            return self::FAILURE;
        }
        if (! $user) {
            $name = $this->ask('Nama admin');
            $password = $this->secret('Kata sandi baru (minimal 10 karakter, huruf dan angka)');
            $validator = Validator::make(['name' => $name, 'password' => $password], ['name' => ['required', 'string', 'max:100'], 'password' => ['required', Password::min(10)->letters()->numbers()]]);
            if ($validator->fails()) {
                foreach ($validator->errors()->all() as $error) {
                    $this->error($error);
                }

                return self::FAILURE;
            }
            $user = new User(['name' => $name, 'email' => $email, 'password' => $password]);
        }
        $user->is_admin = true;
        $user->email_verified_at ??= now();
        $user->save();
        $this->info('Akun admin siap. Masuk melalui /admin/login untuk membuka dashboard admin.');

        return self::SUCCESS;
    }
}
