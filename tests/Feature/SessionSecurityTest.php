<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class SessionSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_password_change_invalidates_the_customer_session_even_before_the_first_dashboard_visit(): void
    {
        $user = User::factory()->create();
        $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect('/dashboard');
        $user->update(['password' => 'ReplacementPassword123']);
        Auth::forgetGuards();

        $this->get('/dashboard')->assertRedirect('/login');
        $this->assertGuest('web');
    }

    public function test_invalidating_the_customer_session_preserves_the_admin_session(): void
    {
        $customer = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->post('/login', ['email' => $customer->email, 'password' => 'password'])->assertRedirect('/dashboard');
        $this->completeAdminLogin($admin);
        $customer->update(['password' => 'ReplacementPassword123']);
        Auth::forgetGuards();

        $this->get('/dashboard')->assertRedirect('/login');
        $this->get('/admin')->assertOk();
        $this->assertAuthenticatedAs($admin, 'admin');
        $this->assertGuest('web');
    }

    public function test_invalidating_the_admin_session_preserves_the_customer_session(): void
    {
        $customer = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->post('/login', ['email' => $customer->email, 'password' => 'password'])->assertRedirect('/dashboard');
        $this->completeAdminLogin($admin);
        $admin->update(['password' => 'ReplacementPassword123']);
        Auth::forgetGuards();

        $this->get('/admin')->assertRedirect('/admin/login');
        $this->get('/dashboard')->assertOk();
        $this->assertAuthenticatedAs($customer, 'web');
        $this->assertGuest('admin');
    }

    public function test_an_idle_admin_is_signed_out_without_ending_the_customer_session(): void
    {
        $customer = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->completeAdminLogin($admin);
        $this->post('/login', ['email' => $customer->email, 'password' => 'password'])->assertRedirect('/dashboard');
        $this->travel(31)->minutes();

        $this->get('/admin')->assertRedirect('/admin/login');
        $this->get('/dashboard')->assertOk();
        $this->assertGuest('admin');
        $this->assertAuthenticatedAs($customer, 'web');
    }

    public function test_admin_activity_renews_the_idle_timeout(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $this->completeAdminLogin($admin);
        $this->travel(25)->minutes();
        $this->get('/admin')->assertOk();
        $this->travel(25)->minutes();
        $this->get('/admin')->assertOk();
        $this->assertAuthenticatedAs($admin, 'admin');
    }

    public function test_changing_email_addresses_does_not_bypass_the_login_ip_limit(): void
    {
        for ($attempt = 0; $attempt < 20; $attempt++) {
            $this->post('/login', ['email' => 'unknown'.$attempt.'@example.test', 'password' => 'wrong-password'])->assertSessionHasErrors('email');
        }

        $this->post('/login', ['email' => 'another@example.test', 'password' => 'wrong-password'])->assertTooManyRequests();
        $this->assertGuest('web');
    }

    public function test_failed_login_audit_contains_only_the_guard_and_user_identifier(): void
    {
        Log::spy();
        $user = User::factory()->create();
        $this->post('/login', ['email' => $user->email, 'password' => 'WrongPassword123'])->assertSessionHasErrors('email');

        Log::shouldHaveReceived('notice')->once()->with('rimba.auth.login_failed', ['guard' => 'web', 'user_id' => $user->id]);
    }
}
