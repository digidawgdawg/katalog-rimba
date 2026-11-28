<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PasswordChanged extends Notification implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Kata sandi akun Rimba Anda telah diubah')
            ->line('Kata sandi akun Rimba Anda baru saja diubah.')
            ->line('Jika Anda tidak melakukan perubahan ini, segera atur ulang kata sandi dan hubungi bantuan Rimba.')
            ->action('Buka akun Rimba', route($notifiable->is_admin ? 'admin.login' : 'login'));
    }
}
