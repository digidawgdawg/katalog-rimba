<?php

namespace Tests\Feature;

use App\Models\CustomerReview;
use App\Models\Invitation;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class CustomerReviewTest extends TestCase
{
    use RefreshDatabase;

    #[TestWith([null])]
    #[TestWith(['pending'])]
    #[TestWith(['hidden'])]
    public function test_homepage_keeps_the_reviews_section_when_no_review_is_public(?string $status): void
    {
        if ($status !== null) {
            CustomerReview::factory()->create(['status' => $status, 'text' => 'Ulasan yang belum boleh tampil.']);
        }

        $response = $this->get('/')->assertOk()
            ->assertSee('id="review"', false)
            ->assertSee('Ulasan pelanggan akan tampil di sini setelah disetujui.')
            ->assertSee(route('dashboard'), false)
            ->assertDontSee('Ulasan yang belum boleh tampil.')
            ->assertDontSee('data-review-carousel', false)
            ->assertDontSee('data-review-card', false);

        if (getenv('RIMBA_VISUAL_FIXTURES') === '1' && $status === null) {
            $this->writeVisualFixture(storage_path('screenshots/home-reviews-empty.html'), $response->getContent());
        }
    }

    public function test_empty_homepage_reviews_section_uses_the_selected_language(): void
    {
        $this->get('/en')->assertOk()->assertSee('Customer reviews will appear here once approved.')
            ->assertSee('Share your experience')->assertDontSee('Ulasan pelanggan akan tampil di sini setelah disetujui.');
    }

    public function test_published_paying_customer_can_submit_a_review_that_waits_for_approval(): void
    {
        $invitation = $this->publishedInvitation();
        $dashboard = $this->actingAs($invitation->user)->get('/dashboard')->assertOk()->assertSee('Berikan Ulasan')->assertSee('name="rating"', false);
        $document = new \DOMDocument;
        $document->loadHTML($dashboard->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        foreach (['review-display-name', 'review-rating', 'review-text', 'review-consent'] as $id) {
            $control = $document->getElementById($id);
            $this->assertNotNull($control);
            $description = $document->getElementById($control->getAttribute('aria-describedby'));
            $this->assertNotNull($description, $id);
            $this->assertNotSame('', trim($description->textContent), $id);
        }
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('screenshots'));
            $this->writeVisualFixture(storage_path('screenshots/customer-review-fixture.html'), $dashboard->getContent());
        }
        $this->post(route('reviews.store', $invitation), $this->input() + ['status' => 'approved', 'user_id' => 999, 'reviewed_by' => $invitation->user_id])->assertRedirect(route('dashboard').'#review');
        $this->assertDatabaseHas('customer_reviews', ['user_id' => $invitation->user_id, 'invitation_id' => $invitation->id, 'rating' => 4, 'status' => 'pending', 'reviewed_by' => null, 'revision' => 1]);
        $this->assertNotNull(CustomerReview::sole()->consented_at);
        $this->get('/')->assertOk()->assertDontSee('Pelayanan Rimba sangat membantu persiapan kami.');
        $this->get('/dashboard')->assertOk()->assertSee('Menunggu persetujuan')->assertSee('Pelayanan Rimba sangat membantu persiapan kami.');
    }

    public function test_submission_requires_login_and_verified_email(): void
    {
        $invitation = $this->publishedInvitation();
        $this->post(route('reviews.store', $invitation), $this->input())->assertRedirect(route('login'));
        $user = User::factory()->unverified()->create();
        $invitation->update(['user_id' => $user->id]);
        $invitation->order->update(['user_id' => $user->id]);
        $this->actingAs($user)->post(route('reviews.store', $invitation), $this->input())->assertRedirect(route('verification.notice'));
        $this->assertDatabaseCount('customer_reviews', 0);
    }

    #[TestWith(['demo'])]
    #[TestWith(['draft'])]
    #[TestWith(['refunded'])]
    #[TestWith(['foreign-order-owner'])]
    public function test_dashboard_finds_an_eligible_invitation_after_an_older_ineligible_one(string $reason): void
    {
        $older = $this->publishedInvitation();
        if ($reason === 'draft') {
            $older->update(['published_at' => null, 'first_published_at' => null]);
        } else {
            $older->order->update(match ($reason) {
                'demo' => ['is_demo' => true],
                'refunded' => ['status' => 'refunded'],
                'foreign-order-owner' => ['user_id' => User::factory()->create()->id],
            });
        }
        $eligible = $this->publishedInvitation();
        $eligible->update(['user_id' => $older->user_id]);
        $eligible->order->update(['user_id' => $older->user_id]);
        $dashboard = $this->actingAs($older->user)->get(route('dashboard'))->assertOk()
            ->assertViewHas('canReview', true)
            ->assertViewHas('reviewInvitation', fn (Invitation $invitation): bool => $invitation->id === $eligible->id)
            ->assertSee('Beri Penilaian');
        $document = new \DOMDocument;
        $document->loadHTML($dashboard->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(1, $xpath->query('//a[@data-customer-review-trigger and @href="#review" and not(ancestor::details)]')->length);
        $this->post(route('reviews.store', $eligible), $this->input())->assertRedirect(route('dashboard').'#review');
        $this->assertDatabaseHas('customer_reviews', ['user_id' => $older->user_id, 'invitation_id' => $eligible->id, 'status' => 'pending']);
        if ($reason === 'demo') {
            $this->reviewFixture('eligible', $dashboard->getContent());
        }
    }

    public function test_dashboard_keeps_the_existing_review_attached_to_its_eligible_invitation(): void
    {
        $review = CustomerReview::factory()->create();
        $newer = $this->publishedInvitation();
        $newer->update(['user_id' => $review->user_id]);
        $newer->order->update(['user_id' => $review->user_id]);
        $dashboard = $this->actingAs($review->user)->get(route('dashboard'))->assertOk()
            ->assertViewHas('reviewInvitation', fn (Invitation $invitation): bool => $invitation->id === $review->invitation_id)
            ->assertSee('Lihat Penilaian')->assertSee('Menunggu persetujuan');
        $this->reviewFixture('existing', $dashboard->getContent());
    }

    public function test_demo_only_customers_can_find_the_rating_explanation_without_submitting_a_public_review(): void
    {
        $invitation = $this->publishedInvitation();
        $invitation->order->update(['is_demo' => true]);
        $dashboard = $this->actingAs($invitation->user)->get(route('dashboard'))->assertOk()
            ->assertViewHas('canReview', false)->assertSee('Info Penilaian')
            ->assertSee('Pesanan simulasi tidak dapat mengirim ulasan pelanggan.')
            ->assertDontSee('name="rating"', false);
        $this->post(route('reviews.store', $invitation), $this->input())->assertForbidden();
        $this->assertDatabaseCount('customer_reviews', 0);
        $this->reviewFixture('demo', $dashboard->getContent());
    }

    public function test_review_entry_is_available_even_when_its_invitation_is_on_a_different_dashboard_page(): void
    {
        $eligible = $this->publishedInvitation();
        for ($index = 0; $index < 11; $index++) {
            $draft = Invitation::factory()->create(['user_id' => $eligible->user_id]);
            $draft->order->update(['user_id' => $eligible->user_id]);
        }
        $this->actingAs($eligible->user)->get(route('dashboard'))->assertOk()
            ->assertViewHas('orders', fn ($orders): bool => $orders->hasPages())
            ->assertViewHas('reviewInvitation', fn (Invitation $invitation): bool => $invitation->id === $eligible->id)
            ->assertSee('Beri Penilaian')->assertSee(route('reviews.store', $eligible), false);
    }

    #[TestWith([false, 'Leave a Review'])]
    #[TestWith([true, 'About Reviews'])]
    public function test_review_entry_and_demo_explanation_follow_the_selected_dashboard_language(bool $demo, string $label): void
    {
        $invitation = $this->publishedInvitation();
        $invitation->order->update(['is_demo' => $demo]);
        $dashboard = $this->actingAs($invitation->user)->withSession(['site_locale' => 'en'])->get(route('dashboard'))->assertOk()->assertSee($label);
        if ($demo) {
            $dashboard->assertSee('Simulated orders cannot submit customer reviews.')->assertDontSee('name="rating"', false);
        }
    }

    #[DataProvider('ineligibleCustomers')]
    public function test_customers_without_real_published_paid_invitations_cannot_submit(string $status, bool $demo, bool $published): void
    {
        config(['rimba.payments_demo' => true]);
        $invitation = Invitation::factory()->create(['first_published_at' => $published ? now() : null, 'published_at' => $published ? now() : null]);
        $invitation->order->update(['status' => $status, 'is_demo' => $demo]);
        $this->actingAs($invitation->user)->post(route('reviews.store', $invitation), $this->input())->assertForbidden();
        $this->get('/dashboard')->assertOk()->assertDontSee('name="rating"', false);
        $this->assertDatabaseCount('customer_reviews', 0);
    }

    public static function ineligibleCustomers(): array
    {
        return ['unpaid' => ['pending', false, true], 'demo' => ['paid', true, true], 'draft' => ['paid', false, false], 'refunded' => ['refunded', false, true], 'direct access' => ['preview', false, true]];
    }

    public function test_another_account_cannot_submit_for_an_invitation_it_does_not_own(): void
    {
        $invitation = $this->publishedInvitation();
        $this->actingAs(User::factory()->create())->post(route('reviews.store', $invitation), $this->input())->assertNotFound();
        $this->assertDatabaseCount('customer_reviews', 0);
    }

    #[DataProvider('invalidReviews')]
    public function test_review_input_requires_a_valid_rating_text_and_publication_consent(array $changes, string $field): void
    {
        $invitation = $this->publishedInvitation();
        $this->actingAs($invitation->user)->post(route('reviews.store', $invitation), array_replace($this->input(), $changes))->assertSessionHasErrors($field);
        $this->assertDatabaseCount('customer_reviews', 0);
    }

    public static function invalidReviews(): array
    {
        return ['missing rating' => [['rating' => null], 'rating'], 'zero' => [['rating' => 0], 'rating'], 'too high' => [['rating' => 6], 'rating'], 'fractional' => [['rating' => 4.5], 'rating'], 'empty name' => [['display_name' => '   '], 'display_name'], 'empty text' => [['text' => '   '], 'text'], 'long text' => [['text' => str_repeat('x', 1001)], 'text'], 'no consent' => [['consent' => '0'], 'consent']];
    }

    public function test_admin_can_approve_customer_text_without_changing_it_and_hide_it_again(): void
    {
        $review = CustomerReview::factory()->create(['display_name' => 'Nadia & Arif', 'text' => 'Pengalaman asli dari pelanggan Rimba.', 'rating' => 2]);
        $admin = User::factory()->create(['is_admin' => true]);
        $queue = $this->asAdmin($admin)->get('/admin/reviews')->assertOk()->assertSee('Nadia &amp; Arif', false)->assertSee('Setujui & Tampilkan')->assertDontSee('name="text"', false);
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('screenshots'));
            $this->writeVisualFixture(storage_path('screenshots/admin-review-fixture.html'), $queue->getContent());
        }
        $this->patch(route('admin.reviews.moderate', $review), ['action' => 'approve', 'revision' => 1, 'rating' => 5, 'text' => 'Diubah admin'])->assertRedirect();
        $review->refresh();
        $this->assertSame('approved', $review->status);
        $this->assertSame($admin->id, $review->reviewed_by);
        $this->assertNotNull($review->reviewed_at);
        $this->assertSame(2, $review->rating);
        $this->assertSame('Pengalaman asli dari pelanggan Rimba.', $review->text);
        $this->get('/')->assertOk()->assertSee('Pengalaman asli dari pelanggan Rimba.')->assertSee('2 dari 5 bintang')
            ->assertSee('data-review-carousel', false)->assertDontSee('Ulasan pelanggan akan tampil di sini setelah disetujui.');
        $this->patch(route('admin.reviews.moderate', $review), ['action' => 'hide', 'revision' => 1])->assertRedirect();
        $this->assertSame('hidden', $review->fresh()->status);
        $this->get('/')->assertOk()->assertDontSee('Pengalaman asli dari pelanggan Rimba.');
    }

    public function test_customer_edit_reuses_the_review_and_requires_new_admin_approval(): void
    {
        $review = CustomerReview::factory()->create(['status' => 'approved', 'reviewed_by' => User::factory()->create(['is_admin' => true])->id, 'reviewed_at' => now()]);
        $this->actingAs($review->user)->post(route('reviews.store', $review->invitation), $this->input())->assertRedirect();
        $review->refresh();
        $this->assertDatabaseCount('customer_reviews', 1);
        $this->assertSame('pending', $review->status);
        $this->assertSame(2, $review->revision);
        $this->assertNull($review->reviewed_at);
        $this->assertNull($review->reviewed_by);
        $this->get('/')->assertOk()->assertDontSee('Pelayanan Rimba sangat membantu persiapan kami.');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->patch(route('admin.reviews.moderate', $review), ['action' => 'approve', 'revision' => 1])->assertUnprocessable();
        $this->assertSame('pending', $review->fresh()->status);
    }

    public function test_customer_cannot_moderate_reviews_even_through_an_admin_url(): void
    {
        $review = CustomerReview::factory()->create();
        $this->actingAs($review->user, 'web')->get('/admin/reviews')->assertRedirect(route('admin.login'));
        $this->patch(route('admin.reviews.moderate', $review), ['action' => 'approve', 'revision' => 1])->assertRedirect(route('admin.login'));
        $this->assertSame('pending', $review->fresh()->status);
    }

    public function test_homepage_ignores_legacy_manual_entries_and_ineligible_approved_reviews(): void
    {
        SiteSetting::create(['key' => 'homepage', 'value' => array_replace(config('rimba.copy'), ['reviews' => [['name' => 'Manual lama', 'text' => 'Ulasan yang diketik admin.', 'rating' => 5]]])]);
        $review = CustomerReview::factory()->create(['status' => 'approved', 'text' => 'Ulasan dari transaksi yang dikembalikan.']);
        $review->invitation->order->update(['status' => 'refunded']);
        $demo = CustomerReview::factory()->create(['status' => 'approved', 'text' => 'Ulasan transaksi simulasi.']);
        $demo->invitation->order->update(['is_demo' => true]);
        $this->get('/')->assertOk()->assertDontSee('Ulasan yang diketik admin.')->assertDontSee('Ulasan dari transaksi yang dikembalikan.')->assertDontSee('Ulasan transaksi simulasi.');
        $this->assertSame('Manual lama', SiteSetting::getValue('homepage')['reviews'][0]['name']);
    }

    public function test_review_content_is_escaped_in_public_and_admin_views(): void
    {
        $review = CustomerReview::factory()->create(['status' => 'approved', 'display_name' => '<script>alert(1)</script>', 'text' => '<img src=x onerror=alert(2)>']);
        $this->get('/')->assertOk()->assertSee('&lt;script&gt;alert(1)&lt;/script&gt;', false)->assertDontSee('<script>alert(1)</script>', false)->assertDontSee('<img src=x onerror=alert(2)>', false);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/reviews?status=approved')->assertOk()->assertSee('&lt;img src=x onerror=alert(2)&gt;', false)->assertDontSee('<img src=x onerror=alert(2)>', false);
    }

    public function test_old_review_settings_link_opens_moderation_and_manual_creation_is_blocked(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/content?bagian=reviews')->assertRedirect(route('admin.section', 'reviews'));
        $this->get('/admin/content')->assertOk()->assertSee(route('admin.section', 'reviews'), false)->assertDontSee('Tambah Ulasan');
        $this->put('/admin/content', ['_content_section' => 'reviews', 'content' => ['reviews' => [['name' => 'Admin', 'text' => 'Dibuat manual', 'rating' => 5]]]])->assertSessionHasErrors('_content_section');
        $this->assertDatabaseCount('customer_reviews', 0);
    }

    public function test_admin_filter_limits_the_queue_and_rejects_invalid_status(): void
    {
        CustomerReview::factory()->create(['status' => 'pending', 'text' => 'Menunggu pemeriksaan Rimba.']);
        CustomerReview::factory()->create(['status' => 'approved', 'text' => 'Sudah tampil di beranda.']);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/reviews')->assertOk()->assertSee('Menunggu pemeriksaan Rimba.')->assertDontSee('Sudah tampil di beranda.')
            ->assertViewHas('reviews', fn ($reviews) => $reviews->total() === 1);
        $this->getJson('/admin/reviews?status=invalid')->assertUnprocessable()->assertJsonValidationErrors('status');
    }

    public function test_admin_cannot_approve_a_review_after_its_order_was_refunded(): void
    {
        $review = CustomerReview::factory()->create();
        $review->invitation->order->update(['status' => 'refunded']);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->patch(route('admin.reviews.moderate', $review), ['action' => 'approve', 'revision' => 1])->assertUnprocessable();
        $this->assertSame('pending', $review->fresh()->status);
    }

    public function test_customer_can_review_a_previously_published_invitation_after_unpublishing_or_expiry(): void
    {
        $invitation = $this->publishedInvitation();
        $invitation->update(['published_at' => null, 'expires_at' => now()->subDay()]);
        $dashboard = $this->actingAs($invitation->user)->get(route('dashboard'))->assertOk()
            ->assertViewHas('canReview', true)->assertSee('Beri Penilaian')->assertSee('name="rating"', false);
        $this->reviewFixture('expired', $dashboard->getContent());
        $this->actingAs($invitation->user)->post(route('reviews.store', $invitation), $this->input())->assertRedirect();
        $this->assertDatabaseHas('customer_reviews', ['user_id' => $invitation->user_id, 'status' => 'pending']);
    }

    public function test_moderation_does_not_accept_unknown_actions_or_missing_revisions(): void
    {
        $review = CustomerReview::factory()->create();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->patch(route('admin.reviews.moderate', $review), ['action' => 'edit'])->assertSessionHasErrors(['action', 'revision']);
        $this->assertSame('pending', $review->fresh()->status);
    }

    public function test_homepage_shows_only_the_ten_latest_approved_reviews(): void
    {
        CustomerReview::factory()->create(['status' => 'approved', 'reviewed_at' => now()->subDays(2), 'text' => 'Pengalaman lama yang berada di luar daftar.']);
        CustomerReview::factory()->count(10)->create(['status' => 'approved', 'reviewed_at' => now()]);
        $this->get('/')->assertOk()->assertDontSee('Pengalaman lama yang berada di luar daftar.')
            ->assertViewHas('copy', fn (array $copy) => count($copy['reviews']) === 10);
    }

    public function test_malformed_input_can_be_corrected_in_the_dashboard_without_a_server_error(): void
    {
        $invitation = $this->publishedInvitation();
        $this->actingAs($invitation->user)->from('/dashboard')->post(route('reviews.store', $invitation), [
            'display_name' => ['invalid'], 'rating' => ['invalid'], 'text' => ['invalid'], 'consent' => ['invalid'],
        ])->assertRedirect('/dashboard')->assertSessionHasErrors(['display_name', 'rating', 'text', 'consent']);
        $this->withCookie(config('session.cookie'), session()->getId())->get('/dashboard')->assertOk()
            ->assertSee('aria-invalid="true"', false)->assertSee('Kirim Ulasan');
        $this->assertDatabaseCount('customer_reviews', 0);
    }

    private function reviewFixture(string $variant, string $html): void
    {
        if (getenv('RIMBA_REVIEW_FIXTURES') === '1') {
            $directory = storage_path('framework/testing/customer-review');
            File::ensureDirectoryExists($directory);
            $this->writeVisualFixture($directory.'/'.$variant.'.html', $html);
        }
    }

    private function publishedInvitation(): Invitation
    {
        return Invitation::factory()->create(['first_published_at' => now(), 'published_at' => now()]);
    }

    private function input(): array
    {
        return ['display_name' => 'Sari & Liber', 'rating' => 4, 'text' => 'Pelayanan Rimba sangat membantu persiapan kami.', 'consent' => '1'];
    }
}
