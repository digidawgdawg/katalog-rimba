<?php

namespace App\Services;

use App\Models\CustomerReview;
use App\Models\Order;
use App\Models\User;
use App\Notifications\AdminCustomerActivity;
use App\Notifications\AdminOrderActivity;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Notifications\DatabaseNotification;

class AdminOrderInbox
{
    /**
     * Notifications that ask an admin to act, mapped to the work queue that settles them.
     *
     * @var array<string, array{queue: 'payments'|'reviews', action: string}>
     */
    private const FOLLOW_UPS = [
        'payment_submitted' => ['queue' => 'payments', 'action' => 'Verifikasi bukti transfer'],
        'review_submitted' => ['queue' => 'reviews', 'action' => 'Tinjau ulasan'],
        'review_updated' => ['queue' => 'reviews', 'action' => 'Tinjau ulasan'],
    ];

    /** @var array{payments: array<string, true>, reviews: array<int, true>}|null */
    private ?array $pending = null;

    public function query(User $admin): MorphMany
    {
        return $admin->notifications()->whereIn('type', [AdminOrderActivity::class, AdminCustomerActivity::class]);
    }

    public function summary(User $admin): array
    {
        $followUps = $this->followUps();

        return [
            'unread_count' => $this->query($admin)->whereNull('read_at')->count(),
            'action_count' => array_sum(array_column($followUps, 'count')),
            'follow_ups' => array_values(array_filter($followUps, fn (array $queue): bool => $queue['count'] > 0)),
            'items' => $this->query($admin)->orderByDesc('id')->limit(10)->get()->map($this->present(...))->all(),
        ];
    }

    /**
     * The queues an admin must work through, counted from the orders and reviews themselves so that reading a
     * notification never hides work that is still waiting.
     *
     * @return array<string, array{key: string, label: string, description: string, url: string, count: int}>
     */
    public function followUps(): array
    {
        return [
            'payments' => [
                'key' => 'payments', 'label' => 'Konfirmasi pembayaran', 'description' => 'Cocokkan bukti transfer dengan dana masuk.',
                'url' => route('admin.section', ['section' => 'orders', 'payment' => 'awaiting_confirmation']),
                'count' => Order::where('status', 'awaiting_confirmation')->count(),
            ],
            'reviews' => [
                'key' => 'reviews', 'label' => 'Ulasan menunggu persetujuan', 'description' => 'Periksa sebelum ditampilkan di beranda.',
                'url' => route('admin.section', ['section' => 'reviews', 'status' => 'pending']),
                'count' => CustomerReview::where('status', 'pending')->count(),
            ],
        ];
    }

    public function present(DatabaseNotification $notification): array
    {
        $data = $notification->data;
        $customerActivity = $notification->type === AdminCustomerActivity::class;
        $event = $data['event'] ?? '';
        $description = $data['customer'] ?? 'Pelanggan';
        if (! in_array($event, ['customer_registered', 'customer_logged_in'], true)) {
            $description .= ' · '.($customerActivity ? ($data['invitation_title'] ?? 'Undangan') : ($data['plan'] ?? 'Paket undangan'));
        }
        $changes = array_intersect_key([
            'details' => 'Isi undangan', 'media' => 'Media undangan', 'theme_id' => 'Template', 'slug' => 'Tautan undangan',
        ], array_flip($data['changes'] ?? []));
        if ($customerActivity && $changes !== []) {
            $description .= ' · '.implode(', ', $changes);
        }

        return [
            'id' => $notification->id,
            'title' => match ($event) {
                'customer_registered' => 'Pelanggan baru mendaftar',
                'customer_logged_in' => 'Pelanggan masuk',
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
            'priority' => isset(self::FOLLOW_UPS[$event]) ? 'action' : 'info',
            'action' => self::FOLLOW_UPS[$event]['action'] ?? null,
            'follow_up' => isset(self::FOLLOW_UPS[$event]) ? ($this->stillPending($event, $data) ? 'pending' : 'done') : null,
            'created_at' => $notification->created_at->toISOString(),
            'read_at' => $notification->read_at?->toISOString(),
            'open_url' => route('admin.notifications.open', $notification->id, absolute: false),
        ];
    }

    /** @param array<string, mixed> $data */
    private function stillPending(string $event, array $data): bool
    {
        $this->pending ??= [
            'payments' => array_fill_keys(Order::where('status', 'awaiting_confirmation')->pluck('reference')->all(), true),
            'reviews' => array_fill_keys(CustomerReview::where('status', 'pending')->pluck('invitation_id')->all(), true),
        ];

        return self::FOLLOW_UPS[$event]['queue'] === 'payments'
            ? isset($this->pending['payments'][$data['order_reference'] ?? ''])
            : isset($this->pending['reviews'][(int) ($data['invitation_id'] ?? 0)]);
    }
}
