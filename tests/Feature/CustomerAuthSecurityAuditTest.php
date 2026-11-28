<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\Transport\TransportInterface;
use Tests\TestCase;

class CustomerAuthSecurityAuditTest extends TestCase
{
    use RefreshDatabase;

    public function test_changing_ip_addresses_cannot_bypass_the_customer_account_limit(): void
    {
        for ($attempt = 1; $attempt <= 10; $attempt++) {
            $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.'.$attempt])->post('/login', ['email' => 'customer@example.test', 'password' => 'incorrect'])
                ->assertSessionHasErrors('email');
        }
        $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.100'])->post('/login', ['email' => ' CUSTOMER@example.test ', 'password' => 'incorrect'])->assertTooManyRequests();
        $this->assertGuest('web');
    }

    public function test_customer_provider_rejects_admin_credentials_ids_and_remember_tokens(): void
    {
        $admin = User::factory()->create(['is_admin' => true, 'remember_token' => 'fixture-admin-remember']);
        $provider = Auth::guard('web')->getProvider();
        $this->assertNull($provider->retrieveByCredentials(['email' => $admin->email, 'password' => 'password']));
        $this->assertNull($provider->retrieveById($admin->id));
        $this->assertNull($provider->retrieveByToken($admin->id, $admin->remember_token));
        $customer = User::factory()->create();
        $this->assertSame($customer->id, $provider->retrieveById($customer->id)->id);
    }

    public function test_customer_password_recovery_does_not_send_admin_reset_links(): void
    {
        Notification::fake();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->post('/forgot-password', ['email' => $admin->email])->assertRedirect()->assertSessionHas('status', 'Jika email terdaftar, tautan pemulihan akan dikirim ke alamat tersebut.');
        Notification::assertNothingSent();
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $admin->email]);
    }

    public function test_even_a_valid_admin_token_cannot_be_used_on_customer_password_reset(): void
    {
        Notification::fake();
        $admin = User::factory()->create(['is_admin' => true]);
        $token = Password::broker('users')->createToken($admin);
        $before = $admin->password;
        $this->post('/reset-password', ['email' => $admin->email, 'token' => $token, 'password' => 'ReplacementPassword123', 'password_confirmation' => 'ReplacementPassword123'])
            ->assertSessionHasErrors('email');
        $this->assertSame($before, $admin->fresh()->password);
        Notification::assertNothingSent();
    }

    public function test_email_delivery_failure_returns_the_same_generic_recovery_response(): void
    {
        $customer = User::factory()->create();
        $transport = $this->mock(TransportInterface::class);
        $transport->shouldReceive('send')->once()->andThrow(new TransportException('PRIVATE-mail-server-details'));
        Mail::mailer()->setSymfonyTransport($transport);
        $this->from('/forgot-password')->post('/forgot-password', ['email' => $customer->email])->assertRedirect('/forgot-password')
            ->assertSessionHas('status', 'Jika email terdaftar, tautan pemulihan akan dikirim ke alamat tersebut.')->assertDontSee('PRIVATE-mail-server-details');
    }

    public function test_reset_normalizes_email_in_the_same_way_as_registration_and_login(): void
    {
        Notification::fake();
        $customer = User::factory()->create(['email' => 'customer@example.test']);
        $token = Password::broker()->createToken($customer);
        $this->post('/reset-password', ['email' => ' CUSTOMER@EXAMPLE.TEST ', 'token' => $token, 'password' => 'ReplacementPassword123', 'password_confirmation' => 'ReplacementPassword123'])
            ->assertRedirect('/login');
        $this->assertTrue(Hash::check('ReplacementPassword123', $customer->fresh()->password));
    }

    public function test_new_bcrypt_passwords_reject_null_bytes_and_lengths_that_would_be_truncated(): void
    {
        Notification::fake();
        foreach ([str_repeat('a', 72).'1', str_repeat('é', 36).'A1', 'ValidPassword'.chr(0).'123'] as $index => $password) {
            $this->post('/register', ['name' => 'Customer', 'email' => 'new'.$index.'@example.test', 'password' => $password, 'password_confirmation' => $password])
                ->assertSessionHasErrors('password');
            $this->assertGuest('web');
        }
        $this->assertDatabaseCount('users', 0);
    }

    public function test_reset_also_rejects_an_oversized_new_bcrypt_password_without_changing_the_hash(): void
    {
        Notification::fake();
        $customer = User::factory()->create();
        $token = Password::broker()->createToken($customer);
        $hash = $customer->password;
        $password = str_repeat('é', 36).'A1';
        $this->post('/reset-password', ['email' => $customer->email, 'token' => $token, 'password' => $password, 'password_confirmation' => $password])->assertSessionHasErrors('password');
        $this->assertSame($hash, $customer->fresh()->password);
    }

    public function test_oversized_login_password_is_rejected_before_authentication(): void
    {
        $this->post('/login', ['email' => 'customer@example.test', 'password' => str_repeat('a', 4097)])->assertSessionHasErrors('password');
        $this->assertGuest('web');
    }

    public function test_logout_rotates_csrf_without_destroying_the_separate_admin_session(): void
    {
        $customer = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->post('/login', ['email' => $customer->email, 'password' => 'password'])->assertRedirect('/dashboard');
        $this->completeAdminLogin($admin);
        $before = session()->token();
        $this->post('/logout')->assertRedirect('/');
        $this->assertNotSame($before, session()->token());
        Auth::forgetGuards();
        $this->get('/admin')->assertOk();
        $this->assertGuest('web');
        $this->assertAuthenticatedAs($admin, 'admin');
    }

    public function test_remember_me_cookie_has_a_bounded_thirty_day_lifetime(): void
    {
        $customer = User::factory()->create();
        $response = $this->post('/login', ['email' => $customer->email, 'password' => 'password', 'remember' => '1'])->assertRedirect('/dashboard');
        $cookie = $response->getCookie(Auth::guard('web')->getRecallerName(), false);
        $this->assertNotNull($cookie);
        $this->assertLessThanOrEqual(now()->addDays(30)->addMinute()->timestamp, $cookie->getExpiresTime());
        $this->assertGreaterThan(now()->addDays(29)->timestamp, $cookie->getExpiresTime());
        $this->assertTrue($cookie->isHttpOnly());
        $this->assertSame('lax', $cookie->getSameSite());
    }

    public function test_password_reset_token_is_not_flashed_into_old_input(): void
    {
        $this->post('/reset-password', ['email' => 'customer@example.test', 'token' => 'private-reset-token-fixture', 'password' => 'short', 'password_confirmation' => 'short'])
            ->assertSessionHasErrors('password')->assertSessionMissing('_old_input.token')->assertSessionMissing('_old_input.password');
    }

    public function test_reset_page_never_sends_the_token_url_in_referrer_headers(): void
    {
        $response = $this->get('/reset-password/private-reset-token-fixture?email=customer%40example.test')->assertOk()->assertHeader('Referrer-Policy', 'no-referrer');
        $this->assertTrue($response->headers->hasCacheControlDirective('no-store'));
    }

    public function test_every_customer_auth_post_still_requires_csrf_outside_the_test_bypass(): void
    {
        $this->app['env'] = 'local';
        foreach (['login', 'register', 'forgot-password', 'reset-password', 'logout'] as $path) {
            $this->post('/'.$path, ['email' => 'customer@example.test', 'password' => 'WrongPassword123'])->assertStatus(419);
        }
    }

    public function test_a_valid_multibyte_password_at_the_bcrypt_boundary_can_register_and_login(): void
    {
        Notification::fake();
        $password = str_repeat('é', 35).'A1';
        $this->post('/register', ['name' => 'Customer', 'email' => 'boundary@example.test', 'password' => $password, 'password_confirmation' => $password])->assertRedirect('/login');
        $this->assertGuest('web');
        $this->post('/login', ['email' => 'boundary@example.test', 'password' => $password])->assertRedirect('/dashboard');
        $this->assertAuthenticated('web');
    }

    public function test_existing_legacy_bcrypt_passwords_can_still_sign_in(): void
    {
        $prefix = str_repeat('a', 71).'1';
        $customer = User::factory()->create(['password' => Hash::make($prefix)]);
        $this->post('/login', ['email' => $customer->email, 'password' => $prefix.'legacy-suffix'])->assertRedirect('/dashboard');
        $this->assertAuthenticatedAs($customer, 'web');
    }

    public function test_security_audit_events_never_include_email_password_or_reset_tokens(): void
    {
        Notification::fake();
        $customer = User::factory()->create();
        Log::spy();
        $this->post('/login', ['email' => $customer->email, 'password' => 'password'])->assertRedirect('/dashboard');
        $this->post('/logout')->assertRedirect('/');
        $token = Password::broker()->createToken($customer);
        $this->post('/reset-password', ['email' => $customer->email, 'token' => $token, 'password' => 'ReplacementPassword123', 'password_confirmation' => 'ReplacementPassword123'])->assertRedirect('/login');
        Log::shouldHaveReceived('notice')->with('rimba.auth.login_succeeded', ['guard' => 'web', 'user_id' => $customer->id])->once();
        Log::shouldHaveReceived('notice')->with('rimba.auth.logged_out', ['guard' => 'web', 'user_id' => $customer->id])->once();
        Log::shouldHaveReceived('notice')->with('rimba.auth.password_reset', ['user_id' => $customer->id])->once();
    }
}
