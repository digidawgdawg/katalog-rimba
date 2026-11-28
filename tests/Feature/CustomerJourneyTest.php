<?php

namespace Tests\Feature;

use App\Models\CustomerReview;
use App\Models\Invitation;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\Theme;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class CustomerJourneyTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_keeps_input_and_connects_validation_messages_to_fields(): void
    {
        config(['rimba.payments_enabled' => false]);
        $plan = Plan::factory()->create();
        $theme = Theme::factory()->create();
        $this->actingAs(User::factory()->create(), 'web')->from('/checkout')->post('/checkout', [
            'plan_id' => $plan->id, 'theme_id' => $theme->id, 'bride' => '', 'groom' => 'Liber',
            'title' => 'Perayaan Sari dan Liber', 'slug' => 'sari-liber', 'date_undetermined' => '1', 'whatsapp' => 'nomor-salah',
        ])->assertRedirect('/checkout')->assertSessionHasErrors([
            'bride' => 'Kolom Nama mempelai wanita wajib diisi.',
            'whatsapp' => 'Gunakan nomor WhatsApp yang valid, misalnya 6281234567890.',
        ]);

        $response = $this->withCookie(config('session.cookie'), session()->getId())->get('/checkout')
            ->assertOk()->assertSee('Perayaan Sari dan Liber')->assertSee('value="nomor-salah"', false);
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(1, $xpath->query('//input[@name="bride" and @aria-invalid="true" and @aria-describedby="bride-error"]')->length);
        $this->assertSame('Kolom Nama mempelai wanita wajib diisi.', $xpath->evaluate('string(//*[@id="bride-error"])'));
        $this->assertSame(1, $xpath->query('//input[@name="whatsapp" and @aria-invalid="true" and @aria-describedby="whatsapp-error"]')->length);
        $this->assertDatabaseCount('orders', 0);
        $this->saveVisualFixture('checkout-errors', $response);
    }

    public function test_checkout_summary_shows_the_selected_package_limits_without_starting_payment(): void
    {
        config(['rimba.payments_enabled' => false]);
        $this->seed(CatalogSeeder::class);

        $response = $this->actingAs(User::factory()->create(['name' => 'Sari', 'email' => 'sari@example.test']), 'web')
            ->get('/checkout?paket=kisah&tema=puspa')->assertOk()
            ->assertSee('data-summary-plan>Kisah', false)->assertSee('data-summary-theme>Puspa', false)
            ->assertSee('25 foto')->assertSee('Aktif 2 tahun sejak terbit')->assertSee('Lanjutkan ke Dashboard')
            ->assertDontSee('QRIS')->assertDontSee('data-checkout-total', false);
        $this->assertDatabaseCount('orders', 0);
        $this->saveVisualFixture('checkout', $response);
    }

    public function test_existing_owner_is_directed_to_their_invitation_instead_of_creating_another(): void
    {
        config(['rimba.payments_enabled' => false]);
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()
            ->assertSee('Periksa &amp; bagikan', false)->assertSee('Ganti Template')->assertDontSee('Buat Undangan');

        $response = $this->withSession(['site_locale' => 'en'])->get('/dashboard')->assertOk()
            ->assertSee('Review &amp; share', false)->assertSee('Change template')->assertSee('Hello,')
            ->assertDontSee('Create invitation');
        $this->saveVisualFixture('dashboard', $response);
    }

    public function test_empty_dashboard_has_one_clear_start_action(): void
    {
        $response = $this->actingAs(User::factory()->create(), 'web')->get('/dashboard')->assertOk()
            ->assertSee('Cerita Anda dimulai di sini.')->assertSee('Pilih desain')->assertSee('Cara memesan')->assertDontSee('Buat Undangan');
        $this->saveVisualFixture('dashboard-empty', $response);
    }

    public function test_home_reviews_show_couple_names_and_only_ratings_actually_provided(): void
    {
        $this->seed(CatalogSeeder::class);
        $copy = config('rimba.copy');
        $copy['reviews'] = [
            ['name' => 'Sari & Liber', 'text' => 'Kami bisa memperbarui detail acara sendiri. Membagikan undangan pun jadi lebih mudah.', 'rating' => 5],
            ['name' => 'Rani & Dimas', 'text' => 'Tamu mudah menemukan lokasi dan mengonfirmasi kehadiran. Sangat membantu persiapan kami.', 'rating' => 4],
            ['name' => 'Nadia & Arif', 'text' => 'Semua informasi hari bahagia kami tersimpan rapi dalam satu undangan.'],
        ];
        SiteSetting::create(['key' => 'homepage', 'value' => $copy]);
        foreach (array_filter($copy['reviews'], fn ($review) => isset($review['rating'])) as $review) {
            CustomerReview::factory()->create(['display_name' => $review['name'], 'text' => $review['text'], 'rating' => $review['rating'] ?? null, 'status' => 'approved', 'reviewed_at' => now()]);
        }
        CustomerReview::factory()->create(['text' => 'Ulasan yang masih menunggu moderasi.', 'status' => 'pending']);

        $response = $this->get('/')->assertOk()->assertSeeInOrder(['Sari &amp; Liber', '5 dari 5 bintang', $copy['reviews'][0]['text']], false)
            ->assertSee('5 dari 5 bintang')->assertSee('4 dari 5 bintang')->assertDontSee('Belum ada penilaian')->assertDontSee('Nadia &amp; Arif', false)
            ->assertSee('data-review-interval="3500"', false)
            ->assertDontSee('data-review-controls', false)->assertDontSee('data-review-position', false)
            ->assertDontSee('Ulasan yang masih menunggu moderasi.')
            ->assertDontSee('5 / 5')->assertDontSee('4 / 5');
        $this->saveVisualFixture('home-reviews', $response);
    }

    public function test_the_review_component_does_not_invent_a_rating_for_an_unrated_record(): void
    {
        $this->blade('<x-review-stream :reviews="$reviews" />', ['reviews' => [['name' => 'Nadia & Arif', 'text' => 'Rincian acara mudah dibaca.']]])
            ->assertSee('Nadia &amp; Arif', false)->assertSee('Belum ada penilaian')
            ->assertDontSee('5 dari 5 bintang')->assertDontSee('class="review-stars"', false);
    }

    private function saveVisualFixture(string $name, TestResponse $response): void
    {
        if (getenv('RIMBA_VISUAL_FIXTURES') !== '1') {
            return;
        }

        File::ensureDirectoryExists(storage_path('screenshots'));
        File::put(storage_path('screenshots/'.$name.'-fixture.html'), $response->getContent());
    }
}
