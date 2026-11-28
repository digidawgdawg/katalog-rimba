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

class PaymentPauseTest extends TestCase
{
    use RefreshDatabase;

    public function test_disabling_payments_cannot_bypass_paid_access_in_production(): void
    {
        config(['rimba.payments_enabled' => false, 'rimba.payments_demo' => false]);
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $invitation->order->update(['status' => 'preview', 'paid_at' => null]);
        $this->app['env'] = 'production';

        $this->actingAs($invitation->user, 'web')->get('/invitations/'.$invitation->id.'/edit')->assertForbidden();
        $this->get('/u/'.$invitation->slug)->assertNotFound();
        $this->get('/orders/'.$invitation->order->reference.'/receipt')->assertForbidden();
    }

    public function test_checkout_goes_to_dashboard_and_unlocks_editor_without_faking_payment(): void
    {
        config(['rimba.payments_enabled' => false]);
        Http::preventStrayRequests();
        $plan = Plan::factory()->create();
        $theme = Theme::factory()->create();
        $user = User::factory()->create();
        $this->get('/')->assertOk()->assertDontSee('QRIS');
        $this->actingAs($user)->get('/checkout')->assertOk()->assertSee('Lanjutkan ke Dashboard')->assertDontSee('QRIS')->assertDontSee('Lanjutkan ke Pembayaran');
        $this->post('/checkout', ['plan_id' => $plan->id, 'theme_id' => $theme->id, 'bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Hari Bahagia', 'slug' => 'sari-liber', 'date_undetermined' => '1', 'whatsapp' => '6281234567890'])->assertRedirect('/dashboard');
        $order = Order::first();
        $this->assertSame('preview', $order->status);
        $this->assertFalse($order->isPaid());
        $this->assertNull($order->paid_at);
        $this->assertNull($order->transaction_id);
        $this->get('/dashboard')->assertOk()->assertSee('Lanjutkan pengisian')
            ->assertSee('href="'.route('invitations.edit', $order->invitation).'#event"', false)
            ->assertDontSee('Lihat Pembayaran')->assertDontSee('>Struk<', false);
        $this->get('/invitations/'.$order->invitation->id.'/edit')->assertOk();
        $this->get('/orders/'.$order->reference.'/receipt')->assertForbidden();
        $invitation = $order->invitation;
        $changes = ['bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Perayaan Sari dan Liber', 'venue' => 'Taman Rimba', 'theme_id' => $theme->id];
        $this->from('/invitations/'.$invitation->id.'/edit')->put('/invitations/'.$invitation->id, $changes)
            ->assertRedirect('/invitations/'.$invitation->id.'/edit')->assertSessionHasNoErrors();
        $this->assertSame('Perayaan Sari dan Liber', $invitation->fresh()->details['title']);
        $this->assertSame('Taman Rimba', $invitation->fresh()->details['venue']);
        $this->post('/logout')->assertRedirect('/');
        $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect('/dashboard');
        $this->get('/dashboard')->assertOk()->assertSee('Perayaan Sari dan Liber')->assertSee('Lanjutkan pengisian')
            ->assertSee('href="'.route('invitations.edit', $invitation).'#event"', false);
        $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Taman Rimba');
        $this->post('/logout')->assertRedirect('/');
        $this->actingAs(User::factory()->create(), 'web')->get('/dashboard')->assertOk()->assertDontSee('Perayaan Sari dan Liber');
        $this->put('/invitations/'.$invitation->id, array_replace($changes, ['title' => 'Perubahan tanpa izin']))->assertNotFound();
        $this->assertSame('Perayaan Sari dan Liber', $invitation->fresh()->details['title']);
        Http::assertNothingSent();
    }

    public function test_existing_pending_order_can_be_edited_while_payments_are_paused(): void
    {
        config(['rimba.payments_enabled' => false]);
        $invitation = Invitation::factory()->create();
        $invitation->order->update(['status' => 'pending', 'paid_at' => null]);
        $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/edit')->assertOk();
        $this->get('/orders/'.$invitation->order->reference)->assertRedirect('/dashboard');
        $this->assertSame('pending', $invitation->order->fresh()->status);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/edit')->assertNotFound();
    }

    public function test_payment_endpoints_cannot_charge_during_pause(): void
    {
        config(['rimba.payments_enabled' => false, 'services.midtrans.server_key' => 'secret']);
        Http::preventStrayRequests();
        $order = Order::factory()->create(['status' => 'pending']);
        $this->actingAs($order->user)->post('/orders/'.$order->reference.'/pay')->assertNotFound();
        $this->post('/orders/'.$order->reference.'/sync')->assertNotFound();
        Http::assertNothingSent();
    }

    public function test_reenabling_payments_restores_payment_requirement(): void
    {
        config(['rimba.payments_enabled' => false]);
        $invitation = Invitation::factory()->create();
        $invitation->order->update(['status' => 'preview', 'paid_at' => null]);
        $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $this->get('/u/'.$invitation->slug)->assertOk();
        config(['rimba.payments_enabled' => true]);
        $this->get('/invitations/'.$invitation->id.'/edit')->assertForbidden();
        $this->get('/u/'.$invitation->slug)->assertNotFound();
        $this->assertFalse($invitation->order->fresh()->isPaid());
    }

    public function test_preview_order_can_continue_payment_if_payments_are_enabled_again(): void
    {
        config(['rimba.payments_enabled' => true, 'services.midtrans.server_key' => 'secret']);
        $invitation = Invitation::factory()->create();
        $order = $invitation->order;
        $order->update(['status' => 'preview', 'paid_at' => null]);
        Http::fake(['api.sandbox.midtrans.com/v2/charge' => Http::response(['status_code' => '201', 'transaction_id' => 'preview-trx', 'actions' => [['name' => 'generate-qr-code', 'url' => 'https://api.sandbox.midtrans.com/v2/qris/example/qr-code']]])]);
        $this->actingAs($invitation->user)->post('/orders/'.$order->reference.'/pay')->assertRedirect();
        $this->assertSame('pending', $order->fresh()->status);
        $this->assertNull($order->paid_at);
        $this->assertSame($invitation->id, $order->invitation->id);
        $this->assertFalse($order->isPaid());
    }
}
