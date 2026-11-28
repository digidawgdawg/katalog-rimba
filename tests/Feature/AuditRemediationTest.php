<?php

namespace Tests\Feature;

use App\Auth\BetterAuthService;
use App\Auth\BetterAuthStore;
use App\Models\Order;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Mockery;
use PDOException;
use Tests\TestCase;

class AuditRemediationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_has_the_same_public_response_for_new_customer_and_existing_customer_or_admin(): void
    {
        Notification::fake();
        $existing = User::factory()->create(['email' => 'existing@example.test']);
        $admin = User::factory()->create(['email' => 'admin@example.test', 'is_admin' => true]);
        $original = $existing->fresh()->getAttributes();
        $responses = [];
        foreach (['existing@example.test', 'admin@example.test', 'new@example.test'] as $email) {
            $response = $this->post('/register', [
                'name' => 'Changed Name', 'email' => $email, 'password' => 'StrongPassword123', 'password_confirmation' => 'StrongPassword123',
            ])->assertRedirect('/login')->assertSessionHasNoErrors()->assertSessionHas('status');
            $responses[] = [session('status'), $response->headers->get('Location')];
            $response->assertCookieMissing(config('better_auth.cookie'));
            $this->assertGuest('web');
            $this->assertGuest('admin');
        }
        $this->assertSame($responses[0], $responses[1]);
        $this->assertSame($responses[0], $responses[2]);
        $this->assertSame($original, $existing->fresh()->getAttributes());
        $this->assertTrue($admin->fresh()->is_admin);
        $new = User::where('email', 'new@example.test')->sole();
        $this->assertTrue(Hash::check('StrongPassword123', $new->password));
        Notification::assertSentTo($new, VerifyEmail::class);
        Notification::assertNotSentTo($existing, VerifyEmail::class);
        Notification::assertNotSentTo($admin, VerifyEmail::class);
        $this->assertDatabaseCount('users', 3);
    }

    public function test_admin_login_attempts_for_the_same_account_are_limited_across_ip_addresses(): void
    {
        for ($attempt = 1; $attempt <= 10; $attempt++) {
            $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.'.$attempt])
                ->post('/admin/login', ['email' => 'OWNER@example.test', 'password' => 'invalid'])
                ->assertSessionHasErrors('email');
        }
        $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.11'])
            ->post('/admin/login', ['email' => 'owner@example.test', 'password' => 'invalid'])->assertTooManyRequests();
        $this->assertGuest('admin');
        Auth::forgetGuards();
    }

    public function test_registration_rolls_back_and_keeps_the_generic_response_when_signup_ticket_cleanup_fails(): void
    {
        Notification::fake();
        $store = Mockery::mock(BetterAuthStore::class);
        $store->shouldReceive('revoke')->once()->with('private-ticket')->andThrow(new PDOException('Private SQLite failure'));
        $service = Mockery::mock(BetterAuthService::class, [$store])->makePartial();
        $service->shouldReceive('authenticate')->once()->andReturn('private-ticket');
        $this->app->instance(BetterAuthService::class, $service);

        $this->post('/register', ['name' => 'Customer', 'email' => 'cleanup@example.test', 'password' => 'StrongPassword123', 'password_confirmation' => 'StrongPassword123'])
            ->assertRedirect('/login')->assertSessionHasNoErrors()->assertSessionHas('status');
        $this->assertGuest('web');
        $this->assertDatabaseCount('users', 0);
        Notification::assertNothingSent();
    }

    public function test_webhook_uses_its_own_secret_and_still_checks_the_authoritative_status(): void
    {
        config(['services.midtrans.server_key' => 'api-secret', 'services.midtrans.signature_secret_key' => 'notification-secret']);
        $order = Order::factory()->create(['status' => 'pending', 'payment_type' => 'bank_transfer', 'payment_bank' => 'bca', 'total' => 150000]);
        Http::preventStrayRequests();
        Http::fake(['api.sandbox.midtrans.com/v2/'.$order->reference.'/status' => Http::response([
            'order_id' => $order->reference, 'gross_amount' => '150000.00', 'payment_type' => 'bank_transfer',
            'transaction_status' => 'pending', 'transaction_id' => 'transfer-audit', 'fraud_status' => 'accept',
            'va_numbers' => [['bank' => 'bca', 'va_number' => '1234567890123456']],
        ])]);
        $data = ['order_id' => $order->reference, 'status_code' => '200', 'gross_amount' => '150000.00'];
        $signature = $order->reference.'200150000.00';
        $this->postJson(route('payments.midtrans'), $data + ['signature_key' => hash('sha512', $signature.'api-secret')])->assertForbidden();
        Http::assertNothingSent();
        $this->postJson(route('payments.midtrans'), $data + ['signature_key' => hash('sha512', $signature.'notification-secret'), 'transaction_status' => 'settlement'])->assertOk();
        $this->assertSame('pending', $order->fresh()->status);
        Http::assertSentCount(1);
        Http::assertSent(fn ($request) => $request->hasHeader('Authorization', 'Basic '.base64_encode('api-secret:')));
    }

    public function test_missing_webhook_secret_fails_closed_when_legacy_mode_is_disabled(): void
    {
        config(['services.midtrans.server_key' => 'api-secret', 'services.midtrans.signature_secret_key' => null, 'services.midtrans.allow_legacy_signature' => false]);
        Http::preventStrayRequests();
        $data = ['order_id' => 'unknown', 'status_code' => '200', 'gross_amount' => '150000.00'];
        $this->postJson(route('payments.midtrans'), $data + ['signature_key' => hash('sha512', 'unknown200150000.00api-secret')])->assertForbidden();
        Http::assertNothingSent();
    }
}
