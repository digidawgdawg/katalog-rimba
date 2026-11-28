<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class WebsiteStatePagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_not_found_is_branded_without_querying_settings_and_json_stays_json(): void
    {
        config(['app.debug' => false]);
        $queries = [];
        DB::listen(function ($query) use (&$queries): void {
            $queries[] = $query->sql;
        });
        $response = $this->get('/halaman-rimba-tidak-ada')->assertNotFound()
            ->assertSee('Halaman belum ditemukan.')->assertSee('data-error-code="404"', false)
            ->assertSee('state-missing.webp')->assertDontSee('data-site-loading')
            ->assertSee('href="'.route('catalog').'"', false)->assertDontSee('href="/catalog"', false);
        $this->assertSame([], $queries, 'Error rendering must not need database-backed site settings.');
        $this->get(route('catalog'))->assertOk();
        $this->getJson('/halaman-rimba-tidak-ada')->assertNotFound()->assertJsonStructure(['message'])->assertDontSee('<!DOCTYPE');
        $this->fixture('404', $response->getContent());
    }

    public function test_server_error_is_safe_and_post_recovery_never_resubmits_payment(): void
    {
        config(['app.debug' => false]);
        Route::match(['get', 'post'], '/__state-server-test', fn () => throw new \RuntimeException('PRIVATE-provider-token-test'));
        $response = $this->get('/__state-server-test')->assertStatus(500)->assertSee('Ada jeda dalam perjalanan.')->assertSee('state-server.webp')
            ->assertDontSee('PRIVATE-provider-token-test')->assertDontSee('Stack trace')
            ->assertSee('href="'.route('catalog').'"', false)->assertDontSee('href="/catalog"', false);
        $this->fixture('500', $response->getContent());
        $postResponse = $this->post('/__state-server-test')->assertStatus(500)->assertSee('Periksa dashboard')->assertDontSee('Coba muat ulang')->assertDontSee('<form', false);
        $this->fixture('500-post', $postResponse->getContent());
        $this->getJson('/__state-server-test')->assertStatus(500)->assertJson(['message' => 'Server Error'])->assertDontSee('<!DOCTYPE');
    }

    public function test_payment_art_tracks_real_status_and_global_loading_is_available(): void
    {
        config(['rimba.transfer_account' => ['bank_name' => 'Bank Pengujian', 'account_number' => '001234567890', 'account_holder' => 'Rimba Pengujian', 'instructions' => '']]);
        foreach (['pending', 'awaiting_confirmation', 'payment_rejected', 'failed', 'expired'] as $status) {
            $order = Order::factory()->create(['status' => $status, 'paid_at' => null, 'payment_type' => 'manual_transfer']);
            $response = $this->actingAs($order->user, 'web')->get(route('orders.show', $order->reference))->assertOk()
                ->assertSee('data-payment-art', false)->assertSee('data-state="'.$status.'"', false)
                ->assertSee('state-payment.webp')->assertSee('data-site-loading', false)->assertSee('site-states.js');
            if ($status === 'payment_rejected') {
                $response->assertSee('jangan membayar ulang');
            }
            if (in_array($status, ['pending', 'payment_rejected'], true)) {
                $response->assertSee('data-submit-once', false);
            }
            $this->fixture('payment-'.$status, $response->getContent());
        }
    }

    public function test_paid_dashboard_only_shows_success_after_server_verified_payment(): void
    {
        $invitation = Invitation::factory()->create();
        $response = $this->actingAs($invitation->user, 'web')->get(route('dashboard', ['payment' => 'confirmed']))->assertOk()
            ->assertSee('data-payment-success', false)->assertSee('Pembayaran berhasil.');
        $this->fixture('payment-paid', $response->getContent());
        $invitation->order->update(['status' => 'pending', 'paid_at' => null]);
        $this->get(route('dashboard', ['payment' => 'confirmed']))->assertOk()->assertDontSee('data-payment-success', false);
    }

    private function fixture(string $name, string $html): void
    {
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('framework/testing/website-states/'.$name.'.html'), $html);
        }
    }
}
