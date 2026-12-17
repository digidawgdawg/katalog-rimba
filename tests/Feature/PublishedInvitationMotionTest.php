<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Vite;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class PublishedInvitationMotionTest extends TestCase
{
    use RefreshDatabase;

    #[TestWith(['1', true])]
    #[TestWith(['0', false])]
    #[TestWith(['', null])]
    public function test_every_master_preserves_saved_motion_in_private_and_public_readers(string $choice, ?bool $expected): void
    {
        if (getenv('RIMBA_PUBLISHED_MOTION_FIXTURES') === '1') {
            Vite::useHotFile(storage_path('framework/testing/published-motion-no-dev.hot'));
        }
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $keys = array_keys(app(WorkspaceThemeCatalog::class)->choices());

        foreach (Theme::whereIn('slug', $keys)->get() as $theme) {
            $invitation = Invitation::factory()->for($theme)->create();
            $snapshot = $invitation->order->plan_snapshot;
            $snapshot['limits'] = array_replace($snapshot['limits'], [
                'photos' => null, 'story' => true, 'video' => true, 'custom_music' => true, 'custom_style' => true,
            ]);
            $invitation->order->update(['plan_snapshot' => $snapshot]);
            $this->actingAs($invitation->user);
            $input = array_replace($invitation->details, ['animation' => $choice]);

            $this->put(route('invitations.update', $invitation), $input)->assertRedirect()->assertSessionHasNoErrors();
            $this->post(route('invitations.publish', $invitation))->assertRedirect()->assertSessionHasNoErrors();
            $stored = $invitation->fresh()->details;
            if ($theme->slug === 'timeless-romance') {
                $motion = $expected === false ? 'off' : 'on';
                foreach ([route('invitations.preview', $invitation), route('invitations.show', $invitation->slug)] as $url) {
                    $this->get($url)->assertOk()->assertSee('data-motion="'.$motion.'"', false);
                }
                $this->assertSame($stored, $invitation->fresh()->details, $theme->slug);

                continue;
            }
            $private = $this->settings($this->get(route('invitations.preview', $invitation))->assertOk()->getContent(), $theme->slug);
            $public = $this->settings($this->get(route('invitations.show', $invitation->slug))->assertOk()->getContent(), $theme->slug);

            $this->assertSame($expected, $private['style']['animation'], $theme->slug);
            $this->assertSame($expected, $public['style']['animation'], $theme->slug);
            $this->assertSame($expected !== false, $private['style']['decorations'], $theme->slug);
            $this->assertSame($expected !== false, $public['style']['decorations'], $theme->slug);
            $this->assertSame('private', $private['mode'], $theme->slug);
            $this->assertSame('public', $public['mode'], $theme->slug);
            $this->assertNull($private['rsvpEndpoint'], $theme->slug);
            $this->assertSame(route('rsvp.store', $invitation->slug), $public['rsvpEndpoint'], $theme->slug);
            $this->assertSame($stored, $invitation->fresh()->details, $theme->slug);
        }
    }

    #[TestWith(['kenangan', false, false])]
    #[TestWith(['kisah', true, false])]
    #[TestWith(['warisan', true, true])]
    public function test_package_decoration_rights_never_disable_section_motion(string $package, bool $story, bool $premium): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $keys = array_keys(app(WorkspaceThemeCatalog::class)->choices());
        foreach (Theme::whereIn('slug', $keys)->get() as $theme) {
            $invitation = Invitation::factory()->for($theme)->create(['published_at' => now()]);
            $snapshot = $invitation->order->plan_snapshot;
            $snapshot['name'] = $package;
            $snapshot['limits'] = array_replace($snapshot['limits'], ['story' => $story, 'video' => $story, 'custom_music' => $story, 'custom_style' => $premium]);
            $invitation->order->update(['plan_snapshot' => $snapshot]);
            $this->actingAs($invitation->user);
            foreach ([route('invitations.preview', $invitation), route('invitations.show', $invitation->slug)] as $url) {
                $response = $this->get($url)->assertOk();
                if ($theme->slug === 'timeless-romance') {
                    $response->assertSee('data-motion="on"', false);

                    continue;
                }
                $settings = $this->settings($response->getContent(), $theme->slug);
                $this->assertNull($settings['style']['animation'], $package.' '.$theme->slug);
                $this->assertSame($premium, $settings['style']['decorations'], $package.' '.$theme->slug);
            }
        }
    }

    #[TestWith([false, null, 'true'])]
    #[TestWith([true, null, 'true'])]
    #[TestWith([true, false, 'false'])]
    public function test_native_saved_and_shared_invitations_keep_section_motion_without_premium_style(bool $premium, ?bool $animation, string $expected): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = $premium;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $invitation->update(['details' => array_replace($invitation->details, ['animation' => $animation])]);
        $this->actingAs($invitation->user);

        foreach ([route('invitations.preview', $invitation), route('invitations.show', $invitation->slug).'?_rimba_reader=1'] as $url) {
            $this->get($url)->assertOk()->assertSee('data-animation="'.$expected.'"', false);
        }
    }

    private function settings(string $html, string $theme): array
    {
        $this->assertSame(1, preg_match('/id="rimba-renderer-config"[^>]*>(.*?)<\/script>/s', $html, $matches), 'Missing renderer configuration: '.$theme);

        $settings = json_decode($matches[1], true, flags: JSON_THROW_ON_ERROR);
        if (getenv('RIMBA_PUBLISHED_MOTION_FIXTURES') === '1' && $settings['mode'] === 'public' && $settings['style']['animation'] === true) {
            File::ensureDirectoryExists(storage_path('framework/testing/published-motion/fixtures'));
            File::put(storage_path('framework/testing/published-motion/fixtures/'.$theme.'.json'), json_encode(['html' => $html, 'settings' => $settings, 'frame' => $this->get($settings['url'])->assertOk()->getContent()], JSON_THROW_ON_ERROR));
        }

        return $settings;
    }
}
