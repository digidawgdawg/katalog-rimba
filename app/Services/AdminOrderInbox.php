<?php

namespace App\Services;

use App\Models\User;
use App\Notifications\AdminCustomerActivity;
use App\Notifications\AdminOrderActivity;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Notifications\DatabaseNotification;

class AdminOrderInbox
{
    public function query(User $admin): MorphMany
    {
        return $admin->notifications()->whereIn('type', [AdminOrderActivity::class, AdminCustomerActivity::class]);
    }

    public function summary(User $admin): array
    {
        return [
            'unread_count' => $this->query($admin)->whereNull('read_at')->count(),
            'items' => $this->query($admin)->orderByDesc('id')->limit(10)->get()->map($this->present(...))->all(),
        ];
    }

    public function present(DatabaseNotification $notification): array
    {
        $data = $notification->data;
        $customerActivity = $notification->type === AdminCustomerActivity::class;
        $description = ($data['customer'] ?? 'Pelanggan').' · '.($customerActivity ? ($data['invitation_title'] ?? 'Undangan') : ($data['plan'] ?? 'Paket undangan'));
        $changes = array_intersect_key([
            'details' => 'Isi undangan', 'media' => 'Media undangan', 'theme_id' => 'Template', 'slug' => 'Tautan undangan',
        ], array_flip($data['changes'] ?? []));
        if ($customerActivity && $changes !== []) {
            $description .= ' · '.implode(', ', $changes);
        }

        return [
            'id' => $notification->id,
            'title' => match ($data['event'] ?? '') {
                'order_created' => 'Pesanan baru',
                'payment_submitted' => 'Bukti pembayaran masuk',
                'payment_paid' => 'Pembayaran berhasil',
                'invitation_created' => 'Undangan baru dibuat',
                'invitation_updated' => 'Undangan diperbarui',
                'invitation_published' => 'Undangan diterbitkan',
                'invitation_unpublished' => 'Undangan kembali ke draf',
                'review_submitted' => 'Ulasan pelanggan baru',
                'review_updated' => 'Ulasan pelanggan diperbarui',
                'guest_response_deleted' => 'Respons tamu dihapus',
                default => 'Pembaruan pesanan',
            },
            'description' => $description,
            'label' => ($data['is_demo'] ?? false) ? 'Simulasi' : (($data['status'] ?? '') === 'preview' ? 'Uji coba' : null),
            'created_at' => $notification->created_at->toISOString(),
            'read_at' => $notification->read_at?->toISOString(),
            'open_url' => route('admin.notifications.open', $notification->id, absolute: false),
        ];
    }
}
