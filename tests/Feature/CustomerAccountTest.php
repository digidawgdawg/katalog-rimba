<?php

namespace Tests\Feature;

use App\Auth\BetterAuthStore;
use App\Models\User;
use App\Notifications\PasswordChanged;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Mockery\MockInterface;
use Tests\TestCase;

class CustomerAccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_sent_to_login(): void
    {
        $this->get(route('account'))->assertRedirect(route('login'));
        $this->put(route('account.profile'), ['name' => 'Sari'])->assertRedirect(route('login'));
    }

    public function test_the_account_page_is_reachable_from_the_workspace_and_shows_sign_in_details(): void
    {
        $user = User::factory()->create(['name' => 'Sari Lestari', 'email' => 'sari@example.test']);

        $this->actingAs($user, 'web')->get(route('dashboard'))->assertOk()->assertSee('href="'.route('account').'"', false);
        $this->get(route('account'))->assertOk()
            ->assertSee('value="Sari Lestari"', false)->assertSee('sari@example.test')->assertSee('Terverifikasi')
            ->assertDontSee('Kirim ulang email verifikasi')->assertDontSee('Terhubung dengan akun Google');
    }

    public function test_unverified_and_google_customers_see_how_to_finish_their_account(): void
    {
        $user = User::factory()->unverified()->create();
        $user->forceFill(['google_id' => 'google-123'])->save();

        $this->actingAs($user, 'web')->get(route('account'))->assertOk()
            ->assertSee('Belum diverifikasi')->assertSee('Kirim ulang email verifikasi')->assertSee(route('verification.send'))
            ->assertSee('Terhubung dengan akun Google')->assertSee('Lupa kata sandi?');
    }

    public function test_customers_can_change_their_name(): void
    {
        $user = User::factory()->create(['name' => 'Lama']);

        $this->actingAs($user, 'web')->put(route('account.profile'), ['name' => '  Sari   Lestari '])
            ->assertRedirect(route('account'))->assertSessionHas('status');
        $this->assertSame('Sari Lestari', $user->fresh()->name);

        $this->put(route('account.profile'), ['name' => str_repeat('a', 101)])->assertSessionHasErrors('name');
        $this->assertSame('Sari Lestari', $user->fresh()->name);
    }

    public function test_a_wrong_current_password_leaves_the_password_unchanged(): void
    {
        Notification::fake();
        $user = User::factory()->create();

        $this->actingAs($user, 'web')->from(route('account'))->put(route('account.password'), [
            'current_password' => 'salah-sekali', 'password' => 'KataSandiBaru123', 'password_confirmation' => 'KataSandiBaru123',
        ])->assertRedirect(route('account'))->assertSessionHasErrors(['current_password' => 'Kata sandi saat ini tidak sesuai.']);

        $this->assertTrue(Hash::check('password', $user->fresh()->password));
        Notification::assertNothingSent();
    }

    public function test_new_passwords_must_be_strong_confirmed_and_different(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user, 'web');

        $this->put(route('account.password'), ['current_password' => 'password', 'password' => 'pendek1', 'password_confirmation' => 'pendek1'])
            ->assertSessionHasErrors('password');
        $this->put(route('account.password'), ['current_password' => 'password', 'password' => 'KataSandiBaru123', 'password_confirmation' => 'Berbeda12345'])
            ->assertSessionHasErrors(['password' => 'Ulangi kata sandi baru dengan isian yang sama.']);
        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }

    public function test_changing_the_password_keeps_this_session_and_notifies_the_customer(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        $oldRememberToken = $user->remember_token;
        $this->mock(BetterAuthStore::class, function (MockInterface $store) use ($user): void {
            $store->shouldReceive('bindPassword')->once()->withArgs(fn (User $bound, string $ticket): bool => $bound->is($user) && $ticket === 'current-ticket');
        });

        $this->actingAs($user, 'web')->withSession(['better_auth_ticket' => 'current-ticket'])->put(route('account.password'), [
            'current_password' => 'password', 'password' => 'KataSandiBaru123', 'password_confirmation' => 'KataSandiBaru123',
        ])->assertRedirect(route('account'))->assertSessionHas('status')->assertSessionHasNoErrors();

        $user->refresh();
        $this->assertTrue(Hash::check('KataSandiBaru123', $user->password));
        $this->assertNotSame($oldRememberToken, $user->remember_token, 'remembered devices are signed out');
        $this->get(route('account'))->assertOk()->assertSee('Kata sandi sudah diganti.');
        Notification::assertSentTo($user, PasswordChanged::class);
    }
}
