<?php

namespace App\Services;

use App\Models\CustomerReview;
use App\Models\Invitation;
use App\Models\Order;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminOrderFeed
{
    public function filters(Request $request): array
    {
        $input = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'publication' => ['nullable', Rule::in(['draft', 'published', 'none'])],
            'payment' => ['nullable', Rule::in(array_keys(config('rimba.admin_order_labels')))],
        ]);

        return ['q' => trim($input['q'] ?? ''), 'publication' => $input['publication'] ?? '', 'payment' => $input['payment'] ?? ''];
    }

    public function overview(): array
    {
        return ['attention' => [
            'payments' => Order::where('status', 'awaiting_confirmation')->count(),
            'reviews' => CustomerReview::where('status', 'pending')->count(),
            'customers' => User::where('is_admin', false)->whereNull('email_verified_at')->count(),
        ], 'recentOrders' => Order::with('user', 'invitation')->latest('id')->limit(5)->get(), 'stats' => [
            'orders' => Order::count(), 'customers' => User::where('is_admin', false)->count(),
            'invitations' => Invitation::count(), 'drafts' => Invitation::whereNull('published_at')->count(),
            'published' => Invitation::whereNotNull('published_at')->count(),
        ]];
    }

    /**
     * Counts behind the order list's quick filters, so an admin sees where work is before opening a tab.
     *
     * @return array{all: int, awaiting_confirmation: int, published: int, draft: int}
     */
    public function presetCounts(): array
    {
        return [
            'all' => Order::count(),
            'awaiting_confirmation' => Order::where('status', 'awaiting_confirmation')->count(),
            'published' => Order::whereHas('invitation', fn (Builder $invitation) => $invitation->whereNotNull('published_at'))->count(),
            'draft' => Order::whereHas('invitation', fn (Builder $invitation) => $invitation->whereNull('published_at'))->count(),
        ];
    }

    public function orders(array $filters): LengthAwarePaginator
    {
        return Order::with('user', 'invitation', 'latestPaymentConfirmation')
            ->when($filters['q'] !== '', function (Builder $query) use ($filters): void {
                $search = '%'.$filters['q'].'%';
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('reference', 'like', $search)
                        ->orWhereHas('user', fn (Builder $user) => $user->where('name', 'like', $search)->orWhere('email', 'like', $search))
                        ->orWhereHas('invitation', fn (Builder $invitation) => $invitation->where('slug', 'like', $search));
                });
            })
            ->when($filters['publication'] === 'draft', fn (Builder $query) => $query->whereHas('invitation', fn (Builder $invitation) => $invitation->whereNull('published_at')))
            ->when($filters['publication'] === 'published', fn (Builder $query) => $query->whereHas('invitation', fn (Builder $invitation) => $invitation->whereNotNull('published_at')))
            ->when($filters['publication'] === 'none', fn (Builder $query) => $query->whereDoesntHave('invitation'))
            ->when($filters['payment'] !== '', fn (Builder $query) => $query->where('status', $filters['payment']))
            ->latest('id')->paginate(15)->withPath(route('admin.section', 'orders'))->appends($filters);
    }
}
