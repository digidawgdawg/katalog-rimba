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

class OrderPaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_requires_login_and_verification(): void
    {
        $this->get('/checkout?paket=kenangan')->assertRedirect('/login');
        $this->actingAs(User::factory()->unverified()->create())->get('/checkout')->assertRedirect('/email/verify');
    }

    public function test_existing_customer_cannot_create_another_invitation_or_change_package_through_checkout(): void
    {
        $invitation = Invitation::factory()->create();
        $plan = Plan::factory()->create();
        $originalPlan = $invitation->order->plan_id;
        $this->actingAs($invitation->user, 'web')->post('/checkout', [
            'plan_id' => $plan->id, 'theme_id' => $invitation->theme_id,
            'bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Undangan kedua',
            'slug' => 'undangan-kedua', 'date_undetermined' => '1', 'whatsapp' => '6281234567890',
        ])->assertSessionHasErrors('plan_id');
        $this->assertDatabaseCount('invitations', 1);
        $this->assertDatabaseCount('orders', 1);
        $this->assertSame($originalPlan, $invitation->order->fresh()->plan_id);
    }

    public function test_server_price_and_package_terms_are_preserved(): void
    {
        $plan = Plan::factory()->create();
        $theme = Theme::factory()->create();
        $this->actingAs(User::factory()->create())->post('/checkout', ['plan_id' => $plan->id, 'theme_id' => $theme->id, 'bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Hari Bahagia', 'slug' => 'sari-liber', 'date_undetermined' => '1', 'whatsapp' => '6281234567890', 'total' => 1])->assertRedirect();
        $order = Order::first();
        $this->assertSame(150000, $order->total);
        $this->assertSame('pending', $order->status);
        $plan->update(['price' => 999999, 'duration_years' => 5]);
        $this->assertSame(150000, $order->fresh()->plan_snapshot['price']);
        $this->assertSame(1, $order->plan_snapshot['duration_years']);
        $this->assertDatabaseHas('invitations', ['order_id' => $order->id, 'slug' => 'sari-liber', 'first_published_at' => null]);
    }

    public function test_other_customers_cannot_view_order_or_receipt(): void
    {
        $order = Order::factory()->create();
        $this->actingAs(User::factory()->create())->get('/orders/'.$order->reference)->assertNotFound();
        $this->get('/orders/'.$order->reference.'/receipt')->assertNotFound();
    }

    public function test_unsigned_notification_is_rejected(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = Order::factory()->create(['status' => 'pending']);
        $this->postJson('/payments/midtrans', ['order_id' => $order->reference, 'status_code' => '200', 'gross_amount' => '150000.00', 'signature_key' => 'wrong'])->assertForbidden();
        $this->assertSame('pending', $order->fresh()->status);
    }

    public function test_settlement_is_idempotent_and_old_notification_cannot_revert_it(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = Order::factory()->create(['status' => 'pending']);
        Invitation::factory()->create(['order_id' => $order->id, 'user_id' => $order->user_id]);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response(['order_id' => $order->reference, 'gross_amount' => '150000.00', 'payment_type' => 'qris', 'transaction_status' => 'settlement', 'transaction_id' => 'trx-1', 'fraud_status' => 'accept'])]);
        $payload = ['order_id' => $order->reference, 'status_code' => '200', 'gross_amount' => '150000.00', 'transaction_status' => 'settlement', 'signature_key' => hash('sha512', $order->reference.'200150000.00secret')];
        $this->postJson('/payments/midtrans', $payload)->assertOk();
        $paidAt = $order->fresh()->paid_at->toISOString();
        $this->postJson('/payments/midtrans', $payload)->assertOk();
        $payload['transaction_status'] = 'pending';
        $this->postJson('/payments/midtrans', $payload)->assertOk();
        $this->assertSame('paid', $order->fresh()->status);
        $this->assertSame($paidAt, $order->paid_at->toISOString());
        $this->assertDatabaseCount('invitations', 1);
    }

    public function test_qris_charge_is_not_duplicated(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = Order::factory()->create(['status' => 'pending']);
        Http::fake(['api.sandbox.midtrans.com/v2/charge' => Http::response(['status_code' => '201', 'transaction_id' => 'trx-1', 'actions' => [['name' => 'generate-qr-code', 'url' => 'https://api.sandbox.midtrans.com/v2/qris/example/qr-code']]])]);
        $this->actingAs($order->user)->post('/orders/'.$order->reference.'/pay')->assertRedirect();
        $this->post('/orders/'.$order->reference.'/pay')->assertRedirect();
        Http::assertSentCount(1);
        Http::assertSent(fn ($request) => $request['transaction_details']['gross_amount'] === 150000);
        $this->assertNotNull($order->fresh()->qr_url);
    }

    public function test_provider_amount_mismatch_does_not_activate_order(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        $order = Order::factory()->create(['status' => 'pending']);
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response(['order_id' => $order->reference, 'gross_amount' => '1.00', 'payment_type' => 'qris', 'transaction_status' => 'settlement'])]);
        $this->postJson('/payments/midtrans', ['order_id' => $order->reference, 'status_code' => '200', 'gross_amount' => '150000.00', 'signature_key' => hash('sha512', $order->reference.'200150000.00secret')])->assertUnprocessable();
        $this->assertSame('pending', $order->fresh()->status);
    }

    public function test_status_recovers_a_missing_qr_after_a_charge_response_is_lost(): void
    {
        config(['services.midtrans.server_key' => 'secret', 'services.midtrans.production' => false]);
        $order = Order::factory()->create(['status' => 'pending', 'qr_url' => null, 'transaction_id' => null]);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response([
            'order_id' => $order->reference, 'gross_amount' => '150000.00', 'payment_type' => 'qris',
            'transaction_status' => 'pending', 'transaction_id' => 'recovered-transaction',
        ])]);

        $this->actingAs($order->user)->post('/orders/'.$order->reference.'/sync')->assertRedirect();

        $this->assertSame('https://api.sandbox.midtrans.com/v2/qris/recovered-transaction/qr-code', $order->fresh()->qr_url);
        $this->assertSame('recovered-transaction', $order->fresh()->transaction_id);
        $this->post('/orders/'.$order->reference.'/pay')->assertRedirect();
        Http::assertSentCount(1);
    }

    public function test_status_uses_the_provider_qr_action_and_preserves_an_existing_qr(): void
    {
        config(['services.midtrans.server_key' => 'secret', 'services.midtrans.production' => false]);
        $order = Order::factory()->create(['status' => 'pending', 'qr_url' => null]);
        $qrUrl = 'https://api.sandbox.midtrans.com/v4/qris/provider-token/qr-code';
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response([
            'order_id' => $order->reference, 'gross_amount' => '150000.00', 'payment_type' => 'qris',
            'transaction_status' => 'pending', 'transaction_id' => 'recovered-transaction',
            'actions' => [['name' => 'generate-qr-code', 'url' => $qrUrl]],
        ])]);

        $this->actingAs($order->user)->post('/orders/'.$order->reference.'/sync')->assertRedirect();
        $this->assertSame($qrUrl, $order->fresh()->qr_url);
        $order->update(['qr_url' => 'https://api.sandbox.midtrans.com/v2/qris/original/qr-code']);
        $this->post('/orders/'.$order->reference.'/sync')->assertRedirect();
        $this->assertSame('https://api.sandbox.midtrans.com/v2/qris/original/qr-code', $order->fresh()->qr_url);
    }

    public function test_status_does_not_store_an_untrusted_qr_action(): void
    {
        config(['services.midtrans.server_key' => 'secret', 'services.midtrans.production' => false]);
        $order = Order::factory()->create(['status' => 'pending', 'qr_url' => null]);
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response([
            'order_id' => $order->reference, 'gross_amount' => '150000.00', 'payment_type' => 'qris',
            'transaction_status' => 'pending',
            'actions' => [['name' => 'generate-qr-code', 'url' => 'https://api.sandbox.midtrans.com.attacker.test/qr-code']],
        ])]);

        $this->actingAs($order->user)->post('/orders/'.$order->reference.'/sync')->assertRedirect();
        $this->assertNull($order->fresh()->qr_url);
    }
}
