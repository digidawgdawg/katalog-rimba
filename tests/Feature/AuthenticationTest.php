<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\Transport\TransportInterface;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    private function googleState(): string
    {
        config(['services.google.client_id' => 'test', 'services.google.client_secret' => 'test']);
        $this->get(route('google.redirect'))->assertRedirect();

        return session('google_state');
    }

    public function test_login_rejects_an_array_email_without_a_server_error(): void
    {
        $this->post('/login', ['email' => ['invalid'], 'password' => 'password'])->assertSessionHasErrors('email');
        $this->assertGuest('web');
    }

    public function test_registration_rejects_an_array_email_without_creating_an_account(): void
    {
        Notification::fake();
        $this->post('/register', ['name' => 'Sari', 'email' => ['invalid'], 'password' => 'MyStrongPassword123', 'password_confirmation' => 'MyStrongPassword123'])->assertSessionHasErrors('email');
        $this->assertDatabaseCount('users', 0);
        Notification::assertNothingSent();
    }

    public function test_registration_hashes_password_and_cannot_grant_admin(): void
    {
        Notification::fake();
        $this->post('/register', ['name' => 'Sari', 'email' => 'sari@example.com', 'password' => 'MyStrongPassword123', 'password_confirmation' => 'MyStrongPassword123', 'is_admin' => true])->assertRedirect('/login');
        $user = User::first();
        $this->assertGuest('web');
        $this->assertTrue(Hash::check('MyStrongPassword123', $user->password));
        $this->assertFalse($user->is_admin);
        $this->assertNull($user->email_verified_at);
    }

    public function test_registration_preserves_credentials_and_privacy_when_verification_delivery_fails(): void
    {
        Exceptions::fake();
        $exception = new TransportException('Private SMTP connection failure');
        $transport = $this->mock(TransportInterface::class);
        $transport->shouldReceive('send')->once()->andThrow($exception);
        Mail::mailer()->setSymfonyTransport($transport);

        $this->post('/register', ['name' => 'Sari', 'email' => 'sari@example.com', 'password' => 'MyStrongPassword123', 'password_confirmation' => 'MyStrongPassword123'])
            ->assertRedirect('/login')->assertSessionHasNoErrors()->assertSessionHas('status');

        $user = User::sole();
        $this->assertGuest('web');
        $this->assertFalse($user->hasVerifiedEmail());
        $this->assertTrue(Hash::check('MyStrongPassword123', $user->password));
        Exceptions::assertReported(fn (TransportException $reported): bool => $reported === $exception);
        $this->get('/login')->assertOk()->assertDontSee('Private SMTP connection failure');
        $this->post('/login', ['email' => $user->email, 'password' => 'MyStrongPassword123'])->assertRedirect('/dashboard');
        $this->assertAuthenticatedAs($user, 'web');
        $this->get('/email/verify')->assertOk()->assertDontSee('Private SMTP connection failure');
    }

    public function test_login_returns_to_intended_page(): void
    {
        $user = User::factory()->create();
        $this->withSession(['url.intended' => url('/katalog')])->post('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect('/katalog');
        $this->assertAuthenticatedAs($user);
    }

    public function test_wrong_password_keeps_user_signed_out(): void
    {
        $user = User::factory()->create();
        $this->post('/login', ['email' => $user->email, 'password' => 'wrong'])->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->withCookie(config('session.cookie'), session()->getId())->get('/login')->assertOk()
            ->assertSee('id="email-error"', false)->assertSee('aria-invalid="true"', false)
            ->assertSee('aria-describedby="email-error"', false)->assertSee('Email atau kata sandi tidak sesuai.');
    }

    public function test_google_callback_rejects_invalid_state_before_network_call(): void
    {
        config(['services.google.enabled' => true]);
        Http::preventStrayRequests();
        $this->googleState();
        $this->get('/auth/google/callback?state=wrong&code=code')->assertRedirect('/login')->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_google_does_not_silently_merge_an_existing_email_account(): void
    {
        config(['services.google.enabled' => true]);
        config(['services.google.client_id' => 'test', 'services.google.client_secret' => 'test']);
        User::factory()->create(['email' => 'sari@example.com']);
        Http::fake(['oauth2.googleapis.com/token' => Http::response(['access_token' => 'example']), 'openidconnect.googleapis.com/v1/userinfo' => Http::response(['sub' => '1234', 'email' => 'sari@example.com', 'email_verified' => true, 'name' => 'Sari'])]);
        $this->get(route('google.callback', ['state' => $this->googleState(), 'code' => 'code']))->assertRedirect('/login')->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->assertNull(User::first()->google_id);
    }

    public function test_google_creates_verified_customer(): void
    {
        config(['services.google.enabled' => true]);
        config(['services.google.client_id' => 'test', 'services.google.client_secret' => 'test']);
        Http::fake(['oauth2.googleapis.com/token' => Http::response(['access_token' => 'example']), 'openidconnect.googleapis.com/v1/userinfo' => Http::response(['sub' => '1234', 'email' => 'new@example.com', 'email_verified' => true, 'name' => 'Sari'])]);
        $this->get(route('google.callback', ['state' => $this->googleState(), 'code' => 'code']))->assertRedirect('/dashboard');
        $this->assertAuthenticated();
        $this->assertNotNull(User::first()->email_verified_at);
        $this->assertFalse(User::first()->is_admin);
    }

    public function test_logout_ends_the_session(): void
    {
        $this->actingAs(User::factory()->create())->post('/logout')->assertRedirect('/');
        $this->assertGuest();
    }

    public function test_google_customer_login_does_not_sign_in_an_admin_account(): void
    {
        config(['services.google.enabled' => true]);
        config(['services.google.client_id' => 'test', 'services.google.client_secret' => 'test']);
        User::factory()->create(['is_admin' => true, 'google_id' => 'admin-google-id']);
        Http::fake([
            'oauth2.googleapis.com/token' => Http::response(['access_token' => 'example']),
            'openidconnect.googleapis.com/v1/userinfo' => Http::response(['sub' => 'admin-google-id', 'email' => 'admin@example.com', 'email_verified' => true]),
        ]);
        $this->get(route('google.callback', ['state' => $this->googleState(), 'code' => 'code']))->assertRedirect('/login')->assertSessionHasErrors('email');
        $this->assertGuest('web');
        $this->assertGuest('admin');
    }
}
