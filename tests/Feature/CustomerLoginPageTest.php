<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerLoginPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_has_a_focused_shell_and_accessible_password_controls(): void
    {
        $this->get('/login')->assertOk()->assertSee('Masuk ke Rimba')
            ->assertSee('Lanjutkan mengelola undangan Anda.')->assertDontSee('Kembali ke Katalog')
            ->assertSee('data-password-toggle', false)->assertSee('aria-controls="customer-password"', false)
            ->assertSee('autocomplete="current-password"', false)->assertSee('autocomplete="email"', false)
            ->assertSee('data-submit-once', false)->assertSee('data-pending-label="Memproses…"', false)
            ->assertSeeInOrder(['Lupa kata sandi?', 'id="customer-password"', 'data-submit-label', 'Belum punya akun? Daftar'], false)
            ->assertDontSee('YOUR STORY STARTS HERE')->assertDontSee('Gunakan kata sandi akun Anda.')
            ->assertDontSee('id="main-nav"', false)->assertDontSee('class="site-footer', false);
    }

    public function test_failed_login_shows_the_error_once_and_keeps_email_without_prefilling_password(): void
    {
        $user = User::factory()->create(['email' => 'sari@example.test']);
        $this->from('/login')->post('/login', ['email' => $user->email, 'password' => 'WrongPassword123'])
            ->assertRedirect('/login')->assertSessionHasErrors('email');

        $response = $this->withCookie(config('session.cookie'), session()->getId())->get('/login')->assertOk()
            ->assertSee('value="sari@example.test"', false)->assertSee('aria-describedby="email-error"', false)
            ->assertDontSee('WrongPassword123')->assertDontSee('notification-stack');
        $this->assertSame(1, substr_count($response->getContent(), 'Email atau kata sandi tidak sesuai.'));
        $this->assertGuest('web');
    }

    public function test_login_status_is_shown_inline_once(): void
    {
        $response = $this->withSession(['status' => 'Kata sandi diperbarui.'])->get('/login')
            ->assertOk()->assertSee('role="status"', false)->assertDontSee('notification-stack');
        $this->assertSame(1, substr_count($response->getContent(), 'Kata sandi diperbarui.'));
    }

    public function test_english_login_keeps_language_links_on_the_login_page(): void
    {
        $this->get('/login?lang=en')->assertOk()->assertSee('Sign in to Rimba')
            ->assertSee('Continue managing your invitation.')->assertSee('Show password')
            ->assertSee('data-pending-label="Signing in…"', false)
            ->assertSee(route('login', ['lang' => 'id']))->assertSee(route('login', ['lang' => 'en']));
    }

    public function test_the_compact_login_shell_does_not_change_catalog_or_admin_navigation(): void
    {
        $this->get('/katalog')->assertOk()->assertSee('id="main-nav"', false)->assertDontSee('customer-auth-body');
        $this->get('/admin/login')->assertOk()->assertDontSee('customer-auth-body')
            ->assertSee('action="'.route('admin.login.store').'"', false)
            ->assertSee('aria-controls="admin-password"', false)->assertDontSee('aria-controls="customer-password"', false);
    }
}
