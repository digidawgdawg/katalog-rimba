<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\PasswordChanged;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class AccountRecoveryTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgot_password_page_offers_the_reset_link_form(): void
    {
        $this->get('/forgot-password')->assertOk()
            ->assertSee('action="'.route('password.email').'"', false)
            ->assertSee('Kirim Tautan Pemulihan')
            ->assertDontSee('name="password"', false);
    }

    public function test_reset_password_page_preserves_the_token_and_email(): void
    {
        $this->get('/reset-password/example-token?email=customer%40example.test')->assertOk()
            ->assertSee('action="'.route('password.update').'"', false)
            ->assertSee('value="example-token"', false)
            ->assertSee('value="customer@example.test"', false)
            ->assertSee('name="password_confirmation"', false);
    }

    public function test_signed_verification_updates_email_status(): void
    {
        $user = User::factory()->unverified()->create();
        $url = URL::temporarySignedRoute('verification.verify', now()->addMinutes(10), ['id' => $user->id, 'hash' => sha1($user->email)]);
        $this->actingAs($user)->get($url)->assertRedirect('/dashboard');
        $this->assertNotNull($user->fresh()->email_verified_at);
    }

    public function test_reset_link_changes_password_and_cannot_be_reused(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        $this->post('/forgot-password', ['email' => $user->email])->assertRedirect();
        $token = '';
        Notification::assertSentTo($user, ResetPassword::class, function ($notification) use (&$token): bool {
            $token = $notification->token;

            return true;
        });
        $data = ['email' => $user->email, 'token' => $token, 'password' => 'NewPassword12345', 'password_confirmation' => 'NewPassword12345'];
        $this->post('/reset-password', $data)->assertRedirect('/login');
        $this->assertTrue(Hash::check('NewPassword12345', $user->fresh()->password));
        Notification::assertSentTo($user, PasswordChanged::class);
        $this->post('/reset-password', $data)->assertSessionHasErrors('email');
    }

    public function test_password_reset_succeeds_and_reports_a_notification_queue_failure(): void
    {
        Exceptions::fake();
        $user = User::factory()->create();
        $token = Password::broker()->createToken($user);
        Queue::shouldReceive('connection')->andThrow(new \RuntimeException('Simulated notification queue failure'));

        $this->post('/reset-password', [
            'email' => $user->email, 'token' => $token, 'password' => 'ReplacementPassword123', 'password_confirmation' => 'ReplacementPassword123',
        ])->assertRedirect('/login');

        $this->assertTrue(Hash::check('ReplacementPassword123', $user->fresh()->password));
        Exceptions::assertReported(fn (\RuntimeException $exception): bool => $exception->getMessage() === 'Simulated notification queue failure');
    }
}
