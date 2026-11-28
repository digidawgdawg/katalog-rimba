<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CustomerRegistrationPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_uses_the_customer_shell_with_the_required_fields_and_password_guidance(): void
    {
        config(['services.google.enabled' => true, 'services.google.client_id' => 'test', 'services.google.client_secret' => 'test']);
        $response = $this->get('/register')->assertOk()->assertSee('Buat Akun Rimba')
            ->assertSee('Mulai merangkai undangan Anda.')->assertSee('customer-auth-body')->assertDontSee('Kembali ke Katalog')
            ->assertSee('action="'.route('register.store').'"', false)->assertSee('data-submit-once', false)
            ->assertSee('data-pending-label="Membuat akun…"', false)
            ->assertSee('Minimal 10 karakter, mengandung huruf dan angka.')
            ->assertSee('Sudah punya akun? Masuk')->assertDontSee('Lupa kata sandi?')
            ->assertDontSee('YOUR STORY STARTS HERE')->assertSee('Lanjutkan dengan Google')
            ->assertDontSee('id="main-nav"', false)->assertDontSee('class="site-footer', false);

        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(4, $xpath->query('//form//input[@required]')->length);
        $this->assertSame(1, $xpath->query('//input[@name="name" and @autocomplete="name"]')->length);
        $this->assertSame(2, $xpath->query('//input[@type="password" and @autocomplete="new-password"]')->length);
        $this->assertSame(1, $xpath->query('//input[@name="password" and @aria-describedby="password-help" and @minlength="10"]')->length);
        $this->assertSame(1, $xpath->query('//button[@type="button" and @aria-controls="customer-password-confirmation" and @hidden]')->length);
    }

    public function test_failed_registration_keeps_name_and_email_and_shows_password_errors_only_once(): void
    {
        $this->from('/register')->post('/register', [
            'name' => 'Sari', 'email' => 'sari@example.test', 'password' => 'TestingPassword123', 'password_confirmation' => 'DifferentPassword123',
        ])->assertRedirect('/register')->assertSessionHasErrors('password');
        $message = session('errors')->first('password');

        $response = $this->withCookie(config('session.cookie'), session()->getId())->get('/register')->assertOk()
            ->assertSee('value="Sari"', false)->assertSee('value="sari@example.test"', false)
            ->assertSee('aria-describedby="password-help password-error"', false)
            ->assertDontSee('TestingPassword123')->assertDontSee('DifferentPassword123')->assertDontSee('notification-stack');
        $this->assertSame(1, substr_count($response->getContent(), e($message)));
        $this->assertDatabaseCount('users', 0);
        $this->assertGuest('web');
    }

    public function test_english_registration_language_links_remain_on_the_registration_page(): void
    {
        $this->get('/register?lang=en')->assertOk()->assertSee('Create Your Rimba Account')
            ->assertSee('Start creating your invitation.')->assertSee('Show password confirmation')
            ->assertSee('data-pending-label="Creating account…"', false)
            ->assertSee(route('register', ['lang' => 'id']))->assertSee(route('register', ['lang' => 'en']));
    }

    public function test_successful_registration_still_sends_verification_and_creates_only_a_customer(): void
    {
        Notification::fake();

        $this->post('/register', [
            'name' => 'Sari', 'email' => 'sari@example.test', 'password' => 'TestingPassword123', 'password_confirmation' => 'TestingPassword123', 'is_admin' => true,
        ])->assertRedirect('/login');

        $user = User::sole();
        $this->assertGuest('web');
        $this->assertGuest('admin');
        $this->assertFalse($user->is_admin);
        $this->assertNull($user->email_verified_at);
        Notification::assertSentTo($user, VerifyEmail::class);
    }
}
