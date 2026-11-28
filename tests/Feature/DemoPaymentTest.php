<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Order;
use App\Models\Plan;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class DemoPaymentTest extends TestCase
{
    use RefreshDatabase;

    private function enableDemo(): void
    {
        config(['rimba.payments_enabled' => true, 'rimba.payments_demo' => true, 'rimba.payment_method' => 'midtrans']);
        Http::preventStrayRequests();
    }

    public function test_demo_checkout_uses_server_prices_and_requires_a_simulated_payment_before_editing(): void
    {
        $this->enableDemo();
        $plan = Plan::factory()->create();
        $theme = Theme::factory()->create();
        $user = User::factory()->create();
        $this->actingAs($user, 'web')->post('/checkout', [
            'plan_id' => $plan->id, 'theme_id' => $theme->id, 'bride' => 'Sari', 'groom' => 'Liber',
            'title' => 'Hari bahagia', 'slug' => 'sari-demo', 'date_undetermined' => '1', 'whatsapp' => '6281234567890', 'total' => 1,
        ])->assertRedirect();
        $order = Order::firstOrFail();
        $this->assertTrue($order->is_demo);
        $this->assertSame('pending', $order->status);
        $this->assertSame($plan->price, $order->total);
        $this->get(route('orders.show', $order->reference))->assertOk()->assertSee('SIMULASI')->assertSee('Transfer bank')->assertSee('Simulasikan Berhasil')->assertDontSee('payment-demo-qr.png');
        $this->get(route('invitations.edit', $order->invitation))->assertForbidden();
        Http::assertNothingSent();
    }

    public function test_scanning_the_generic_qr_never_activates_an_order_or_exposes_customer_details(): void
    {
        $this->enableDemo();
        Order::factory()->create(['status' => 'pending', 'is_demo' => true]);
        $this->get('/pembayaran/demo')->assertOk()->assertSee('QR berhasil dipindai')->assertDontSee('@example');
        $this->get('/pembayaran/demo/lanjut')->assertRedirect('/login');
        $this->assertSame('pending', Order::firstOrFail()->status);
    }

    public function test_success_is_idempotent_unlocks_the_editor_and_marks_the_receipt_as_a_simulation(): void
    {
        $this->enableDemo();
        $order = Order::factory()->create(['status' => 'pending', 'paid_at' => null, 'is_demo' => true]);
        $invitation = Invitation::factory()->for($order)->create();
        $url = route('orders.demo.outcome', $order->reference);
        $this->actingAs($order->user, 'web')->post($url, ['outcome' => 'success', 'total' => 1])->assertRedirect(route('orders.show', $order->reference));
        $paidAt = $order->fresh()->paid_at->toISOString();
        $this->post($url, ['outcome' => 'success'])->assertRedirect();
        $this->post($url, ['outcome' => 'failed'])->assertRedirect();
        $this->assertSame('paid', $order->fresh()->status);
        $this->assertSame($paidAt, $order->fresh()->paid_at->toISOString());
        $this->assertSame(150000, $order->total);
        $this->get(route('invitations.edit', $invitation))->assertOk();
        $this->get(route('orders.receipt', $order->reference))->assertOk()->assertSee('BUKAN BUKTI PEMBAYARAN')->assertSee('SIMULASI');
        Http::assertNothingSent();
    }

    public function test_pending_and_failed_payments_do_not_unlock_the_editor_and_can_be_retried(): void
    {
        $this->enableDemo();
        $order = Order::factory()->create(['status' => 'pending', 'paid_at' => null, 'is_demo' => true]);
        $invitation = Invitation::factory()->for($order)->create();
        $this->actingAs($order->user, 'web')->post(route('orders.demo.outcome', $order->reference), ['outcome' => 'pending'])->assertRedirect();
        $this->assertNull($order->fresh()->paid_at);
        $this->get(route('invitations.edit', $invitation))->assertForbidden();
        $this->post(route('orders.demo.outcome', $order->reference), ['outcome' => 'failed'])->assertRedirect();
        $this->assertSame('failed', $order->fresh()->status);
        $this->post(route('orders.demo.outcome', $order->reference), ['outcome' => 'pending'])->assertRedirect();
        $this->assertSame('pending', $order->fresh()->status);
        $this->get(route('orders.show', $order->reference))->assertOk()->assertSee('Simulasikan Berhasil');
    }

    public function test_other_accounts_and_real_transactions_cannot_be_changed_by_the_simulator(): void
    {
        $this->enableDemo();
        $order = Order::factory()->create(['status' => 'pending', 'is_demo' => true]);
        $this->post(route('orders.demo.outcome', $order->reference), ['outcome' => 'success'])->assertRedirect('/login');
        $this->actingAs(User::factory()->create(), 'web')->post(route('orders.demo.outcome', $order->reference), ['outcome' => 'success'])->assertNotFound();
        $realOrder = Order::factory()->create(['status' => 'pending', 'transaction_id' => 'real-provider-transaction']);
        $this->actingAs($realOrder->user, 'web')->post(route('orders.demo.start', $realOrder->reference))->assertUnprocessable();
        $this->post(route('orders.demo.outcome', $realOrder->reference), ['outcome' => 'success'])->assertUnprocessable();
        $this->assertSame('pending', $realOrder->fresh()->status);
        $this->assertFalse($realOrder->fresh()->is_demo);
        Http::assertNothingSent();
    }

    public function test_demo_orders_do_not_contact_midtrans_through_charge_sync_or_webhooks(): void
    {
        $this->enableDemo();
        config(['services.midtrans.server_key' => 'test-midtrans-key']);
        $order = Order::factory()->create(['status' => 'pending', 'paid_at' => null, 'is_demo' => true]);
        $this->actingAs($order->user, 'web')->post(route('orders.pay', $order->reference))->assertRedirect();
        $this->post(route('orders.sync', $order->reference))->assertRedirect();
        $this->postJson(route('payments.midtrans'), [
            'order_id' => $order->reference, 'status_code' => '200', 'gross_amount' => '150000.00',
            'signature_key' => hash('sha512', $order->reference.'200150000.00test-midtrans-key'),
        ])->assertUnprocessable();

        Http::assertNothingSent();
        $this->assertSame('pending', $order->fresh()->status);
        $this->assertNull($order->fresh()->paid_at);
    }

    public function test_existing_unpaid_preview_can_be_explicitly_used_for_the_demo(): void
    {
        $this->enableDemo();
        $order = Order::factory()->create(['status' => 'preview', 'paid_at' => null]);
        $this->actingAs($order->user, 'web')->post(route('orders.demo.start', $order->reference))->assertRedirect();
        $this->assertTrue($order->fresh()->is_demo);
        $this->assertSame('pending', $order->fresh()->status);
    }

    public function test_unknown_simulation_outcomes_are_rejected(): void
    {
        $this->enableDemo();
        $order = Order::factory()->create(['status' => 'pending', 'is_demo' => true]);
        $this->actingAs($order->user, 'web')->postJson(route('orders.demo.outcome', $order->reference), ['outcome' => 'paid'])->assertUnprocessable()->assertJsonValidationErrors('outcome');
        $this->assertSame('pending', $order->fresh()->status);
    }

    public function test_demo_routes_and_demo_purchases_cannot_be_used_in_production(): void
    {
        $this->enableDemo();
        $order = Order::factory()->create(['status' => 'paid', 'is_demo' => true]);
        $invitation = Invitation::factory()->for($order)->create(['published_at' => now()]);
        $this->app['env'] = 'production';
        $this->actingAs($order->user, 'web')->get('/pembayaran/demo')->assertNotFound();
        $this->withSession(['_token' => 'production-demo-test-token'])->post(route('orders.demo.outcome', $order->reference), ['outcome' => 'success', '_token' => 'production-demo-test-token'])->assertNotFound();
        $this->get(route('invitations.edit', $invitation))->assertForbidden();
        $this->get(route('invitations.show', $invitation->slug))->assertNotFound();
        $this->get(route('orders.receipt', $order->reference))->assertForbidden();
        $this->assertFalse($order->fresh()->isPaid());
    }
}
