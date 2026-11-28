<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\MusicTrack;
use App\Models\Plan;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class UploadAndLinkSecurityTest extends TestCase
{
    use RefreshDatabase;

    /** @var list<UploadedFile> */
    private array $fixtures = [];

    private function upload(string $filename, string $content): UploadedFile
    {
        $fixture = UploadedFile::fake()->createWithContent($filename, $content);
        $this->fixtures[] = $fixture;

        return new UploadedFile($fixture->getPathname(), $filename, null, null, true);
    }

    /** @return array<string, mixed> */
    private function input(Invitation $invitation): array
    {
        return ['bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Hari Kami', 'theme_id' => $invitation->theme_id];
    }

    private function png(string $filename): UploadedFile
    {
        return $this->upload($filename, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='));
    }

    public function test_the_editor_accepts_supported_google_maps_and_instagram_links(): void
    {
        $invitation = Invitation::factory()->create();
        $data = $this->input($invitation) + ['map_url' => 'https://maps.app.goo.gl/example', 'instagram' => 'https://www.instagram.com/rimba/'];
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, $data)->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame($data['map_url'], $invitation->fresh()->details['map_url']);
        $this->assertSame($data['instagram'], $invitation->fresh()->details['instagram']);
    }

    public function test_untrusted_link_hosts_credentials_ports_and_schemes_are_rejected(): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user);
        foreach ([
            ['map_url', 'https://attacker.example.test/maps'],
            ['map_url', 'https://www.google.com.attacker.example.test/maps'],
            ['map_url', 'https://www.google.com/url?url=https://attacker.example.test'],
            ['map_url', 'https://www.google.com/maps/%2e%2e/url?url=https://attacker.example.test'],
            ['map_url', 'https://user:password@www.google.com/maps'],
            ['map_url', 'https://www.google.com:8443/maps'],
            ['instagram', 'https://instagram.com.attacker.example.test/profile'],
            ['instagram', 'javascript:alert(1)'],
        ] as [$field, $url]) {
            $this->put('/invitations/'.$invitation->id, $this->input($invitation) + [$field => $url])->assertSessionHasErrors($field);
        }
        $this->assertArrayNotHasKey('map_url', $invitation->fresh()->details);
        $this->assertArrayNotHasKey('instagram', $invitation->fresh()->details);
    }

    public function test_a_real_image_with_an_html_extension_is_rejected_by_the_editor(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, $this->input($invitation) + ['photos' => [$this->png('payload.html')]])->assertSessionHasErrors('photos.0');
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_php_and_svg_content_cannot_be_disguised_as_a_photo(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user);
        foreach (['<?php echo 1;', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'] as $content) {
            $this->put('/invitations/'.$invitation->id, $this->input($invitation) + ['photos' => [$this->upload('photo.jpg', $content)]])->assertSessionHasErrors('photos.0');
        }
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_a_hero_image_with_an_executable_extension_is_rejected(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/content', [
            '_content_section' => 'hero', 'content' => ['hero_title' => 'Pembuka'], 'hero_image' => $this->png('hero.html'),
        ])->assertSessionHasErrors('hero_image');
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_a_music_upload_with_an_executable_extension_is_rejected(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/music', [
            'name' => 'Lagu Pilihan', 'music' => UploadedFile::fake()->create('track.html', 100, 'audio/mpeg'),
        ])->assertSessionHasErrors('music');
        $this->assertDatabaseCount('music_tracks', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_an_invitation_media_reference_cannot_traverse_into_another_customer_directory(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $other = Invitation::factory()->create();
        $path = 'invitations/'.$other->id.'/private.png';
        Storage::disk('local')->put($path, 'Other customer file');
        $this->actingAs($invitation->user);
        foreach (['invitations/'.$invitation->id.'/../'.$other->id.'/private.png', 'invitations/'.$invitation->id.'/invalid'."\0".'.png'] as $reference) {
            $invitation->update(['media' => [['kind' => 'photo', 'path' => $reference]]]);
            $this->get('/invitations/'.$invitation->id.'/media/0')->assertNotFound();
            $this->delete(route('invitations.media.destroy', [$invitation, hash('sha256', $reference)]))->assertNotFound();
            Storage::disk('local')->assertExists($path);
        }
    }

    public function test_upload_abuse_is_limited_without_blocking_normal_text_edits(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user);
        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->put('/invitations/'.$invitation->id, $this->input($invitation) + ['photos' => [$this->upload('photo.jpg', '<?php echo 1;')]])->assertSessionHasErrors('photos.0');
        }
        $this->put('/invitations/'.$invitation->id, $this->input($invitation) + ['photos' => [$this->png('photo.png')]])->assertTooManyRequests();
        $this->put('/invitations/'.$invitation->id, $this->input($invitation))->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_customer_text_and_guest_wishes_are_escaped_in_the_public_invitation(): void
    {
        $script = '<script>alert(1)</script>';
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $details = $invitation->details;
        $details['bride'] = $script;
        $invitation->update(['details' => $details]);
        $this->from('/u/'.$invitation->slug)->post('/u/'.$invitation->slug.'/rsvp', [
            'name' => 'Tamu', 'attendance' => 'yes', 'guests' => 1, 'message' => $script,
        ])->assertRedirect();

        $this->get('/u/'.$invitation->slug.'?to='.rawurlencode($script))->assertOk()
            ->assertSee('&lt;script&gt;alert(1)&lt;/script&gt;', false)->assertDontSee($script, false);
    }

    public function test_legacy_untrusted_links_are_not_rendered_in_a_public_invitation(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $details = $invitation->details;
        $details['map_url'] = 'https://attacker.example.test/maps';
        $details['instagram'] = 'https://attacker.example.test/profile';
        $invitation->update(['details' => $details]);

        $this->get('/u/'.$invitation->slug)->assertOk()
            ->assertDontSee($details['map_url'], false)->assertDontSee($details['instagram'], false);
    }

    public function test_checkout_rejects_array_identifiers_without_creating_an_order(): void
    {
        $plan = Plan::factory()->create();
        $theme = Theme::factory()->create();
        $this->actingAs(User::factory()->create())->post('/checkout', [
            'plan_id' => [$plan->id], 'theme_id' => [$theme->id], 'bride' => 'Sari', 'groom' => 'Liber',
            'title' => 'Hari Kami', 'slug' => 'hari-kami', 'date_undetermined' => '1', 'whatsapp' => '6281234567890',
        ])->assertSessionHasErrors(['plan_id', 'theme_id']);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_editor_rejects_array_identifiers_without_breaking_the_preview(): void
    {
        $invitation = Invitation::factory()->create();
        $track = MusicTrack::factory()->create();
        $data = array_replace($this->input($invitation), ['theme_id' => [$invitation->theme_id], 'music_track_id' => [$track->id]]);
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, $data)->assertSessionHasErrors(['theme_id', 'music_track_id']);
        $this->get('/invitations/'.$invitation->id.'/preview')->assertOk();
    }
}
