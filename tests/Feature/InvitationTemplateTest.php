<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class InvitationTemplateTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_sees_template_previews_and_their_package_editing_rights(): void
    {
        $invitation = Invitation::factory()->create();
        $inactive = Theme::factory()->create(['is_active' => false]);

        $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk()
            ->assertSee('Hak edit paket Kenangan')
            ->assertSee('Maksimal 15 foto')
            ->assertSee('Belum termasuk dalam paket Anda')
            ->assertSee('name="theme_id"', false)
            ->assertSee(route('preview', $invitation->theme->slug))
            ->assertDontSee(route('preview', $inactive->slug));
    }

    #[TestWith([false])]
    #[TestWith([true])]
    public function test_rendering_uses_purchased_rights_even_if_stored_details_contain_premium_content(bool $private): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'media' => [
            ['kind' => 'photo', 'path' => 'invitations/photo.jpg'],
            ['kind' => 'audio', 'path' => 'invitations/music.mp3'],
            ['kind' => 'video', 'path' => 'invitations/video.mp4'],
        ]]);
        $invitation->update(['details' => $invitation->details + [
            'story' => 'Cerita premium tersimpan', 'dresscode' => 'Dresscode premium tersimpan',
            'loading_text' => 'Sapaan premium tersimpan', 'reception_venue' => 'Resepsi premium tersimpan',
            'accent' => '#aa1122', 'font_style' => 'modern', 'animation' => true,
            'inviting' => 'Keluarga premium tersimpan', 'rundown' => 'Rundown premium tersimpan',
        ]]);
        $invitation->order->plan->update(['limits' => ['story' => true, 'custom_style' => true, 'video' => true, 'custom_music' => true]]);

        $response = $private
            ? $this->actingAs($invitation->user)->get(route('invitations.preview', $invitation))
            : $this->invitationDocument(route('invitations.show', $invitation->slug));

        $response->assertOk()->assertDontSee('premium tersimpan')->assertDontSee('--invite-color:#aa1122', false)
            ->assertViewHas('audioUrl', fn (?string $url): bool => $url === null)
            ->assertViewHas('videoUrl', fn (?string $url): bool => $url === null)
            ->assertSee(route('invitations.media', [$invitation, 0]));
        $this->assertSame('Cerita premium tersimpan', $invitation->fresh()->details['story']);
    }

    public function test_warisan_customer_can_save_and_render_personalized_template(): void
    {
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['name'] = 'Warisan';
        $snapshot['limits'] = ['photos' => null, 'story' => true, 'custom_music' => true, 'video' => true, 'custom_style' => true];
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $details = ['bride' => 'Nadia', 'groom' => 'Raka', 'title' => 'Hari bahagia kami', 'story' => 'Pertemuan pertama di taman.',
            'accent' => '#284c3c', 'font_style' => 'modern', 'animation' => '1', 'rundown' => '09:00 Akad nikah'];

        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $details)
            ->assertRedirect()->assertSessionHasNoErrors();

        $this->get(route('invitations.preview', $invitation))->assertOk()->assertSee('Nadia')->assertSee('Raka')
            ->assertSee('Pertemuan pertama di taman.')->assertSee('09:00 Akad nikah')
            ->assertSee('--invite-color:#284c3c', false)->assertSee('data-font="modern"', false);
        $this->assertSame('Nadia', $invitation->fresh()->details['bride']);
    }

    public function test_template_escapes_customer_and_guest_names(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->update(['details' => array_replace($invitation->details, ['bride' => '<script>alert(1)</script>'])]);

        $this->actingAs($invitation->user)->get(route('invitations.preview', [$invitation, 'to' => '<img src=x onerror=alert(2)>']))
            ->assertOk()->assertSee('<script>alert(1)</script>')->assertSee('<img src=x onerror=alert(2)>')
            ->assertDontSee('<script>alert(1)</script>', false)->assertDontSee('<img src=x onerror=alert(2)>', false);
    }

    public function test_customer_without_photos_keeps_section_motion_without_catalog_photos_or_premium_style(): void
    {
        $invitation = Invitation::factory()->create();

        $this->actingAs($invitation->user)->get(route('invitations.preview', $invitation))->assertOk()
            ->assertDontSee('hero-couple.webp')->assertDontSee('class="invitation-cover-photo"', false)
            ->assertSee('data-animation="true"', false)
            ->assertViewHas('appearance', fn (array $appearance): bool => $appearance['palette'] === null && $appearance['fontFamily'] === null);
    }
}
