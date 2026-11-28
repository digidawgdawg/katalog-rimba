<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\User;
use App\Services\UploadLimits;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class EditorSecurityTest extends TestCase
{
    use RefreshDatabase;

    private function input(Invitation $invitation): array
    {
        return ['bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Kisah Kami', 'theme_id' => $invitation->theme_id];
    }

    public function test_paid_editor_and_private_preview_render(): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Simpan Perubahan')
            ->assertViewHas('postMaxBytes', app(UploadLimits::class)->postMaxBytes())
            ->assertViewHas('uploadMaxBytes', UploadedFile::getMaxFilesize())
            ->assertViewHas('uploadMaxFiles', app(UploadLimits::class)->maxFiles());
        $this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->assertDontSee('action="'.route('rsvp.store', $invitation->slug).'"', false);
    }

    public function test_story_and_video_require_package_entitlements(): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, $this->input($invitation) + ['story' => 'Premium story'])->assertSessionHasErrors('story');
        $this->assertArrayNotHasKey('story', $invitation->fresh()->details);
    }

    public function test_uploaded_photo_is_private_until_publication(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=');
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, $this->input($invitation) + ['photos' => [UploadedFile::fake()->createWithContent('photo.png', $png)]])->assertRedirect()->assertSessionHasNoErrors();
        $invitation->refresh();
        $this->assertCount(1, $invitation->media);
        Storage::disk('local')->assertExists($invitation->media[0]['path']);
        $this->get('/invitations/'.$invitation->id.'/media/0')->assertOk();
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/media/0')->assertNotFound();
        $path = $invitation->media[0]['path'];
        $this->actingAs($invitation->user)->delete(route('invitations.media.destroy', [$invitation, hash('sha256', $path)]))->assertRedirect();
        Storage::disk('local')->assertMissing($path);
    }

    public function test_photo_limit_is_checked_against_existing_media(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create(['media' => array_fill(0, 15, ['kind' => 'photo', 'path' => 'invitations/placeholder.png'])]);
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=');
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, $this->input($invitation) + ['photos' => [UploadedFile::fake()->createWithContent('photo.png', $png)]])->assertSessionHasErrors('photos');
        $this->assertCount(15, $invitation->fresh()->media);
    }

    public function test_lifetime_has_no_expiry_and_expired_links_are_not_public(): void
    {
        $this->travelTo(now()->startOfSecond());
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['duration_years'] = null;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/publish')->assertRedirect();
        $this->assertNull($invitation->fresh()->expires_at);
        $this->get('/u/'.$invitation->slug)->assertOk();
        $invitation->update(['expires_at' => now()->subSecond()]);
        $this->get('/u/'.$invitation->slug)->assertNotFound();
        $this->post('/invitations/'.$invitation->id.'/publish')->assertForbidden();
    }
}
