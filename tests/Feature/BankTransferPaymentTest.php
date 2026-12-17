<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Order;
use App\Models\Plan;
use App\Models\Theme;
use App\Models\User;
use GuzzleHttp\Promise\PromiseInterface;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class BankTransferPaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_creates_a_bank_transfer_using_server_configuration(): void
    {
        config(['services.midtrans.bank' => 'bni', 'rimba.payment_method' => 'midtrans']);
        $plan = Plan::factory()->create();
        $theme = Theme::factory()->create();
        $this->actingAs(User::factory()->create())->post(route('checkout.store'), [
            'plan_id' => $plan->id, 'theme_id' => $theme->id, 'bride' => 'Sari', 'groom' => 'Liber',
            'title' => 'Hari Bahagia', 'slug' => 'sari-transfer', 'date_undetermined' => '1',
            'whatsapp' => '6281234567890', 'total' => 1, 'payment_bank' => 'attacker', 'status' => 'paid',
        ])->assertRedirect();

        $this->assertDatabaseHas('orders', ['payment_type' => 'bank_transfer', 'payment_bank' => 'bni', 'total' => 150000, 'status' => 'pending', 'paid_at' => null]);
    }

    public function test_transfer_charge_uses_the_saved_bank_and_is_not_duplicated(): void
    {
        config(['services.midtrans.server_key' => 'secret', 'services.midtrans.bank' => 'bri']);
        $order = $this->transfer();
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/charge' => Http::response($this->provider($order) + ['status_code' => '201'])]);

        $this->actingAs($order->user)->post(route('orders.pay', $order->reference))->assertRedirect(route('orders.show', $order->reference));
        $this->post(route('orders.pay', $order->reference))->assertRedirect();

        Http::assertSentCount(1);
        Http::assertSent(fn ($request) => $request['payment_type'] === 'bank_transfer'
            && $request['bank_transfer']['bank'] === 'bca'
            && $request['transaction_details']['gross_amount'] === 150000);
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'va_number' => '1234567890123456', 'transaction_id' => 'transfer-1', 'status' => 'pending']);
    }

    public function test_pending_transfer_displays_instructions_and_blocks_the_editor(): void
    {
        $order = $this->transfer(['va_number' => '1234567890123456']);
        $invitation = Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        $this->actingAs($order->user)->get(route('orders.show', $order->reference))->assertOk()
            ->assertSee('1234567890123456')->assertSee('BCA')->assertSee('Virtual Account')
            ->assertSee('data-dashboard-url', false)->assertDontSee('qr-image');
        $this->get(route('invitations.edit', $invitation))->assertForbidden();
    }

    public function test_verified_settlement_automatically_unlocks_dashboard_and_editor_once(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer();
        $invitation = Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response($this->provider($order, ['transaction_status' => 'settlement']))]);

        $this->postJson(route('payments.midtrans'), $this->notification($order))->assertOk();
        $paidAt = $order->fresh()->paid_at?->toISOString();
        $this->assertNotNull($paidAt);
        $this->postJson(route('payments.midtrans'), $this->notification($order))->assertOk();
        $this->assertSame($paidAt, $order->fresh()->paid_at?->toISOString());
        $this->assertDatabaseCount('invitations', 1);
        $this->actingAs($order->user)->getJson(route('orders.status', $order->reference))->assertOk()
            ->assertJsonPath('status', 'paid')->assertJsonPath('redirect_url', route('dashboard'));
        $this->get(route('orders.show', $order->reference))->assertRedirect(route('dashboard'));
        $this->get(route('dashboard'))->assertOk()->assertSee(route('invitations.edit', $invitation).'#publication', false);
        $this->get(route('invitations.edit', $invitation))->assertOk();
        $this->get(route('orders.receipt', $order->reference))->assertOk()->assertSee('Transfer bank')->assertSee('BCA');
    }

    public function test_manual_status_check_recovers_a_lost_transfer_response(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer();
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response($this->provider($order))]);

        $this->actingAs($order->user)->post(route('orders.sync', $order->reference))->assertRedirect();
        $this->post(route('orders.pay', $order->reference))->assertRedirect();

        $this->assertSame('1234567890123456', $order->fresh()->va_number);
        Http::assertSentCount(1);
    }

    #[DataProvider('invalidPayments')]
    public function test_inconsistent_provider_data_does_not_activate_transfer(array $changes): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer(['transaction_id' => 'transfer-1', 'va_number' => '1234567890123456']);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response($this->provider($order, $changes + ['transaction_status' => 'settlement']))]);

        $this->postJson(route('payments.midtrans'), $this->notification($order))->assertUnprocessable();
        $this->assertSame('pending', $order->fresh()->status);
        $this->assertNull($order->paid_at);
    }

    public static function invalidPayments(): array
    {
        return [
            'wrong amount' => [['gross_amount' => '1.00']],
            'wrong currency' => [['currency' => 'USD']],
            'invalid explicit currency' => [['currency' => null]],
            'wrong reference' => [['order_id' => 'another-order']],
            'wrong method' => [['payment_type' => 'qris']],
            'wrong transaction' => [['transaction_id' => 'another-transaction']],
            'wrong bank' => [['va_numbers' => [['bank' => 'bni', 'va_number' => '1234567890123456']]]],
            'wrong account' => [['va_numbers' => [['bank' => 'bca', 'va_number' => '9999999999999999']]]],
        ];
    }

    #[DataProvider('unpaidStates')]
    public function test_unpaid_transfer_states_never_unlock_the_editor(string $providerState, string $expected): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer();
        $invitation = Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response($this->provider($order, ['transaction_status' => $providerState]))]);

        $this->postJson(route('payments.midtrans'), $this->notification($order))->assertOk();
        $this->assertSame($expected, $order->fresh()->status);
        $this->assertNull($order->paid_at);
        $this->actingAs($order->user)->get(route('invitations.edit', $invitation))->assertForbidden();
        $this->getJson(route('orders.status', $order->reference))->assertJsonPath('redirect_url', null);
    }

    public static function unpaidStates(): array
    {
        return ['pending' => ['pending', 'pending'], 'expired' => ['expire', 'expired'], 'failed' => ['deny', 'failed']];
    }

    public function test_other_accounts_cannot_read_or_change_transfer_details(): void
    {
        $order = $this->transfer();
        Http::preventStrayRequests();
        $this->actingAs(User::factory()->create())->getJson(route('orders.status', $order->reference))->assertNotFound();
        $this->post(route('orders.pay', $order->reference))->assertNotFound();
        $this->post(route('orders.sync', $order->reference))->assertNotFound();
        Http::assertNothingSent();
    }

    public function test_provider_failure_keeps_transfer_pending_and_can_be_retried(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer();
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::failedConnection()]);
        $this->postJson(route('payments.midtrans'), $this->notification($order))->assertServiceUnavailable();
        $this->assertSame('pending', $order->fresh()->status);
    }

    public function test_forged_settlement_cannot_override_the_authoritative_pending_status(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer();
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response($this->provider($order))]);
        $payload = $this->notification($order) + ['transaction_status' => 'settlement'];
        $this->postJson(route('payments.midtrans'), $payload)->assertOk();
        $this->assertSame('pending', $order->fresh()->status);
        $this->assertNull($order->paid_at);
    }

    public function test_late_pending_status_does_not_revoke_settlement_but_refund_does(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer(['status' => 'paid', 'paid_at' => now(), 'transaction_id' => 'transfer-1']);
        $invitation = Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::sequence()
            ->push($this->provider($order))->push($this->provider($order, ['transaction_status' => 'refund']))]);

        $this->postJson(route('payments.midtrans'), $this->notification($order))->assertOk();
        $this->assertSame('paid', $order->fresh()->status);
        $this->postJson(route('payments.midtrans'), $this->notification($order))->assertOk();
        $this->assertSame('refunded', $order->fresh()->status);
        $this->actingAs($order->user)->get(route('invitations.edit', $invitation))->assertForbidden();
    }

    #[TestWith(['expired'])]
    #[TestWith(['failed'])]
    public function test_late_pending_response_cannot_reopen_a_payment_that_ended_during_synchronization(string $terminalState): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer(['transaction_id' => 'transfer-1']);
        Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => function () use ($order, $terminalState): PromiseInterface {
            Order::whereKey($order->id)->update(['status' => $terminalState]);

            return Http::response($this->provider($order));
        }]);

        $this->actingAs($order->user)->post(route('orders.sync', $order->reference))->assertRedirect();

        $this->assertSame($terminalState, $order->fresh()->status);
        $this->assertNull($order->fresh()->paid_at);
        $this->get(route('orders.show', $order->reference))->assertOk()->assertSee('Buat Pembayaran Baru');
        Http::assertSentCount(1);
    }

    #[TestWith(['expired'])]
    #[TestWith(['failed'])]
    public function test_authoritative_settlement_can_still_confirm_an_ended_payment(string $terminalState): void
    {
        $this->freezeTime();
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer(['status' => $terminalState, 'transaction_id' => 'transfer-1']);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response($this->provider($order, ['transaction_status' => 'settlement']))]);

        $this->actingAs($order->user)->post(route('orders.sync', $order->reference))->assertRedirect(route('dashboard'));

        $this->assertSame('paid', $order->fresh()->status);
        $this->assertSame(now()->toDateTimeString(), $order->fresh()->paid_at->toDateTimeString());
        Http::assertSentCount(1);
    }

    public function test_unsupported_bank_cannot_create_an_external_payment(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer(['payment_bank' => 'unsupported']);
        Http::preventStrayRequests();
        $this->actingAs($order->user)->post(route('orders.pay', $order->reference))->assertServiceUnavailable();
        Http::assertNothingSent();
        $this->assertSame('pending', $order->fresh()->status);
    }

    public function test_expired_payment_can_be_retried_once_without_losing_the_invitation_or_old_payment(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer(['status' => 'expired', 'transaction_id' => 'transfer-1', 'va_number' => '1234567890123456']);
        $invitation = Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        $saved = $invitation->only(['slug', 'details', 'theme_id', 'media']);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response($this->provider($order, ['transaction_status' => 'expire']))]);

        $this->actingAs($order->user)->post('/orders/'.$order->reference.'/retry', ['total' => 1])->assertRedirect();

        $replacement = $invitation->fresh()->order;
        $this->assertNotSame($order->id, $replacement->id);
        $this->assertNotSame($order->reference, $replacement->reference);
        $this->assertSame('pending', $replacement->status);
        $this->assertSame($order->total, $replacement->total);
        $this->assertSame($order->plan_snapshot, $replacement->plan_snapshot);
        $this->assertNull($replacement->transaction_id);
        $this->assertNull($replacement->va_number);
        $this->assertNull($replacement->paid_at);
        $this->assertSame($saved, $invitation->fresh()->only(array_keys($saved)));
        $this->assertSame('expired', $order->fresh()->status);
        $this->assertSame('transfer-1', $order->fresh()->transaction_id);
        $this->assertDatabaseCount('invitations', 1);

        $this->post('/orders/'.$order->reference.'/retry')->assertRedirect(route('orders.show', $replacement->reference));
        $this->assertDatabaseCount('orders', 2);
        $this->get(route('dashboard'))->assertOk()->assertViewHas('orders', fn ($orders) => $orders->count() === 1 && $orders->first()->id === $replacement->id);
        Http::fake(['api.sandbox.midtrans.com/v2/charge' => Http::response($this->provider($replacement, ['status_code' => '201', 'transaction_id' => 'retry-transfer-2']))]);
        $this->post(route('orders.pay', $replacement->reference))->assertRedirect(route('orders.show', $replacement->reference));
        $this->assertSame('retry-transfer-2', $replacement->fresh()->transaction_id);
    }

    public function test_retry_rechecks_provider_status_and_never_replaces_a_settled_payment(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer(['status' => 'expired', 'transaction_id' => 'transfer-1']);
        $invitation = Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response($this->provider($order, ['transaction_status' => 'settlement']))]);

        $this->actingAs($order->user)->post('/orders/'.$order->reference.'/retry')->assertRedirect(route('dashboard'));
        $this->assertSame('paid', $order->fresh()->status);
        $this->assertSame($order->id, $invitation->fresh()->order_id);
        $this->assertDatabaseCount('orders', 1);
    }

    #[TestWith(['pending', 'pending'])]
    #[TestWith(['refunded', 'refund'])]
    public function test_retry_never_replaces_active_or_refunded_payments(string $state, string $providerState): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer(['status' => $state, 'transaction_id' => 'transfer-1']);
        $invitation = Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response($this->provider($order, ['transaction_status' => $providerState]))]);

        $this->actingAs($order->user)->post(route('orders.retry', $order->reference))->assertUnprocessable();
        $this->assertSame($order->id, $invitation->fresh()->order_id);
        $this->assertDatabaseCount('orders', 1);
    }

    #[TestWith(['manual_transfer', false])]
    #[TestWith(['bank_transfer', true])]
    public function test_retry_never_sends_manual_or_demo_payments_to_midtrans(string $type, bool $demo): void
    {
        $order = $this->transfer(['status' => 'expired', 'payment_type' => $type, 'is_demo' => $demo]);
        Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        Http::preventStrayRequests();

        $this->actingAs($order->user)->post(route('orders.retry', $order->reference))->assertUnprocessable();
        Http::assertNothingSent();
        $this->assertDatabaseCount('orders', 1);
    }

    public function test_failed_qris_can_be_replaced_without_reusing_the_old_qr_or_provider_reference(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer(['status' => 'failed', 'payment_type' => 'qris', 'payment_bank' => null, 'transaction_id' => 'qr-previous', 'qr_url' => 'https://api.sandbox.midtrans.com/v2/qris/qr-previous/qr-code']);
        $invitation = Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response([
            'order_id' => $order->reference, 'gross_amount' => '150000.00', 'payment_type' => 'qris', 'transaction_id' => 'qr-previous', 'transaction_status' => 'deny',
        ])]);

        $this->actingAs($order->user)->get(route('orders.show', $order->reference))->assertOk()->assertSee('Buat Pembayaran Baru');
        $this->post(route('orders.retry', $order->reference))->assertRedirect();
        $replacement = $invitation->fresh()->order;
        $this->assertSame('qris', $replacement->payment_type);
        $this->assertNull($replacement->qr_url);
        $this->assertNotSame($order->reference, $replacement->reference);
        $this->assertSame('qr-previous', $order->fresh()->transaction_id);
        $this->assertDatabaseCount('orders', 2);
    }

    public function test_retry_rejects_other_customers_and_keeps_existing_state_when_provider_is_unavailable(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = $this->transfer(['status' => 'expired', 'transaction_id' => 'transfer-1']);
        $invitation = Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        Http::preventStrayRequests();
        $this->actingAs(User::factory()->create())->post('/orders/'.$order->reference.'/retry')->assertNotFound();
        Http::assertNothingSent();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::failedConnection()]);

        $this->actingAs($order->user)->from(route('orders.show', $order->reference))->post('/orders/'.$order->reference.'/retry')
            ->assertRedirect(route('orders.show', $order->reference))->assertSessionHasErrors('payment');
        $this->assertSame($order->id, $invitation->fresh()->order_id);
        $this->assertDatabaseCount('orders', 1);
    }

    public function test_transfer_simulation_redirects_to_dashboard_without_contacting_midtrans(): void
    {
        config(['rimba.payments_demo' => true]);
        $order = $this->transfer(['is_demo' => true]);
        $invitation = Invitation::factory()->for($order)->create(['user_id' => $order->user_id]);
        Http::preventStrayRequests();
        $this->actingAs($order->user)->post(route('orders.demo.outcome', $order->reference), ['outcome' => 'success'])
            ->assertRedirect(route('dashboard'));
        $this->get(route('invitations.edit', $invitation))->assertOk();
        $this->get(route('orders.receipt', $order->reference))->assertOk()->assertSee('BUKAN BUKTI PEMBAYARAN');
        Http::assertNothingSent();
    }

    private function transfer(array $attributes = []): Order
    {
        return Order::factory()->create($attributes + [
            'status' => 'pending', 'paid_at' => null, 'payment_type' => 'bank_transfer', 'payment_bank' => 'bca',
        ]);
    }

    private function provider(Order $order, array $changes = []): array
    {
        return $changes + [
            'order_id' => $order->reference, 'gross_amount' => '150000.00', 'currency' => 'IDR', 'payment_type' => 'bank_transfer',
            'transaction_status' => 'pending', 'transaction_id' => 'transfer-1', 'fraud_status' => 'accept',
            'va_numbers' => [['bank' => 'bca', 'va_number' => '1234567890123456']],
        ];
    }

    private function notification(Order $order): array
    {
        return ['order_id' => $order->reference, 'status_code' => '200', 'gross_amount' => '150000.00',
            'signature_key' => hash('sha512', $order->reference.'200150000.00secret')];
    }
}
