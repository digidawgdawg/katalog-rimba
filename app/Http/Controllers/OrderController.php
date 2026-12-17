<?php

namespace App\Http\Controllers;

use App\Http\Requests\CheckoutRequest;
use App\Models\CustomerReview;
use App\Models\Invitation;
use App\Models\Order;
use App\Models\Plan;
use App\Models\Theme;
use App\Models\User;
use App\Services\CustomerInvitationSummary;
use App\Services\DemoPayments;
use App\Services\InvitationEditorWorkspace;
use App\Services\ManualTransferPayments;
use Illuminate\Contracts\View\View;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function create(Request $request): View
    {
        abort_unless(config('rimba.payments_enabled') || app()->environment(['local', 'testing']), 503, 'Pemesanan sedang tidak tersedia. Silakan coba kembali nanti.');
        $plans = Plan::where('is_active', true)->orderBy('price')->get();
        $themes = Theme::where('is_active', true)->orderBy('id')->get();

        return view('checkout', ['plans' => $plans, 'themes' => $themes, 'selectedPlan' => $plans->firstWhere('slug', $request->query('paket')) ?? $plans->first(), 'selectedTheme' => $themes->firstWhere('slug', $request->query('tema')) ?? $themes->first()]);
    }

    public function store(CheckoutRequest $request, ManualTransferPayments $payments): RedirectResponse
    {
        abort_unless(config('rimba.payments_enabled') || app()->environment(['local', 'testing']), 503, 'Pemesanan sedang tidak tersedia. Silakan coba kembali nanti.');
        try {
            $order = DB::transaction(function () use ($request, $payments): Order {
                User::whereKey($request->user()->id)->lockForUpdate()->firstOrFail();
                if (Invitation::where('user_id', $request->user()->id)->exists()) {
                    throw ValidationException::withMessages(['plan_id' => 'Satu akun hanya dapat membuat satu undangan. Kelola undangan Anda melalui dashboard. Paket tidak dapat di-upgrade.']);
                }
                $plan = Plan::where('is_active', true)->lockForUpdate()->findOrFail($request->integer('plan_id'));
                $manual = config('rimba.payment_method') === 'manual_transfer';
                $account = $manual ? $payments->account() : [];
                $order = Order::create(['reference' => (string) Str::uuid(), 'user_id' => $request->user()->id, 'plan_id' => $plan->id, 'total' => $plan->price, 'plan_snapshot' => $plan->only(['name', 'price', 'duration_years', 'features', 'limits']), 'whatsapp' => $request->validated('whatsapp'), 'status' => config('rimba.payments_enabled') ? 'pending' : 'preview', 'is_demo' => ! $manual && DemoPayments::enabled(), 'payment_type' => $manual ? 'manual_transfer' : 'bank_transfer', 'payment_bank' => $manual ? null : config('services.midtrans.bank'), 'payment_account' => $payments->accountReady($account) ? $account : null]);
                Invitation::create(['order_id' => $order->id, 'user_id' => $request->user()->id, 'theme_id' => $request->integer('theme_id'), 'slug' => $request->validated('slug'), 'details' => $request->safe()->only(['bride', 'groom', 'title', 'date']), 'media' => []]);

                return $order;
            });
        } catch (UniqueConstraintViolationException $exception) {
            throw ValidationException::withMessages(['slug' => 'Link sudah digunakan. Pilih link undangan lain.']);
        }

        if (! config('rimba.payments_enabled')) {
            return redirect()->route('dashboard')->with('status', 'Undangan tersimpan. Anda dapat langsung melanjutkan ke editor.');
        }

        return redirect()->route('orders.show', $order->reference);
    }

    public function show(Order $order, ManualTransferPayments $payments): View|RedirectResponse
    {
        Gate::authorize('view', $order);

        if (! config('rimba.payments_enabled')) {
            return redirect()->route('dashboard');
        }

        if ($order->isPaid() && (! $order->is_demo || $order->payment_type === 'bank_transfer')) {
            return redirect()->route('dashboard')->with('payment_confirmed', true)->with('status', ($order->is_demo ? 'Simulasi: ' : '').'Pembayaran berhasil. Dashboard dan editor undangan Anda sudah aktif.');
        }

        if ($order->isManualTransfer()) {
            $account = $payments->accountFor($order);

            return view('order-manual', ['order' => $order->load('invitation.theme', 'latestPaymentConfirmation'), 'account' => $account, 'accountReady' => $payments->accountReady($account)]);
        }

        return view('order', ['order' => $order->load('invitation.theme')]);
    }

    public function receipt(Order $order): View
    {
        Gate::authorize('view', $order);
        abort_unless($order->isPaid(), 403, 'Struk tersedia setelah pembayaran berhasil.');

        return view('receipt', ['order' => $order->load('user', 'invitation')]);
    }

    public function dashboard(Request $request, InvitationEditorWorkspace $workspace, CustomerInvitationSummary $summary): View
    {
        $user = $request->user();
        $customerReview = CustomerReview::whereBelongsTo($user)->with('invitation.order')->first();
        $reviewInvitation = $customerReview?->invitation;
        if (! $reviewInvitation || ! $user->can('review', $reviewInvitation)) {
            $reviewInvitation = Invitation::whereBelongsTo($user)->with('order')
                ->whereNotNull('first_published_at')
                ->whereHas('order', fn ($order) => $order->whereBelongsTo($user)->where('status', 'paid')->where('is_demo', false))
                ->latest('first_published_at')->latest('id')->first();
        }
        $reviewInvitation ??= Invitation::whereBelongsTo($user)->with('order')
            ->whereNotNull('first_published_at')->latest('first_published_at')->latest('id')->first();

        $orders = Order::whereBelongsTo($user)->whereHas('invitation')
            ->with([
                'invitation' => fn ($query) => $query->withCount(CustomerInvitationSummary::responseCounts())
                    ->withSum(['responses as attending_guests' => fn ($responses) => $responses->where('attendance', 'yes')], 'guests'),
                'invitation.theme', 'invitation.order',
            ])->latest()->paginate(10);
        $editable = $user->hasVerifiedEmail() ? $orders->first(fn (Order $order): bool => $order->invitation !== null && $user->can('update', $order->invitation)) : null;

        return view('dashboard', [
            'orders' => $orders,
            'summaries' => $orders->getCollection()->mapWithKeys(fn (Order $order): array => [$order->id => $summary->forOrder($order)]),
            'inlineEditor' => $editable ? $workspace->data($editable->invitation, inline: true) : null,
            'reviewInvitation' => $reviewInvitation,
            'canReview' => $reviewInvitation && $request->user()->can('review', $reviewInvitation),
            'customerReview' => $customerReview,
        ]);
    }
}
