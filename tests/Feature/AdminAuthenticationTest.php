<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class AdminAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_has_its_own_login_page_without_customer_navigation(): void
    {
        $this->get('/admin')->assertRedirect('/admin/login');
        $this->get('/admin/login')->assertOk()->assertSee('Masuk ke Admin')->assertSee('action="'.route('admin.login.store').'"', false)->assertDontSee('href="'.route('register').'"', false)->assertDontSee('href="'.route('dashboard').'"', false);
    }

    public function test_admin_login_focuses_on_one_heading_and_accessible_password_and_submit_controls(): void
    {
        $response = $this->get('/admin/login')->assertOk()->assertSee('Rimba Admin')
            ->assertSee('data-submit-once', false)->assertSee('data-pending-label="Memproses…"', false)
            ->assertSee('aria-controls="admin-password"', false)->assertSee('autocomplete="username"', false)
            ->assertSee('autocomplete="current-password"', false)->assertDontSee('Ruang untuk')
            ->assertDontSee('RIMBA ADMINISTRATION')->assertDontSee('AKSES PENGELOLA')
            ->assertDontSee('class="admin-login-brand"', false)->assertDontSee('customer-auth-body');

        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(1, $xpath->query('//h1')->length);
        $this->assertSame('Masuk ke Admin', $xpath->evaluate('string(//h1)'));
        $this->assertSame(2, $xpath->query('//form//input[@required]')->length);
        $this->assertSame(1, $xpath->query('//button[@data-password-toggle and @type="button" and @hidden]')->length);
    }

    public function test_admin_login_failure_is_shown_once_beside_the_field_and_never_prefills_password(): void
    {
        $admin = User::factory()->create(['is_admin' => true, 'email' => 'admin@example.test']);
        $this->from('/admin/login')->post('/admin/login', ['email' => $admin->email, 'password' => 'IncorrectPassword123'])
            ->assertRedirect('/admin/login')->assertSessionHasErrors('email');

        $response = $this->withCookie(config('session.cookie'), session()->getId())->get('/admin/login')->assertOk()
            ->assertSee('value="admin@example.test"', false)->assertSee('aria-describedby="admin-email-error"', false)
            ->assertSee('aria-invalid="true"', false)->assertDontSee('notification-stack')->assertDontSee('IncorrectPassword123');
        $this->assertSame(1, substr_count($response->getContent(), 'Email atau kata sandi admin tidak sesuai.'));
        $this->assertGuest('admin');
        $this->assertGuest('web');
    }

    public function test_admin_password_validation_connects_the_error_to_the_password_input(): void
    {
        $this->from('/admin/login')->post('/admin/login', ['email' => 'admin@example.test', 'password' => ''])
            ->assertRedirect('/admin/login')->assertSessionHasErrors('password');

        $this->withCookie(config('session.cookie'), session()->getId())->get('/admin/login')->assertOk()
            ->assertSee('id="admin-password-error"', false)->assertSee('aria-describedby="admin-password-error"', false)
            ->assertDontSee('notification-stack');
    }

    public function test_admin_login_status_is_rendered_inline_without_a_duplicate_notification(): void
    {
        $response = $this->withSession(['status' => 'Sesi admin telah berakhir.'])->get('/admin/login')->assertOk()
            ->assertSee('role="status"', false)->assertDontSee('notification-stack');
        $this->assertSame(1, substr_count($response->getContent(), 'Sesi admin telah berakhir.'));
    }

    public function test_authenticated_admin_workspace_keeps_its_status_notifications(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $this->asAdmin($admin)->withSession(['status' => 'Pengaturan berhasil disimpan.'])->get('/admin')->assertOk()
            ->assertSee('notification-stack')->assertSee('Pengaturan berhasil disimpan.');
    }

    public function test_admin_login_authenticates_only_the_admin_guard(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $this->completeAdminLogin($admin);
        $this->assertAuthenticatedAs($admin, 'admin');
        $this->assertGuest('web');
        $this->get('/admin')->assertOk()->assertSee('Pantau pelanggan dan undangan')->assertDontSee('Dashboard akun')->assertDontSee('Navigasi utama');
        $this->get('/dashboard')->assertRedirect('/login');
    }

    public function test_customer_session_does_not_grant_admin_access(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer, 'web')->get('/admin')->assertRedirect('/admin/login');
        $this->get('/admin/login')->assertOk();
        $this->assertAuthenticatedAs($customer, 'web');
        $this->assertGuest('admin');
    }

    public function test_customer_credentials_and_wrong_password_are_rejected_on_admin_login(): void
    {
        $customer = User::factory()->create();
        $this->post('/admin/login', ['email' => $customer->email, 'password' => 'password'])->assertSessionHasErrors('email');
        $admin = User::factory()->create(['is_admin' => true]);
        $this->post('/admin/login', ['email' => $admin->email, 'password' => 'incorrect'])->assertSessionHasErrors('email');
        $this->assertGuest('admin');
        $this->assertGuest('web');
    }

    public function test_admin_credentials_are_not_accepted_on_customer_login(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $this->post('/login', ['email' => $admin->email, 'password' => 'password'])->assertSessionHasErrors('email');
        $this->assertGuest('web');
        $this->assertGuest('admin');
    }

    public function test_admin_logout_preserves_customer_session(): void
    {
        $customer = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->post('/login', ['email' => $customer->email, 'password' => 'password'])->assertRedirect('/dashboard');
        $this->completeAdminLogin($admin);
        $this->post('/admin/logout')->assertRedirect('/admin/login');
        Auth::forgetGuards();
        $this->get('/dashboard')->assertOk();
        $this->assertGuest('admin');
        $this->assertAuthenticatedAs($customer, 'web');
    }

    public function test_customer_logout_preserves_admin_session(): void
    {
        $customer = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->completeAdminLogin($admin);
        $this->post('/login', ['email' => $customer->email, 'password' => 'password'])->assertRedirect('/dashboard');
        $this->post('/logout')->assertRedirect('/');
        Auth::forgetGuards();
        $this->get('/admin')->assertOk();
        $this->assertGuest('web');
        $this->assertAuthenticatedAs($admin, 'admin');
    }

    public function test_revoked_admin_access_is_rejected(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $this->asAdmin($admin);
        $admin->forceFill(['is_admin' => false])->save();
        $this->get('/admin')->assertRedirect('/admin/login');
        $this->assertGuest('admin');
    }

    public function test_admin_login_does_not_consume_customer_checkout_destination(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $this->withSession(['url.intended' => url('/checkout?paket=kisah')]);
        $this->completeAdminLogin($admin);
        $this->assertSame(url('/checkout?paket=kisah'), session('url.intended'));
    }

    public function test_admin_login_is_rate_limited(): void
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->post('/admin/login', ['email' => 'unknown@example.com', 'password' => 'invalid'])->assertSessionHasErrors('email');
        }
        $this->post('/admin/login', ['email' => 'unknown@example.com', 'password' => 'invalid'])->assertTooManyRequests();
        $this->assertGuest('admin');
    }

    public function test_unverified_admin_cannot_sign_in(): void
    {
        $admin = User::factory()->unverified()->create(['is_admin' => true]);
        $this->post('/admin/login', ['email' => $admin->email, 'password' => 'password'])->assertSessionHasErrors('email');
        $this->assertGuest('admin');
    }
}
