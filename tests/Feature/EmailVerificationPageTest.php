<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\Transport\TransportInterface;
use Tests\TestCase;

class EmailVerificationPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_unverified_customer_sees_the_same_quiet_layout_as_customer_login(): void
    {
        $user = User::factory()->unverified()->create(['name' => 'Sari', 'email' => 'sari@pelanggan.test']);
        $response = $this->actingAs($user, 'web')->get('/email/verify')->assertOk()
            ->assertSee('customer-auth-body')->assertSee('customer-access')->assertSee('sari@pelanggan.test')
            ->assertSee('Verifikasi email Anda')->assertSee('Periksa status verifikasi')
            ->assertSee('data-submit-once', false)->assertDontSee('id="main-nav"', false)->assertDontSee('YOUR STORY STARTS HERE');
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(1, $xpath->query('//h1')->length);
        $this->assertSame(1, $xpath->query('//form[@action="'.route('verification.send').'" and @data-submit-once]')->length);
        $this->assertSame(1, $xpath->query('//nav[@class="auth-language"]/a[@href="'.route('verification.notice', ['lang' => 'en']).'"]')->length);
        $this->assertFalse($user->fresh()->hasVerifiedEmail());
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('screenshots'));
            File::put(storage_path('screenshots/email-verification-fixture.html'), $response->getContent());
        }
    }

    public function test_verified_customers_continue_to_their_intended_page_instead_of_seeing_the_notice_again(): void
    {
        $this->actingAs(User::factory()->create(), 'web')->withSession(['url.intended' => url('/checkout?paket=kenangan')])
            ->get('/email/verify')->assertRedirect('/checkout?paket=kenangan');
        $this->get('/email/verify')->assertRedirect('/dashboard');
    }

    public function test_resending_a_verification_keeps_the_customer_unverified_until_the_link_is_opened(): void
    {
        Notification::fake();
        $user = User::factory()->unverified()->create();
        $this->actingAs($user, 'web')->from('/email/verify')->post('/email/verification-notification')
            ->assertRedirect('/email/verify')->assertSessionHas('status');
        Notification::assertSentTo($user, VerifyEmail::class);
        $this->assertFalse($user->fresh()->hasVerifiedEmail());
    }

    public function test_verification_requires_the_owner_and_a_valid_signed_link(): void
    {
        $user = User::factory()->unverified()->create();
        $other = User::factory()->unverified()->create();
        $otherLink = URL::temporarySignedRoute('verification.verify', now()->addMinutes(30), ['id' => $other->id, 'hash' => sha1($other->email)]);
        $this->actingAs($user, 'web')->get($otherLink)->assertForbidden();
        $this->assertFalse($other->fresh()->hasVerifiedEmail());
        $unsigned = route('verification.verify', ['id' => $user->id, 'hash' => sha1($user->email)]);
        $this->get($unsigned)->assertForbidden();
        $this->assertFalse($user->fresh()->hasVerifiedEmail());
        $valid = URL::temporarySignedRoute('verification.verify', now()->addMinutes(30), ['id' => $user->id, 'hash' => sha1($user->email)]);
        $this->get($valid)->assertRedirect('/dashboard');
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
    }

    public function test_failed_delivery_can_be_retried_without_verifying_the_account(): void
    {
        Exceptions::fake();
        $exception = new TransportException('Private SMTP connection failure');
        $transport = $this->mock(TransportInterface::class);
        $transport->shouldReceive('send')->once()->andThrow($exception);
        Mail::mailer()->setSymfonyTransport($transport);
        $user = User::factory()->unverified()->create();

        $this->actingAs($user, 'web')->from('/email/verify')->post('/email/verification-notification')
            ->assertRedirect('/email/verify')->assertSessionHasErrors('verification');
        $this->assertAuthenticatedAs($user, 'web');
        $this->assertFalse($user->fresh()->hasVerifiedEmail());
        Exceptions::assertReported(fn (TransportException $reported): bool => $reported === $exception);

        Notification::fake();
        $this->post('/email/verification-notification')->assertRedirect()->assertSessionHas('status');
        Notification::assertSentTo($user, VerifyEmail::class);
        $this->assertFalse($user->fresh()->hasVerifiedEmail());
    }

    public function test_guests_are_directed_to_login_and_the_notice_supports_english(): void
    {
        $this->get('/email/verify')->assertRedirect('/login');
        $this->actingAs(User::factory()->unverified()->create(), 'web')->get('/email/verify?lang=en')->assertOk()
            ->assertSee('Verify your email')->assertSee('Check verification status');
    }
}
