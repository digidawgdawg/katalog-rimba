<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class InvitationThemeApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_theme_payload_uses_saved_customer_data_without_demo_banks_or_private_fields(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $invitation = Invitation::factory()->for(Theme::where('slug', 'soft-bloom')->firstOrFail())->create(['published_at' => now()]);

        $response = $this->getJson('/api/v1/invitations/'.$invitation->slug)->assertOk()
            ->assertJsonPath('schema_version', 1)->assertJsonPath('content.templateId', 'soft-bloom')
            ->assertJsonPath('content.couple.bride.name', 'Sari')->assertJsonPath('content.couple.groom.name', 'Liber')
            ->assertJsonPath('content.events.akad.venue', 'Jakarta')->assertJsonPath('content.bankAccounts', [])
            ->assertJsonPath('content.gallery', [])->assertJsonPath('content.music.src', '')
            ->assertJsonPath('content.sections.enabled.gift', false)->assertJsonMissingPath('user_id')
            ->assertJsonMissingPath('order')->assertJsonMissingPath('email')->assertJsonMissingPath('content.couple.bride.photo_url');
        $this->assertSame(['schema_version', 'slug', 'published_at', 'content'], array_keys($response->json()));
    }

    #[TestWith(['draft'])]
    #[TestWith(['expired'])]
    #[TestWith(['unpaid'])]
    public function test_unavailable_invitations_return_404_without_a_demo_payload(string $state): void
    {
        $invitation = Invitation::factory()->create(['published_at' => $state === 'draft' ? null : now(), 'expires_at' => $state === 'expired' ? now()->subMinute() : null]);
        if ($state === 'unpaid') {
            $invitation->order->update(['status' => 'pending', 'paid_at' => null]);
        }
        $this->getJson('/api/v1/invitations/'.$invitation->slug)->assertNotFound()->assertJsonMissingPath('content');
        $this->postJson('/api/v1/invitations/'.$invitation->slug.'/rsvp', ['name' => 'Budi', 'attendance' => 'yes', 'guests' => 1])->assertNotFound();
        $this->assertDatabaseCount('guest_responses', 0);
    }

    public function test_theme_payload_enforces_package_snapshot_even_for_legacy_data(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $invitation = Invitation::factory()->for(Theme::where('slug', 'soft-bloom')->firstOrFail())->create(['published_at' => now()]);
        $invitation->update(['details' => $invitation->details + ['story' => 'Cerita premium', 'reception_venue' => 'Resepsi premium', 'inviting' => 'Keluarga premium']]);

        $this->getJson('/api/v1/invitations/'.$invitation->slug)->assertOk()
            ->assertJsonPath('content.loveStory', [])->assertJsonPath('content.sections.enabled.lovestory', false)
            ->assertJsonPath('content.sections.enabled.resepsi', false)->assertJsonPath('content.turutMengundang', []);
    }

    public function test_api_rsvp_is_saved_in_the_customer_dashboard(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now()]);

        $this->postJson('/api/v1/invitations/'.$invitation->slug.'/rsvp', ['name' => 'Budi', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia!'])
            ->assertCreated()->assertJsonPath('message', 'Konfirmasi kehadiran berhasil disimpan.');

        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Budi', 'guests' => 2]);
        $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Budi')->assertSee('Selamat berbahagia!');
    }

    public function test_invalid_api_rsvp_is_rejected_and_repeated_submissions_are_limited(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $url = '/api/v1/invitations/'.$invitation->slug.'/rsvp';
        $this->postJson($url, ['name' => '', 'attendance' => 'invalid', 'guests' => 11])->assertUnprocessable()->assertJsonValidationErrors(['name', 'attendance', 'guests']);
        $this->assertDatabaseCount('guest_responses', 0);
        for ($i = 0; $i < 4; $i++) {
            $this->postJson($url, ['name' => 'Budi', 'attendance' => 'yes', 'guests' => 1])->assertCreated();
        }
        $this->postJson($url, ['name' => 'Budi', 'attendance' => 'yes', 'guests' => 1])->assertTooManyRequests();
        $this->assertDatabaseCount('guest_responses', 4);
    }

    public function test_viewing_an_invitation_does_not_consume_the_guests_rsvp_allowance(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        for ($i = 0; $i < 6; $i++) {
            $this->getJson('/api/v1/invitations/'.$invitation->slug)->assertOk();
        }

        $this->postJson('/api/v1/invitations/'.$invitation->slug.'/rsvp', ['name' => 'Budi', 'attendance' => 'yes', 'guests' => 1])->assertCreated();

        $this->assertDatabaseCount('guest_responses', 1);
    }
}
