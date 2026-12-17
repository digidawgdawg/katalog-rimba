<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Vite;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class SecurityHeadersTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Request::setTrustedHosts([]);
        Request::setTrustedProxies([], 0);
        parent::tearDown();
    }

    public function test_public_pages_block_untrusted_scripts_and_use_a_fresh_nonce(): void
    {
        $response = $this->get('/')->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
            ->assertHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
        $policy = $response->headers->get('Content-Security-Policy');
        $this->assertIsString($policy);
        $this->assertStringContainsString("object-src 'none'", $policy);
        $this->assertStringContainsString("frame-ancestors 'self'", $policy);
        $this->assertStringContainsString("form-action 'self'", $policy);
        $this->assertMatchesRegularExpression("/script-src 'self' 'nonce-([A-Za-z0-9+\/=]+)'/", $policy);
        preg_match("/'nonce-([^']+)'/", $policy, $matches);
        $response->assertSee('nonce="'.$matches[1].'"', false);
        $this->assertNotSame($policy, $this->get('/')->headers->get('Content-Security-Policy'));
    }

    public function test_the_editor_can_still_embed_its_own_invitation_preview(): void
    {
        $invitation = Invitation::factory()->create();
        $response = $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/edit')->assertOk();
        $this->assertStringContainsString("frame-src 'self'", $response->headers->get('Content-Security-Policy'));
        $response->assertSee('src="'.route('invitations.preview', [$invitation, '_rimba_editor' => 1]).'"', false);
    }

    public function test_login_and_authenticated_pages_are_not_stored_in_browser_caches(): void
    {
        $response = $this->get('/login')->assertOk();
        $this->assertTrue($response->headers->hasCacheControlDirective('no-store'));
        $spoofed = $this->get('/login?rimba_revalidated_photo=1')->assertOk();
        $this->assertTrue($spoofed->headers->hasCacheControlDirective('no-store'));
        $response = $this->actingAs(User::factory()->create())->get('/dashboard')->assertOk();
        $this->assertTrue($response->headers->hasCacheControlDirective('no-store'));
    }

    public function test_error_responses_keep_security_headers_and_hide_internal_details(): void
    {
        config(['app.debug' => false]);
        $this->get('/missing-security-test-page')->assertNotFound()->assertHeader('X-Content-Type-Options', 'nosniff');
        Route::get('/security-test-failure', function (): void {
            throw new \RuntimeException('sensitive-internal-database-detail');
        });
        $this->get('/security-test-failure')->assertServerError()
            ->assertHeader('X-Content-Type-Options', 'nosniff')->assertDontSee('sensitive-internal-database-detail');
    }

    public function test_local_http_does_not_enable_hsts_or_force_https(): void
    {
        $this->app['env'] = 'local';
        $this->get('/login')->assertOk()->assertHeaderMissing('Strict-Transport-Security');
    }

    public function test_production_rejects_an_untrusted_host_header(): void
    {
        $this->app['env'] = 'production';
        config(['app.url' => 'https://rimba.example.test']);
        $this->get('https://attacker.example.test/forgot-password')->assertStatus(400);
    }

    public function test_web_forms_require_csrf_while_the_provider_webhook_still_requires_a_valid_signature(): void
    {
        $this->app['env'] = 'production';
        $this->post('/login', ['email' => 'customer@example.test', 'password' => 'WrongPassword123'])->assertStatus(419);
        $this->post('/admin/login', ['email' => 'admin@example.test', 'password' => 'WrongPassword123'])->assertStatus(419);
        config(['services.midtrans.server_key' => 'test-server-key']);
        $this->postJson('/payments/midtrans', ['order_id' => 'unknown', 'status_code' => '200', 'gross_amount' => '150000.00', 'signature_key' => 'invalid'])->assertForbidden();
    }

    public function test_production_forces_secure_cookies_and_hides_debug_information(): void
    {
        $this->app['env'] = 'production';
        config(['app.url' => 'https://rimba.example.test', 'app.debug' => true, 'session.secure' => false, 'session.http_only' => false, 'session.same_site' => 'none']);
        $response = $this->get('https://rimba.example.test/login')->assertOk();
        $cookie = collect($response->headers->getCookies())->first(fn ($cookie): bool => $cookie->getName() === config('session.cookie'));
        $this->assertNotNull($cookie);
        $this->assertTrue($cookie->isSecure());
        $this->assertTrue($cookie->isHttpOnly());
        $this->assertSame('lax', $cookie->getSameSite());
        Route::get('/security-test-production-failure', function (): void {
            throw new \RuntimeException('sensitive-production-detail');
        });
        $this->get('https://rimba.example.test/security-test-production-failure')->assertServerError()->assertDontSee('sensitive-production-detail');
    }

    public function test_production_https_enables_hsts_and_http_redirects_to_the_canonical_domain(): void
    {
        $this->app['env'] = 'production';
        config(['app.url' => 'https://rimba.example.test']);
        $this->get('https://rimba.example.test/login')->assertOk()
            ->assertHeader('Strict-Transport-Security', 'max-age=31536000');
        $this->get('http://rimba.example.test/katalog?kategori=Floral')->assertStatus(308)
            ->assertRedirect('https://rimba.example.test/katalog?kategori=Floral');
    }

    public function test_production_honors_https_forwarded_by_a_configured_proxy(): void
    {
        $this->app['env'] = 'production';
        config(['app.url' => 'https://rimba.example.test', 'trustedproxy.proxies' => ['192.0.2.10']]);

        $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.10'])
            ->get('http://rimba.example.test/login', ['X-Forwarded-Proto' => 'https'])
            ->assertOk()
            ->assertHeader('Strict-Transport-Security', 'max-age=31536000');
    }

    public function test_production_ignores_https_forwarded_by_an_untrusted_client(): void
    {
        $this->app['env'] = 'production';
        config(['app.url' => 'https://rimba.example.test', 'trustedproxy.proxies' => ['192.0.2.10']]);

        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.20'])
            ->get('http://rimba.example.test/login', ['X-Forwarded-Proto' => 'https'])
            ->assertStatus(308)
            ->assertRedirect('https://rimba.example.test/login')
            ->assertHeaderMissing('Strict-Transport-Security');
    }

    public function test_vite_development_connections_are_allowed_only_in_local_mode(): void
    {
        $vite = $this->app->make(Vite::class);
        $originalHotFile = $vite->hotFile();
        $hotFile = storage_path('framework/testing/security-vite.hot');
        File::put($hotFile, 'http://localhost:5173');
        $vite->useHotFile($hotFile);
        try {
            $this->app['env'] = 'local';
            $policy = $this->get('/login')->assertOk()->headers->get('Content-Security-Policy');
            $this->assertIsString($policy);
            $this->assertStringContainsString('http://localhost:5173', $policy);
            $this->assertStringContainsString('ws://localhost:5173', $policy);
            $this->app['env'] = 'production';
            config(['app.url' => 'https://rimba.example.test']);
            $policy = $this->get('https://rimba.example.test/login')->assertOk()->headers->get('Content-Security-Policy');
            $this->assertStringNotContainsString('localhost:5173', $policy);
        } finally {
            $vite->useHotFile($originalHotFile);
            File::delete($hotFile);
        }
    }
}
