<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class InvitationMediaTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_built_master_loads_the_shared_media_scheduler_before_rendering(): void
    {
        foreach (array_keys(app(WorkspaceThemeCatalog::class)->choices()) as $key) {
            if ($key === 'timeless-romance') {
                continue;
            }
            $html = $this->get(route('renderers.show', $key))->assertOk()->getContent();
            $this->assertStringContainsString('data-invitation-media data-template="'.$key.'"', $html);
            $this->assertLessThan(strpos($html, '/renderer.js'), strpos($html, '/invitation-media.js'));
        }
    }

    #[TestWith(['warm-narrative'])]
    #[TestWith(['noir-vow'])]
    #[TestWith(['prada-melati'])]
    #[TestWith(['jardin-reverie-scroll'])]
    #[TestWith(['sienna-tapestry'])]
    public function test_published_customer_photos_remain_connected_to_the_integrated_media_scheduler(string $key): void
    {
        Storage::fake('local');
        $this->artisan('rimba:themes-sync', ['--theme' => [$key]])->assertSuccessful();
        $theme = Theme::where('slug', $key)->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = ['photos' => null, 'story' => true, 'video' => true, 'custom_music' => true, 'custom_style' => true];
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $media = [];
        foreach (['bride_photo', 'groom_photo', 'cover_photo', 'photo', 'photo', 'photo'] as $index => $kind) {
            $path = 'invitations/'.$invitation->id.'/photo-'.$index.'.webp';
            Storage::disk('local')->put($path, File::get(public_path('assets/hero-couple.webp')));
            $media[] = ['kind' => $kind, 'path' => $path];
        }
        $invitation->update(['media' => $media]);
        $public = $this->get(route('invitations.show', $invitation->slug))->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($public->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $settings = json_decode($document->getElementById('rimba-renderer-config')->textContent, true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame(route('invitations.media', [$invitation, 0]), $settings['config']['couple']['bride']['photo']);
        $frame = $this->get($settings['url'])->assertOk()->assertSee('data-invitation-media', false);
        $first = $this->get($settings['config']['couple']['bride']['photo'])->assertOk();
        $this->get($settings['config']['couple']['bride']['photo'], ['If-None-Match' => $first->headers->get('ETag')])->assertStatus(304);
        if (getenv('RIMBA_MEDIA_FIXTURES') === '1') {
            $directory = storage_path('framework/testing/invitation-media');
            File::ensureDirectoryExists($directory);
            File::put($directory.'/'.$key.'.json', json_encode(['html' => $public->getContent(), 'frame' => $frame->getContent(), 'settings' => $settings], JSON_THROW_ON_ERROR));
        }
    }
}
