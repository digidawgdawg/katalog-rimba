<?php

namespace Tests\Feature;

use App\Auth\AdminTotp;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AdminCustomerVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_admin_can_verify_one_customer_without_sending_email_or_changing_account_privileges(): void
    {
        Notification::fake();
        $customer = User::factory()->unverified()->create();
        $another = User::factory()->unverified()->create();
        $originalPassword = $customer->password;
        $admin = User::factory()->create(['is_admin' => true]);
        $this->asAdmin($admin)->from('/admin/customers?q=Dicari&page=2')->patch('/admin/customers/'.$customer->id.'/email-verification', [
            'is_admin' => true, 'email' => 'changed@pelanggan.test',
        ])->assertRedirect('/admin/customers?q=Dicari&page=2')->assertSessionHas('status', 'Email pelanggan berhasil diverifikasi.');

        $this->assertTrue($customer->fresh()->hasVerifiedEmail());
        $this->assertFalse($customer->fresh()->is_admin);
        $this->assertSame($originalPassword, $customer->fresh()->password);
        $this->assertSame($customer->email, $customer->fresh()->email);
        $this->assertFalse($another->fresh()->hasVerifiedEmail());
        Notification::assertNothingSent();
    }

    public function test_only_unverified_customers_have_a_verification_action_in_the_customer_list(): void
    {
        $pending = User::factory()->unverified()->create(['name' => 'Pelanggan Belum Verifikasi']);
        $verified = User::factory()->create(['name' => 'Pelanggan Terverifikasi']);
        $response = $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/customers')->assertOk()
            ->assertSee('Verifikasi Email')->assertSee('Belum verifikasi')->assertSee('Terverifikasi');

        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(1, $xpath->query('//form[@action="'.route('admin.customers.verify-email', $pending).'"]/input[@name="_method" and @value="PATCH"]')->length);
        $this->assertSame(0, $xpath->query('//form[@action="'.route('admin.customers.verify-email', $verified).'"]')->length);
    }

    public function test_repeated_verification_preserves_the_original_verification_time(): void
    {
        $customer = User::factory()->create(['email_verified_at' => now()->subDay()]);
        $verifiedAt = $customer->email_verified_at->toISOString();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->from('/admin/customers')
            ->patch('/admin/customers/'.$customer->id.'/email-verification')->assertRedirect('/admin/customers')
            ->assertSessionHas('status', 'Email pelanggan sudah terverifikasi.');
        $this->assertSame($verifiedAt, $customer->fresh()->email_verified_at->toISOString());
    }

    public function test_guests_and_customer_sessions_cannot_manually_verify_accounts(): void
    {
        $customer = User::factory()->unverified()->create();
        $url = '/admin/customers/'.$customer->id.'/email-verification';
        $this->patch($url)->assertRedirect('/admin/login');
        $this->actingAs(User::factory()->create(), 'web')->patch($url)->assertRedirect('/admin/login');
        $this->actingAs(User::factory()->create(['is_admin' => true]), 'web')->patch($url)->assertRedirect('/admin/login');
        $this->assertFalse($customer->fresh()->hasVerifiedEmail());
    }

    public function test_admin_accounts_cannot_be_verified_through_the_customer_action(): void
    {
        $target = User::factory()->unverified()->create(['is_admin' => true]);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->patch('/admin/customers/'.$target->id.'/email-verification')->assertNotFound();
        $this->assertFalse($target->fresh()->hasVerifiedEmail());
    }

    public function test_manual_verification_is_disabled_in_production_even_for_admins(): void
    {
        $customer = User::factory()->unverified()->create();
        $totp = app(AdminTotp::class);
        $admin = User::factory()->create(['is_admin' => true, 'admin_two_factor_secret' => $totp->generateSecret(), 'admin_two_factor_confirmed_at' => now()]);
        $this->asAdmin($admin);
        $this->app['env'] = 'production';
        $this->withSession(['_token' => 'admin-verification-test-token', AdminTotp::SessionKey => $totp->sessionFingerprint($admin)])->patch('/admin/customers/'.$customer->id.'/email-verification', [
            '_token' => 'admin-verification-test-token',
        ])->assertNotFound();
        $this->get('/admin/customers')->assertOk()->assertDontSee('Verifikasi Email');
        $this->assertFalse($customer->fresh()->hasVerifiedEmail());
    }
}
