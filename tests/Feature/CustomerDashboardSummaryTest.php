<?php

namespace Tests\Feature;

use App\Models\GuestResponse;
use App\Models\Invitation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CustomerDashboardSummaryTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_paid_simulation_that_no_longer_has_access_is_not_labelled_paid_or_sent_to_payment(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->order->update(['is_demo' => true, 'status' => 'paid']);

        $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()
            ->assertSee('Simulasi · Tidak aktif')->assertSee('Pesanan simulasi ini tidak lagi aktif.')
            ->assertDontSee('Lunas')->assertDontSee('Lihat Pembayaran')
            ->assertDontSee('data-customer-section-menu', false);
    }

    public function test_an_unpaid_order_keeps_one_payment_action(): void
    {
        config(['rimba.payments_enabled' => true]);
        $invitation = Invitation::factory()->create();
        $invitation->order->update(['status' => 'pending', 'paid_at' => null]);

        $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()
            ->assertSee('Menunggu pembayaran')->assertSee('Lihat Pembayaran')
            ->assertSee(route('orders.show', $invitation->order->reference));
    }

    public function test_a_published_invitation_shows_guest_responses_share_actions_and_its_active_period(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'first_published_at' => now(), 'expires_at' => now()->addDays(10)]);
        GuestResponse::factory()->for($invitation)->create(['attendance' => 'yes', 'guests' => 3]);
        GuestResponse::factory()->for($invitation)->create(['attendance' => 'yes', 'guests' => 1, 'message' => null]);
        GuestResponse::factory()->for($invitation)->create(['attendance' => 'no']);

        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()
            ->assertSee('Bagikan Undangan')->assertSee('Salin tautan')
            ->assertSee('data-copy-text="'.route('invitations.show', $invitation->slug).'"', false)
            ->assertSee('Berakhir dalam 10 hari')->assertSee('4 orang')
            ->assertSee('Lihat RSVP dan ucapan: 2 hadir, 1 tidak hadir, 2 ucapan');

        $xpath = $this->xpath($response->getContent());
        $this->assertSame(0, $xpath->query('//*[contains(@class,"customer-invitation-actions")]//a[contains(@href,"#responses") or contains(@href,"#share")]')->length, 'responses and sharing live in the section menu, not twice on the card');
        $this->assertSame(1, $xpath->query('//article//section[@data-customer-section-menu]')->length, 'the section menu belongs to its invitation card');
    }

    public function test_section_menu_is_grouped_like_the_editor_and_marks_missing_required_data(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->update(['details' => array_replace($invitation->details, ['venue' => ''])]);

        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk();
        $xpath = $this->xpath($response->getContent());

        $groups = [];
        foreach ($xpath->query('//details[@data-dashboard-group]') as $group) {
            $groups[] = $group->getAttribute('data-dashboard-group');
        }
        $this->assertSame(['data', 'media', 'appearance', 'guests'], $groups);
        $this->assertSame('required', $xpath->query('//a[contains(@href,"#event")]//em[@data-state]')->item(0)?->getAttribute('data-state'));
        $this->assertSame('done', $xpath->query('//a[contains(@href,"#cover")]//em[@data-state]')->item(0)?->getAttribute('data-state'));
        $this->assertSame('true', $xpath->query('//details[@data-dashboard-group="data"]')->item(0)->getAttribute('data-needs-attention'));
    }

    public function test_the_card_uses_the_customers_own_photo_when_one_exists(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        Storage::disk('local')->put('invitations/'.$invitation->id.'/first.jpg', 'photo');
        $invitation->update(['media' => [
            ['kind' => 'cover_photo', 'path' => 'invitations/'.$invitation->id.'/missing.jpg'],
            ['kind' => 'video', 'path' => 'invitations/'.$invitation->id.'/clip.mp4'],
            ['kind' => 'photo', 'path' => 'invitations/'.$invitation->id.'/first.jpg'],
        ]]);

        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()->assertDontSee('Contoh desain');
        $image = $this->xpath($response->getContent())->query('//img[contains(@class,"customer-invitation-cover")]')->item(0);
        $this->assertSame(route('invitations.media', [$invitation, 2]), $image->getAttribute('src'), 'a photo whose file is missing is skipped');
    }

    public function test_the_card_falls_back_to_the_design_sample_when_no_photo_file_exists(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $invitation->update(['media' => [['kind' => 'cover_photo', 'path' => 'invitations/'.$invitation->id.'/missing.jpg']]]);

        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()->assertSee('Contoh desain');
        $image = $this->xpath($response->getContent())->query('//img[contains(@class,"customer-invitation-cover")]')->item(0);
        $this->assertSame($invitation->theme->catalogPreviewUrl(), $image?->getAttribute('src'));
    }

    public function test_returning_customers_are_not_offered_a_second_order_and_find_the_review_below_their_invitations(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'first_published_at' => now()]);

        // One account owns one invitation (OrderController::store), so the dashboard must not lead to a checkout that refuses them.
        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()->assertDontSee('Pesan undangan baru')
            ->assertDontSee('href="'.route('catalog').'"', false);
        $xpath = $this->xpath($response->getContent());
        $this->assertSame(0, $xpath->query('//*[contains(@class,"customer-dashboard-heading")]//a[@href="#review"]')->length);
        $this->assertSame(1, $xpath->query('//*[contains(@class,"customer-review-prompt")]/a[@href="#review"]')->length);
    }

    private function xpath(string $html): \DOMXPath
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);

        return new \DOMXPath($document);
    }
}
