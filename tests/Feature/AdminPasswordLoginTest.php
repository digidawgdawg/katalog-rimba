<?php

namespace Tests\Feature;

use App\Auth\AdminTotp;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Mockery\MockInterface;
use Tests\TestCase;

class AdminPasswordLoginTest extends TestCase
{
    use RefreshDatabase;

    private const FixtureSecret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

    public function test_production_login_requires_password_and_totp_and_consumes_each_code_once(): void
    {
        $this->app->detectEnvironment(fn (): string => 'production');
        config(['app.url' => 'https://localhost']);
        $this->travelTo(new \DateTimeImmutable('@59'));
        $admin = User::factory()->create(['is_admin' => true, 'admin_two_factor_secret' => self::FixtureSecret, 'admin_two_factor_confirmed_at' => now()]);
        $credentials = ['email' => $admin->email, 'password' => 'password'];
        $login = 'https://localhost'.route('admin.login', absolute: false);
        $dashboard = 'https://localhost'.route('admin.index', absolute: false);
        $logout = 'https://localhost'.route('admin.logout', absolute: false);

        $this->get($login)->assertOk()->assertSee('autocomplete="one-time-code"', false);
        $this->withHeader('X-CSRF-TOKEN', session()->token());
        $this->postJson($login, $credentials)->assertUnprocessable()->assertJsonValidationErrors('code');
        $this->post($login, $credentials + ['code' => '000000'])->assertSessionHasErrors('email')->assertSessionMissing('_old_input.code');
        $this->assertGuest('admin');

        $this->post($login, $credentials + ['code' => '287082'])->assertRedirect($dashboard);
        $this->assertAuthenticatedAs($admin, 'admin');
        $this->get($dashboard)->assertOk();
        $this->withHeader('X-CSRF-TOKEN', session()->token())->post($logout)->assertRedirect($login);
        $this->withHeader('X-CSRF-TOKEN', session()->token())->post($login, $credentials + ['code' => '287082'])->assertSessionHasErrors('email');
        $this->assertGuest('admin');
        $this->assertSame(1, $admin->fresh()->admin_two_factor_last_counter);
    }

    public function test_admin_sessions_without_the_current_authenticator_confirmation_are_rejected(): void
    {
        config(['rimba.admin_totp_required' => true]);
        $admin = User::factory()->create(['is_admin' => true, 'admin_two_factor_secret' => self::FixtureSecret, 'admin_two_factor_confirmed_at' => now()]);
        $fingerprint = app(AdminTotp::class)->sessionFingerprint($admin);
        $this->asAdmin($admin)->get(route('admin.index'))->assertRedirect(route('admin.login'));

        $admin->forceFill(['admin_two_factor_secret' => app(AdminTotp::class)->generateSecret()])->save();
        $this->withSession([AdminTotp::SessionKey => $fingerprint])->asAdmin($admin)->get(route('admin.index'))->assertRedirect(route('admin.login'));
        $this->assertGuest('admin');
    }

    public function test_enrollment_requires_a_valid_code_and_stores_the_new_secret_encrypted(): void
    {
        $this->travelTo(new \DateTimeImmutable('@59'));
        $admin = User::factory()->create(['is_admin' => true]);
        $this->partialMock(AdminTotp::class, function (MockInterface $mock): void {
            $mock->shouldReceive('generateSecret')->twice()->andReturn(self::FixtureSecret);
        });

        $this->artisan('rimba:admin-totp', ['email' => $admin->email])
            ->expectsQuestion('Masukkan kode pertama dari autentikator', '000000')->assertFailed();
        $this->assertNull($admin->fresh()->admin_two_factor_secret);

        $this->artisan('rimba:admin-totp', ['email' => $admin->email])
            ->expectsQuestion('Masukkan kode pertama dari autentikator', '287082')->assertSuccessful();
        $admin->refresh();
        $this->assertSame(self::FixtureSecret, $admin->admin_two_factor_secret);
        $this->assertNotSame(self::FixtureSecret, $admin->getRawOriginal('admin_two_factor_secret'));
        $this->assertNotNull($admin->admin_two_factor_confirmed_at);
        $this->assertSame(1, $admin->admin_two_factor_last_counter);
    }

    public function test_password_login_opens_the_admin_dashboard_without_otp_or_node(): void
    {
        config(['better_auth.node' => base_path('missing-node.exe')]);
        $admin = User::factory()->create(['is_admin' => true]);
        $this->post('/admin/login', ['email' => $admin->email, 'password' => 'password'])->assertRedirect('/admin');
        $this->assertAuthenticatedAs($admin, 'admin');
        $this->assertGuest('web');
        $this->get('/admin')->assertOk();
        $this->get('/admin/login')->assertRedirect('/admin');
    }

    public function test_existing_mfa_data_does_not_block_login_and_stale_challenges_are_cleared(): void
    {
        $admin = User::factory()->create(['is_admin' => true, 'admin_two_factor_secret' => self::FixtureSecret,
            'admin_two_factor_confirmed_at' => now(), 'admin_two_factor_recovery_codes' => [hash('sha256', 'test-only')]]);
        $storedSecret = $admin->getRawOriginal('admin_two_factor_secret');
        $this->withSession(['admin_mfa_pending' => ['user_id' => $admin->id], 'admin_mfa_verified' => ['user_id' => $admin->id], 'admin_mfa_recovery_codes' => 'obsolete'])
            ->post('/admin/login', ['email' => $admin->email, 'password' => 'password'])->assertRedirect('/admin');
        $this->assertAuthenticatedAs($admin, 'admin');
        foreach (['admin_mfa_pending', 'admin_mfa_verified', 'admin_mfa_recovery_codes'] as $key) {
            $this->assertFalse(session()->has($key));
        }
        $this->assertSame($storedSecret, $admin->fresh()->getRawOriginal('admin_two_factor_secret'));
        $this->get('/admin')->assertOk();
    }

    public function test_authenticator_routes_and_commands_are_no_longer_available(): void
    {
        $this->get('/admin/two-factor')->assertNotFound();
        $this->post('/admin/two-factor', ['code' => '123456'])->assertNotFound();
        $this->post('/admin/two-factor/cancel')->assertNotFound();
        $this->get('/admin/two-factor/recovery-codes')->assertNotFound();
        $commands = Artisan::all();
        $this->assertArrayNotHasKey('rimba:admin-mfa-provision', $commands);
        $this->assertArrayNotHasKey('rimba:admin-mfa-reset', $commands);
    }
}
