<?php

namespace App\Services;

use App\Models\Invitation;
use App\Models\Order;
use Illuminate\Support\Carbon;

class CustomerInvitationSummary
{
    /** Days before the end of the active period when the dashboard starts warning the customer. */
    public const EXPIRY_WARNING_DAYS = 14;

    /** @var array<string, string> */
    private const GROUPS = ['data' => 'Data & acara', 'media' => 'Foto & cerita', 'appearance' => 'Tampilan', 'guests' => 'Tamu & publikasi'];

    /** @var array<string, string> */
    private const ORDER_STATUSES = [
        'pending' => 'Menunggu pembayaran', 'awaiting_confirmation' => 'Menunggu konfirmasi admin', 'payment_rejected' => 'Konfirmasi ditolak',
        'preview' => 'Menunggu aktivasi', 'expired' => 'Pembayaran kedaluwarsa', 'failed' => 'Pembayaran gagal', 'refunded' => 'Dikembalikan',
    ];

    public function __construct(
        private InvitationReadiness $readiness,
        private InvitationEditorNavigation $navigation,
        private PrivateFilePath $files,
    ) {}

    /**
     * Describe one dashboard card: the stage the invitation is in, the label shown to the customer and the facts each stage needs.
     *
     * @return array{
     *     stage: 'payment'|'draft'|'ready'|'published'|'expired'|'inactive',
     *     statusLabel: string,
     *     canEdit: bool,
     *     canPay: bool,
     *     readiness: array{completed: int, total: int, next: ?string, checks: array<string, bool>},
     *     responses: array{attending: int, attendingGuests: int, declined: int, wishes: int, total: int},
     *     guestCount: int,
     *     expiresAt: ?Carbon,
     *     daysLeft: ?int,
     *     expiringSoon: bool,
     *     coverUrl: ?string,
     *     coverIsOwnPhoto: bool,
     * }
     */
    public function forOrder(Order $order): array
    {
        $invitation = $order->invitation;
        $readiness = $this->readiness->forDetails($invitation?->details ?? []);
        $canEdit = $invitation !== null && $order->allowsInvitationAccess() && ! $invitation->isExpired();
        $stage = match (true) {
            $invitation?->isExpired() === true => 'expired',
            $canEdit && $invitation->isPublic() => 'published',
            $canEdit => $readiness['next'] === null ? 'ready' : 'draft',
            ! in_array($order->status, ['paid', 'refunded'], true) => 'payment',
            default => 'inactive',
        };
        $statusLabel = match ($stage) {
            'expired' => 'Masa aktif berakhir',
            'published' => 'Terbit',
            'draft', 'ready' => 'Draf',
            'payment' => self::ORDER_STATUSES[$order->status] ?? $order->status,
            default => $order->status === 'refunded' ? self::ORDER_STATUSES['refunded'] : 'Tidak aktif',
        };
        $expiresAt = $invitation?->expires_at;
        $daysLeft = $expiresAt && ! $invitation->isExpired() ? (int) ceil(now()->diffInSeconds($expiresAt) / 86400) : null;
        $cover = $canEdit ? $this->ownCoverIndex($invitation) : null;

        return [
            'stage' => $stage,
            'statusLabel' => $statusLabel,
            'canEdit' => $canEdit,
            'canPay' => $stage === 'payment' && (bool) config('rimba.payments_enabled'),
            'readiness' => $readiness,
            'responses' => $invitation ? $this->responses($invitation) : ['attending' => 0, 'attendingGuests' => 0, 'declined' => 0, 'wishes' => 0, 'total' => 0],
            'guestCount' => count($invitation?->guest_list ?? []),
            'expiresAt' => $expiresAt,
            'daysLeft' => $daysLeft,
            'expiringSoon' => $daysLeft !== null && $daysLeft <= self::EXPIRY_WARNING_DAYS,
            'coverUrl' => $cover !== null ? route('invitations.media', [$invitation, $cover]) : $invitation?->theme?->catalogPreviewUrl(),
            'coverIsOwnPhoto' => $cover !== null,
        ];
    }

    /**
     * Group the editor sections the same way the editor does, and say for each one whether it already holds content.
     *
     * @return array<string, array{label: string, filled: int, tracked: int, needsAttention: bool, items: list<array{id: string, label: string, description: string, state: 'done'|'todo'|'required'|null}>}>
     */
    public function sectionGroups(Invitation $invitation): array
    {
        $sections = $this->navigation->sections($invitation);
        $details = $invitation->details ?? [];
        $groups = array_map(fn (string $label): array => ['label' => $label, 'filled' => 0, 'tracked' => 0, 'needsAttention' => false, 'items' => []], self::GROUPS);
        foreach ($sections as $id => $section) {
            $group = $this->groupOf($id, isset($sections['couple']));
            $state = $this->sectionState($id, $invitation, $details, isset($sections['couple']));
            $groups[$group]['items'][] = ['id' => $id, 'label' => $section['label'], 'description' => $this->sectionNote($id, $invitation) ?? $section['description'], 'state' => $state];
            if ($state !== null) {
                $groups[$group]['tracked']++;
                $groups[$group]['filled'] += $state === 'done' ? 1 : 0;
                $groups[$group]['needsAttention'] = $groups[$group]['needsAttention'] || $state === 'required';
            }
        }

        return array_filter($groups, fn (array $group): bool => $group['items'] !== []);
    }

    /** Mirrors groupOf() in public/assets/editor-sections.js so the dashboard and editor speak the same language. */
    private function groupOf(string $id, bool $hasCoupleSection): string
    {
        return match (true) {
            in_array($id, ['gallery', 'story', 'video'], true) => 'media',
            in_array($id, ['template', 'style', 'sound', 'copy', 'closing'], true), $id === 'greeting' && $hasCoupleSection => 'appearance',
            in_array($id, ['publication', 'share', 'rsvp', 'guest-info', 'responses'], true) => 'guests',
            default => 'data',
        };
    }

    /**
     * @param  array<string, mixed>  $details
     * @return 'done'|'todo'|'required'|null
     */
    private function sectionState(string $id, Invitation $invitation, array $details, bool $hasCoupleSection): ?string
    {
        $has = fn (string ...$fields): bool => collect($fields)->contains(fn (string $field): bool => $this->filled($details[$field] ?? null));
        $hasMedia = fn (string ...$kinds): bool => collect($invitation->media ?? [])->contains(fn ($media): bool => in_array($media['kind'] ?? null, $kinds, true));
        $required = fn (bool $done): string => $done ? 'done' : 'required';
        $optional = fn (bool $done): string => $done ? 'done' : 'todo';

        return match (true) {
            $id === 'couple', $id === 'greeting' && ! $hasCoupleSection => $required($has('bride') && $has('groom')),
            $id === 'cover' => $required($has('title')),
            $id === 'event' => $required($has('date') && $has('venue')),
            $id === 'gallery' => $optional($hasMedia('photo')),
            $id === 'sound' => $optional($has('music_track_id')),
            $id === 'video' => $optional($has('video_url') || $hasMedia('video')),
            $id === 'story' => $optional($has('story', 'story_chapters')),
            $id === 'dresscode' => $optional($has('dresscode', 'dresscode_theme')),
            $id === 'gift' => $optional($has('bank_number', 'gift_address')),
            $id === 'hero' => $optional($hasMedia('hero_photo')),
            $id === 'rundown', $id === 'extras' => $optional($has('rundown', 'rundown_items')),
            $id === 'inviting' => $optional($has('inviting')),
            $id === 'closing' => $optional($has('closing_text')),
            default => null,
        };
    }

    private function sectionNote(string $id, Invitation $invitation): ?string
    {
        return match ($id) {
            'responses' => __(':count respons tamu', ['count' => $this->responses($invitation)['total']]),
            'share' => __(':count nama tamu', ['count' => count($invitation->guest_list ?? [])]),
            'publication' => __($invitation->isPublic() ? 'Sudah terbit' : 'Belum terbit'),
            default => null,
        };
    }

    private function filled(mixed $value): bool
    {
        return is_array($value) ? $value !== [] : (is_string($value) ? trim($value) !== '' : $value !== null);
    }

    /** @return array{attending: int, attendingGuests: int, declined: int, wishes: int, total: int} */
    private function responses(Invitation $invitation): array
    {
        if (! array_key_exists('responses_count', $invitation->getAttributes())) {
            $invitation->loadCount(self::responseCounts())->loadSum(['responses as attending_guests' => fn ($query) => $query->where('attendance', 'yes')], 'guests');
        }

        return [
            'attending' => (int) $invitation->attending_count,
            'attendingGuests' => (int) $invitation->attending_guests,
            'declined' => (int) $invitation->declined_count,
            'wishes' => (int) $invitation->wishes_count,
            'total' => (int) $invitation->responses_count,
        ];
    }

    /**
     * Response counters for eager loading on the dashboard query.
     *
     * @return array<int|string, mixed>
     */
    public static function responseCounts(): array
    {
        return [
            'responses',
            'responses as attending_count' => fn ($query) => $query->where('attendance', 'yes'),
            'responses as declined_count' => fn ($query) => $query->where('attendance', 'no'),
            'responses as wishes_count' => fn ($query) => $query->whereNotNull('message')->where('message', '!=', ''),
        ];
    }

    private function ownCoverIndex(Invitation $invitation): ?int
    {
        $media = $invitation->media ?? [];
        foreach (['cover_photo', 'hero_photo', 'photo'] as $kind) {
            foreach ($media as $index => $item) {
                if (($item['kind'] ?? null) === $kind && is_string($item['path'] ?? null) && $this->files->resolve('invitations/'.$invitation->id, $item['path']) !== null) {
                    return (int) $index;
                }
            }
        }

        return null;
    }
}
