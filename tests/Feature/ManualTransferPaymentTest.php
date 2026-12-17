<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Order;
use App\Models\PaymentConfirmation;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ManualTransferPaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['rimba.transfer_account' => ['bank_name' => 'Bank Pengujian', 'account_number' => '001234567890', 'account_holder' => 'Rimba Pengujian', 'instructions' => 'Periksa nama penerima.']]);
    }

    public function test_default_checkout_uses_manual_transfer_even_when_old_demo_flag_is_enabled(): void
    {
        config(['rimba.payments_demo' => true]);
        Http::preventStrayRequests();
        $plan = Plan::factory()->create();
        $theme = Theme::factory()->create();
        $this->actingAs(User::factory()->create())->post(route('checkout.store'), [
            'plan_id' => $plan->id, 'theme_id' => $theme->id, 'bride' => 'Sari', 'groom' => 'Liber',
            'title' => 'Hari Bahagia', 'slug' => 'sari-manual', 'date_undetermined' => '1', 'whatsapp' => '6281234567890',
            'status' => 'paid', 'is_demo' => true, 'total' => 1, 'payment_type' => 'bank_transfer',
        ])->assertRedirect();
        $order = Order::firstOrFail();
        $this->assertSame('manual_transfer', $order->payment_type);
        $this->assertFalse($order->is_demo);
        $this->assertSame('pending', $order->status);
        $this->assertSame(150000, $order->total);
        $this->assertSame('001234567890', $order->payment_account['account_number']);
        $this->get(route('orders.show', $order->reference))->assertOk()->assertSee('001234567890')->assertSee('Rimba Pengujian')
            ->assertSee('Kirim Konfirmasi Pembayaran')->assertDontSee('Virtual Account')->assertDontSee('Simulasikan Berhasil');
        Http::assertNothingSent();
    }

    public function test_customer_submission_stores_a_private_proof_and_waits_for_admin_without_unlocking_access(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        $order = $this->order();
        $invitation = Invitation::factory()->for($order)->create();
        $this->actingAs($order->user)->post(route('orders.confirm-payment', $order->reference), $this->submission() + ['status' => 'paid', 'reviewed_by' => $order->user_id])->assertRedirect(route('orders.show', $order->reference));
        $confirmation = $order->paymentConfirmations()->sole();
        $this->assertSame('awaiting_confirmation', $order->fresh()->status);
        $this->assertNull($order->paid_at);
        $this->assertSame('pending', $confirmation->status);
        $this->assertNull($confirmation->reviewed_by);
        Storage::disk('local')->assertExists($confirmation->proof_path);
        Storage::disk('public')->assertMissing($confirmation->proof_path);
        $this->get(route('orders.show', $order->reference))->assertOk()->assertSee('Menunggu konfirmasi admin');
        $this->get(route('invitations.edit', $invitation))->assertForbidden();
        $this->get(route('orders.receipt', $order->reference))->assertForbidden();
        $this->getJson(route('orders.status', $order->reference))->assertJsonPath('redirect_url', null);
    }

    public function test_duplicate_submission_cannot_replace_evidence_under_review(): void
    {
        Storage::fake('local');
        $order = $this->order();
        $this->actingAs($order->user)->post(route('orders.confirm-payment', $order->reference), $this->submission())->assertRedirect();
        $this->post(route('orders.confirm-payment', $order->reference), $this->submission())->assertUnprocessable();
        $this->assertDatabaseCount('payment_confirmations', 1);
        $this->assertCount(1, Storage::disk('local')->allFiles());
    }

    public function test_admin_approval_unlocks_editor_and_redirects_customer_to_dashboard_idempotently(): void
    {
        $this->freezeTime();
        $order = $this->order(['status' => 'awaiting_confirmation']);
        $invitation = Invitation::factory()->for($order)->create();
        $confirmation = PaymentConfirmation::factory()->for($order)->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->asAdmin($admin)->patch(route('admin.payments.review', $order->reference), ['confirmation_id' => $confirmation->id, 'decision' => 'approve'])->assertRedirect();
        $paidAt = $order->fresh()->paid_at?->toISOString();
        $this->assertNotNull($paidAt);
        $this->travel(1)->minutes();
        $this->patch(route('admin.payments.review', $order->reference), ['confirmation_id' => $confirmation->id, 'decision' => 'approve'])->assertRedirect();
        $this->assertSame($paidAt, $order->fresh()->paid_at?->toISOString());
        $confirmation->refresh();
        $this->assertSame('approved', $confirmation->status);
        $this->assertSame($admin->id, $confirmation->reviewed_by);
        $this->assertNotNull($confirmation->reviewed_at);
        $this->assertDatabaseCount('invitations', 1);
        $this->actingAs($order->user, 'web')->getJson(route('orders.status', $order->reference))->assertJsonPath('status', 'paid')->assertJsonPath('redirect_url', route('dashboard'));
        $this->get(route('orders.show', $order->reference))->assertRedirect(route('dashboard'));
        $this->get(route('invitations.edit', $invitation))->assertOk();
        $this->get(route('orders.receipt', $order->reference))->assertOk()->assertSee('Transfer rekening')->assertDontSee('QRIS')->assertDontSee('Dummy');
    }

    public function test_rejection_requires_a_reason_and_resubmission_keeps_the_previous_proof_history(): void
    {
        Storage::fake('local');
        $order = $this->order(['status' => 'awaiting_confirmation']);
        $confirmation = PaymentConfirmation::factory()->for($order)->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->asAdmin($admin)->patch(route('admin.payments.review', $order->reference), ['confirmation_id' => $confirmation->id, 'decision' => 'reject'])->assertSessionHasErrors('review_note');
        $this->assertSame('awaiting_confirmation', $order->fresh()->status);
        $this->patch(route('admin.payments.review', $order->reference), ['confirmation_id' => $confirmation->id, 'decision' => 'reject', 'review_note' => 'Dana belum ditemukan. Periksa tanggal transfer.'])->assertRedirect();
        $this->assertSame('payment_rejected', $order->fresh()->status);
        $this->assertFalse($order->isPaid());
        $this->actingAs($order->user, 'web')->get(route('orders.show', $order->reference))->assertOk()->assertSee('Dana belum ditemukan. Periksa tanggal transfer.')->assertSee('Kirim Konfirmasi Pembayaran');
        $this->post(route('orders.confirm-payment', $order->reference), $this->submission())->assertRedirect();
        $this->assertSame('awaiting_confirmation', $order->fresh()->status);
        $this->assertDatabaseCount('payment_confirmations', 2);
        $this->assertSame('rejected', $confirmation->fresh()->status);
        $this->asAdmin($admin)->patch(route('admin.payments.review', $order->reference), ['confirmation_id' => $confirmation->id, 'decision' => 'approve'])->assertUnprocessable();
        $this->assertSame('awaiting_confirmation', $order->fresh()->status);
    }

    public function test_customer_cannot_review_payments_or_change_the_destination_account(): void
    {
        $order = $this->order(['status' => 'awaiting_confirmation']);
        $confirmation = PaymentConfirmation::factory()->for($order)->create();
        $this->actingAs($order->user, 'web')->patch(route('admin.payments.review', $order->reference), ['confirmation_id' => $confirmation->id, 'decision' => 'approve'])->assertRedirect(route('admin.login'));
        $this->put(route('admin.payments.account'), config('rimba.transfer_account'))->assertRedirect(route('admin.login'));
        $this->assertSame('awaiting_confirmation', $order->fresh()->status);
        $this->assertDatabaseMissing('site_settings', ['key' => 'payment_account']);
    }

    public function test_proofs_are_only_available_to_the_owner_or_admin_and_must_belong_to_the_order(): void
    {
        Storage::fake('local');
        $order = $this->order();
        $this->actingAs($order->user)->post(route('orders.confirm-payment', $order->reference), $this->submission())->assertRedirect();
        $confirmation = $order->paymentConfirmations()->sole();
        $url = route('orders.payment-proof', [$order->reference, $confirmation]);
        $this->get($url)->assertOk()->assertHeader('Cache-Control', 'no-store, private');
        $this->actingAs(User::factory()->create())->get($url)->assertNotFound();
        $this->post(route('orders.confirm-payment', $order->reference), $this->submission())->assertNotFound();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->asAdmin($admin)->get(route('admin.payments.proof', [$order->reference, $confirmation]))->assertOk();
        $other = $this->order();
        $this->get(route('admin.payments.proof', [$other->reference, $confirmation]))->assertNotFound();
        $confirmation->update(['proof_path' => '../secret.txt']);
        $this->get(route('admin.payments.proof', [$order->reference, $confirmation]))->assertNotFound();
    }

    #[DataProvider('invalidProofs')]
    public function test_unsafe_or_oversized_proof_files_do_not_create_a_confirmation(string $filename, string $mime, int $size): void
    {
        Storage::fake('local');
        $order = $this->order();
        $data = $this->submission();
        $data['proof'] = UploadedFile::fake()->create($filename, $size, $mime);
        $this->actingAs($order->user)->post(route('orders.confirm-payment', $order->reference), $data)->assertSessionHasErrors('proof');
        $this->assertDatabaseCount('payment_confirmations', 0);
        $this->assertSame('pending', $order->fresh()->status);
        $this->assertCount(0, Storage::disk('local')->allFiles());
    }

    public static function invalidProofs(): array
    {
        return ['script' => ['proof.php', 'application/x-php', 1], 'svg' => ['proof.svg', 'image/svg+xml', 1], 'pdf' => ['proof.pdf', 'application/pdf', 1], 'oversized' => ['proof.jpg', 'image/jpeg', 5121]];
    }

    public function test_missing_account_prevents_submission_and_gives_clear_setup_information(): void
    {
        config(['rimba.transfer_account' => []]);
        Storage::fake('local');
        $order = $this->order(['payment_account' => null]);
        $this->actingAs($order->user)->get(route('orders.show', $order->reference))->assertOk()->assertSee('Rekening pembayaran sedang disiapkan')->assertDontSee('name="proof"', false);
        $this->post(route('orders.confirm-payment', $order->reference), $this->submission())->assertServiceUnavailable();
        $this->assertDatabaseCount('payment_confirmations', 0);
    }

    public function test_admin_can_configure_account_without_rewriting_existing_order_destination(): void
    {
        $order = $this->order();
        $admin = User::factory()->create(['is_admin' => true]);
        Log::spy();
        $this->asAdmin($admin)->get(route('admin.section', 'payments'))->assertOk()->assertSee('Rekening Pembayaran');
        $this->put(route('admin.payments.account'), ['bank_name' => 'Bank Baru', 'account_number' => '00000987654321', 'account_holder' => 'Rimba Baru', 'instructions' => 'Transfer sesuai total.'])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame('00000987654321', SiteSetting::getValue('payment_account')['account_number']);
        $this->assertSame('001234567890', $order->fresh()->payment_account['account_number']);
        Log::shouldHaveReceived('notice')->with('rimba.payment.account_updated', ['admin_id' => $admin->id, 'account_number_last_four' => '4321'])->once();
    }

    public function test_provider_webhooks_and_demo_actions_cannot_activate_manual_orders(): void
    {
        config(['rimba.payments_demo' => true, 'services.midtrans.server_key' => 'secret']);
        Http::preventStrayRequests();
        $order = $this->order();
        $this->postJson(route('payments.midtrans'), ['order_id' => $order->reference, 'status_code' => '200', 'gross_amount' => '150000.00', 'signature_key' => hash('sha512', $order->reference.'200150000.00secret')])->assertUnprocessable();
        $this->actingAs($order->user)->post(route('orders.demo.start', $order->reference))->assertUnprocessable();
        $this->post(route('orders.demo.outcome', $order->reference), ['outcome' => 'success'])->assertUnprocessable();
        $this->assertSame('pending', $order->fresh()->status);
        $this->assertFalse($order->is_demo);
        Http::assertNothingSent();
    }

    public function test_admin_orders_filter_shows_pending_proofs_for_review(): void
    {
        $order = $this->order(['status' => 'awaiting_confirmation']);
        $confirmation = PaymentConfirmation::factory()->for($order)->create(['sender_name' => 'Sari Pengirim']);
        $this->order(['status' => 'pending']);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->get(route('admin.section', ['section' => 'orders', 'payment' => 'awaiting_confirmation']))->assertOk()
            ->assertSee('Sari Pengirim')->assertSee('Setujui Pembayaran')->assertSee(route('admin.payments.proof', [$order->reference, $confirmation]), false)
            ->assertViewHas('orders', fn ($orders) => $orders->total() === 1);
    }

    public function test_viewing_an_old_order_does_not_write_or_display_an_unprepared_payment_destination(): void
    {
        $order = $this->order(['payment_account' => null]);
        $this->actingAs($order->user)->get(route('orders.show', $order->reference))->assertOk()
            ->assertSee('Tampilkan rekening transfer')->assertDontSee('001234567890')->assertDontSee('name="proof"', false);
        $this->assertNull($order->fresh()->payment_account);
    }

    public function test_preparing_the_account_freezes_the_destination_for_an_existing_order(): void
    {
        $order = $this->order(['payment_account' => null]);
        $this->actingAs($order->user)->post(route('orders.prepare-payment', $order->reference))->assertRedirect(route('orders.show', $order->reference));
        SiteSetting::create(['key' => 'payment_account', 'value' => ['bank_name' => 'Bank Baru', 'account_number' => '00000987654321', 'account_holder' => 'Rimba Baru']]);
        $this->get(route('orders.show', $order->reference))->assertOk()->assertSee('001234567890')->assertDontSee('00000987654321');
        $this->assertSame('001234567890', $order->fresh()->payment_account['account_number']);
    }

    public function test_preparing_payment_is_owner_only_and_cannot_replace_an_existing_destination(): void
    {
        $order = $this->order(['payment_account' => null]);
        $this->actingAs(User::factory()->create())->post(route('orders.prepare-payment', $order->reference))->assertNotFound();
        $this->assertNull($order->fresh()->payment_account);
        $this->actingAs($order->user)->post(route('orders.prepare-payment', $order->reference), ['account_number' => '9999999999'])->assertRedirect();
        SiteSetting::create(['key' => 'payment_account', 'value' => ['bank_name' => 'Bank Baru', 'account_number' => '00000987654321', 'account_holder' => 'Rimba Baru']]);
        $this->post(route('orders.prepare-payment', $order->reference))->assertRedirect();
        $this->assertSame('001234567890', $order->fresh()->payment_account['account_number']);
    }

    public function test_an_unprepared_old_order_cannot_accept_payment_evidence(): void
    {
        Storage::fake('local');
        $order = $this->order(['payment_account' => null]);
        $this->actingAs($order->user)->post(route('orders.confirm-payment', $order->reference), $this->submission())->assertUnprocessable();
        $this->assertDatabaseCount('payment_confirmations', 0);
        $this->assertNull($order->fresh()->payment_account);
        $this->assertCount(0, Storage::disk('local')->allFiles());
    }

    public function test_a_valid_image_over_the_size_limit_is_rejected(): void
    {
        Storage::fake('local');
        $order = $this->order();
        $data = $this->submission();
        $data['proof']->size(5121);
        $this->actingAs($order->user)->post(route('orders.confirm-payment', $order->reference), $data)->assertSessionHasErrors('proof');
        $this->assertDatabaseCount('payment_confirmations', 0);
        $this->assertCount(0, Storage::disk('local')->allFiles());
    }

    public function test_empty_sender_and_future_transfer_date_cannot_be_submitted(): void
    {
        Storage::fake('local');
        $order = $this->order();
        $data = $this->submission();
        $data['sender_name'] = '   ';
        $data['transferred_at'] = today()->addDay()->format('Y-m-d');
        $this->actingAs($order->user)->post(route('orders.confirm-payment', $order->reference), $data)->assertSessionHasErrors(['sender_name', 'transferred_at']);
        $this->assertDatabaseCount('payment_confirmations', 0);
        $this->assertSame('pending', $order->fresh()->status);
    }

    public function test_customer_upload_requires_login_and_verified_email(): void
    {
        $order = $this->order(['user_id' => User::factory()->unverified()->create()->id]);
        $url = route('orders.confirm-payment', $order->reference);
        $this->post($url, $this->submission())->assertRedirect(route('login'));
        $this->actingAs($order->user)->post($url, $this->submission())->assertRedirect(route('verification.notice'));
        $this->assertDatabaseCount('payment_confirmations', 0);
    }

    public function test_manual_charge_and_sync_cannot_call_the_payment_provider(): void
    {
        config(['services.midtrans.server_key' => 'secret']);
        Http::preventStrayRequests();
        $order = $this->order();
        $this->actingAs($order->user)->post(route('orders.pay', $order->reference))->assertUnprocessable();
        $this->post(route('orders.sync', $order->reference))->assertUnprocessable();
        Http::assertNothingSent();
        $this->assertSame('pending', $order->fresh()->status);
    }

    public function test_admin_cannot_mark_an_order_paid_without_a_submitted_confirmation(): void
    {
        $order = $this->order();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->patch(route('admin.payments.review', $order->reference), ['confirmation_id' => 999, 'decision' => 'approve'])->assertUnprocessable();
        $this->assertSame('pending', $order->fresh()->status);
        $this->assertNull($order->paid_at);
    }

    public function test_payment_account_fields_are_validated_and_rendered_as_text(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $this->asAdmin($admin)->put(route('admin.payments.account'), ['bank_name' => '', 'account_number' => '123abc', 'account_holder' => ''])->assertSessionHasErrors(['bank_name', 'account_number', 'account_holder']);
        $this->assertDatabaseMissing('site_settings', ['key' => 'payment_account']);
        $order = $this->order(['payment_account' => array_replace(config('rimba.transfer_account'), ['account_holder' => '<script>alert(1)</script>'])]);
        $this->actingAs($order->user, 'web')->get(route('orders.show', $order->reference))->assertOk()
            ->assertSee('&lt;script&gt;alert(1)&lt;/script&gt;', false)->assertDontSee('<script>alert(1)</script>', false);
    }

    public function test_ordering_guide_explains_manual_confirmation_even_if_demo_flag_is_set(): void
    {
        config(['rimba.payments_demo' => true]);
        $this->get('/panduan-pemesanan')->assertOk()->assertSee('Admin memeriksa dana masuk secara manual')->assertDontSee('pembayaran QRIS')->assertDontSee('tanpa uang sungguhan');
        $this->get('/')->assertOk()->assertSee('Admin memeriksa dana masuk secara manual')->assertDontSee('pembayaran dengan QRIS');
    }

    private function order(array $attributes = []): Order
    {
        return Order::factory()->create($attributes + ['status' => 'pending', 'paid_at' => null, 'payment_type' => 'manual_transfer', 'is_demo' => false, 'payment_account' => config('rimba.transfer_account')]);
    }

    private function submission(): array
    {
        return ['sender_name' => 'Sari Pengirim', 'transferred_at' => today()->format('Y-m-d'), 'proof' => UploadedFile::fake()->createWithContent('bukti.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='))];
    }
}
