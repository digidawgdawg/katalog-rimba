<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Vite;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class GoogleLoginTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.google.enabled' => true, 'services.google.client_id' => 'example.apps.googleusercontent.com', 'services.google.client_secret' => 'test-client-secret']);
        Http::preventStrayRequests();
    }

    private function start(): array
    {
        $response = $this->get(route('google.redirect'))->assertRedirect();
        parse_str(parse_url($response->headers->get('Location'), PHP_URL_QUERY), $parameters);

        return $parameters;
    }

    private function provider(array $profile = []): void
    {
        Http::fake([
            'oauth2.googleapis.com/token' => Http::response(['access_token' => 'test-access-token']),
            'openidconnect.googleapis.com/v1/userinfo' => Http::response(array_replace(['sub' => 'google-customer-123', 'email' => 'sari@example.test', 'email_verified' => true, 'name' => 'Sari'], $profile)),
        ]);
    }

    public function test_configured_google_is_available_on_customer_forms_in_both_languages_but_not_admin(): void
    {
        if (getenv('RIMBA_GOOGLE_LOGIN_FIXTURES') === '1') {
            Vite::useHotFile(storage_path('framework/testing/google-login-no-dev.hot'));
        }
        foreach (['login', 'register'] as $page) {
            foreach (['id' => 'Lanjutkan dengan Google', 'en' => 'Continue with Google'] as $language => $label) {
                $response = $this->get('/'.$page.'?lang='.$language)->assertOk()->assertSee($label)
                    ->assertSee('data-google-login', false)->assertSee(route('google.redirect'))
                    ->assertSee('assets/google-auth.css', false)
                    ->assertDontSee('test-client-secret')->assertSee('name="password"', false);
                $this->assertStringContainsString('https://developers.google.com', $response->headers->get('Content-Security-Policy'));
                if (getenv('RIMBA_GOOGLE_LOGIN_FIXTURES') === '1') {
                    File::ensureDirectoryExists(storage_path('framework/testing/google-login'));
                    File::put(storage_path('framework/testing/google-login/'.$page.'-'.$language.'.html'), $response->getContent());
                    File::put(storage_path('framework/testing/google-login/'.$page.'-'.$language.'-headers.json'), json_encode(['Content-Security-Policy' => $response->headers->get('Content-Security-Policy')]));
                }
            }
        }
        $this->get('/admin/login')->assertOk()->assertDontSee('data-google-login', false);
    }

    public function test_missing_credentials_show_an_unavailable_google_option_and_preserve_password_login(): void
    {
        config(['services.google.client_secret' => '']);
        foreach (['login', 'register'] as $page) {
            foreach (['id' => 'Google belum tersedia. Silakan gunakan email.', 'en' => 'Google is not available yet. Please use email.'] as $language => $message) {
                $this->get('/'.$page.'?lang='.$language)->assertOk()
                    ->assertSee('data-google-login-unavailable', false)->assertSee('disabled', false)->assertSee($message)
                    ->assertDontSee('href="'.route('google.redirect').'"', false)->assertSee('name="password"', false)
                    ->assertDontSee('test-client-secret');
            }
        }
        $this->get(route('google.redirect'))->assertRedirect('/login')->assertSessionHasErrors('email');
        Http::assertNothingSent();
    }

    public function test_disabled_google_remains_visible_as_unavailable_without_starting_oauth(): void
    {
        config(['services.google.enabled' => false]);
        foreach (['login', 'register'] as $page) {
            $this->get('/'.$page)->assertOk()->assertSee('data-google-login-unavailable', false)
                ->assertSee('disabled', false)->assertDontSee('href="'.route('google.redirect').'"', false);
        }
        $this->get('/admin/login')->assertOk()->assertDontSee('data-google-login', false);
        $this->get(route('google.redirect'))->assertNotFound();
        Http::assertNothingSent();
    }

    public function test_authorization_uses_one_time_state_and_pkce_without_exposing_the_secret(): void
    {
        $parameters = $this->start();
        $this->assertSame('example.apps.googleusercontent.com', $parameters['client_id']);
        $this->assertSame('openid email profile', $parameters['scope']);
        $this->assertSame('code', $parameters['response_type']);
        $this->assertSame('S256', $parameters['code_challenge_method']);
        $this->assertSame(route('google.callback'), $parameters['redirect_uri']);
        $this->assertSame(session('google_state'), $parameters['state']);
        $verifier = session('google_code_verifier');
        $this->assertIsString($verifier);
        $this->assertSame(rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '='), $parameters['code_challenge']);
        $this->assertArrayNotHasKey('client_secret', $parameters);
        $this->assertArrayNotHasKey('code_verifier', $parameters);
        Http::assertNothingSent();
    }

    public function test_new_google_customer_is_verified_and_the_token_exchange_uses_the_same_verifier(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $parameters = $this->start();
        $verifier = session('google_code_verifier');
        $this->provider();
        $this->get(route('google.callback', ['state' => $parameters['state'], 'code' => 'valid-code']))->assertRedirect('/dashboard');
        $user = User::where('is_admin', false)->sole();
        $this->assertAuthenticatedAs($user, 'web');
        $this->assertGuest('admin');
        $this->assertFalse($user->is_admin);
        $this->assertTrue($user->hasVerifiedEmail());
        $this->assertSame('google-customer-123', $user->google_id);
        Http::assertSent(fn ($request) => $request->url() === 'https://oauth2.googleapis.com/token' && $request['code_verifier'] === $verifier);
        $this->assertNull(session('google_state'));
        $this->assertNull(session('google_code_verifier'));
        $this->assertNull(session('google_started_at'));
        $this->assertSame(['customer_registered', 'customer_logged_in'], $admin->notifications()->reorder()->orderBy('id')->get()->pluck('data.event')->all());
    }

    public function test_returning_google_customer_reuses_their_account_and_preserves_an_existing_admin_session(): void
    {
        $customer = User::factory()->create(['google_id' => 'google-customer-123', 'email' => 'original@example.test']);
        $admin = User::factory()->create(['is_admin' => true]);
        $stored = $customer->fresh()->getAttributes();
        $this->asAdmin($admin);
        $parameters = $this->start();
        $this->provider();
        $this->get(route('google.callback', ['state' => $parameters['state'], 'code' => 'valid-code']))->assertRedirect('/dashboard');
        $this->assertAuthenticatedAs($customer, 'web');
        $this->assertAuthenticatedAs($admin, 'admin');
        $this->assertSame($stored, $customer->fresh()->getAttributes());
        $this->assertDatabaseCount('users', 2);
        $this->assertSame('customer_logged_in', $admin->notifications()->sole()->data['event']);
    }

    public function test_expired_or_replayed_authorization_is_rejected_before_any_provider_request(): void
    {
        $parameters = $this->start();
        $this->travel(11)->minutes();
        $url = route('google.callback', ['state' => $parameters['state'], 'code' => 'valid-code']);
        $this->get($url)->assertRedirect('/login')->assertSessionHasErrors('email');
        $this->get($url)->assertRedirect('/login');
        Http::assertNothingSent();
        $this->assertGuest('web');
        $this->assertDatabaseCount('users', 0);
    }

    public function test_cancelled_consent_clears_authorization_state_and_does_not_create_an_account(): void
    {
        $parameters = $this->start();
        $response = $this->get(route('google.callback', ['state' => $parameters['state'], 'error' => 'access_denied']))->assertRedirect('/login');
        $response->assertHeader('Referrer-Policy', 'no-referrer')->assertHeader('Cache-Control', 'no-store, private');
        $this->assertNull(session('google_code_verifier'));
        $this->assertNull(session('google_started_at'));
        Http::assertNothingSent();
        $this->assertDatabaseCount('users', 0);
    }

    #[TestWith([['sub' => '']])]
    #[TestWith([['sub' => []]])]
    #[TestWith([['email' => []]])]
    #[TestWith([['email' => 'not-an-email']])]
    #[TestWith([['email_verified' => false]])]
    public function test_invalid_google_identity_never_authenticates_or_creates_a_user(array $profile): void
    {
        $parameters = $this->start();
        $this->provider($profile);
        $this->get(route('google.callback', ['state' => $parameters['state'], 'code' => 'valid-code']))->assertRedirect('/login')->assertSessionHasErrors('email');
        $this->assertGuest('web');
        $this->assertDatabaseCount('users', 0);
    }

    public function test_google_connection_failure_leaves_password_login_available_without_exposing_oauth_data(): void
    {
        $parameters = $this->start();
        Http::fake(['oauth2.googleapis.com/token' => Http::failedConnection()]);
        $this->get(route('google.callback', ['state' => $parameters['state'], 'code' => 'private-code']))->assertRedirect('/login')->assertSessionHasErrors('email');
        $this->assertGuest('web');
        $this->assertDatabaseCount('users', 0);
    }

    public function test_password_login_clears_an_unfinished_google_authorization(): void
    {
        $user = User::factory()->create();
        $this->start();
        $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect('/dashboard');
        $this->assertNull(session('google_state'));
        $this->assertNull(session('google_code_verifier'));
        $this->assertNull(session('google_started_at'));
    }

    public function test_google_start_is_rate_limited_without_spending_the_password_or_callback_budget(): void
    {
        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->get(route('google.redirect'))->assertRedirect();
        }
        $this->get(route('google.redirect'))->assertStatus(429);
        $this->get(route('google.callback', ['error' => 'access_denied']))->assertRedirect('/login');
        $user = User::factory()->create();
        $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect('/dashboard');
        Http::assertNothingSent();
    }
}
