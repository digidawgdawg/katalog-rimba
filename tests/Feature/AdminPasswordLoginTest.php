<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class AdminPasswordLoginTest extends TestCase
{
    use RefreshDatabase;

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
        $admin = User::factory()->create(['is_admin' => true, 'admin_two_factor_secret' => 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',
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
