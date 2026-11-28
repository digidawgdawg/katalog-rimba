<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Services\MasterTemplatePackage;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class PublishedRendererFreshnessTest extends TestCase
{
    use RefreshDatabase;

    private string $originalPublic;

    private string $fixturePublic;

    private string $bundle;

    private Theme $variant;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        $this->originalPublic = public_path();
        $this->fixturePublic = storage_path('framework/testing/renderer-freshness-'.Str::uuid());
        $this->bundle = $this->fixturePublic.'/assets/renderers/minimalis-burgundy';
        File::ensureDirectoryExists($this->bundle.'/images');
        File::copy($this->originalPublic.'/assets/invitation-media.js', $this->fixturePublic.'/assets/invitation-media.js');
        File::put($this->bundle.'/renderer.json', json_encode(['templateId' => 'minimalis-burgundy', 'kind' => 'integrated', 'bodyClass' => 'h-full']));
        File::put($this->bundle.'/renderer.js', 'window.currentMasterMotion = true;');
        File::put($this->bundle.'/renderer.css', '.master { opacity: 1; }');
        File::put($this->bundle.'/images/new-motion.webp', 'new approved ornament');
        File::ensureDirectoryExists($this->fixturePublic.'/assets/fonts');
        File::put($this->fixturePublic.'/assets/fonts/new-font.woff2', 'new approved font');
        app()->usePublicPath($this->fixturePublic);

        $config = app(WorkspaceThemeCatalog::class)->definition('minimalis-burgundy')['sample'];
        $config['theme']['colors']['accent'] = '#123456';
        $directory = 'templates/'.Str::uuid();
        $files = ['renderer.js', 'renderer.css', 'invitation.config.json', 'public/images/custom.webp'];
        Storage::disk('local')->put($directory.'/renderer.js', 'window.oldSnapshotMotion = true;');
        Storage::disk('local')->put($directory.'/renderer.css', '.old-snapshot { opacity: 0; }');
        Storage::disk('local')->put($directory.'/invitation.config.json', json_encode($config));
        Storage::disk('local')->put($directory.'/public/images/custom.webp', 'custom customer ornament');
        $this->variant = Theme::factory()->create(['template_package' => ['source' => 'master', 'theme_id' => 'minimalis-burgundy', 'directory' => $directory, 'files' => $files]]);
    }

    protected function tearDown(): void
    {
        app()->usePublicPath($this->originalPublic);
        $root = realpath(storage_path('framework/testing'));
        $target = realpath($this->fixturePublic);
        if ($root && $target && str_starts_with($target, $root.DIRECTORY_SEPARATOR.'renderer-freshness-')) {
            File::deleteDirectory($target);
        }
        parent::tearDown();
    }

    private function version(string $html): string
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $renderer = (new \DOMXPath($document))->query('//script[contains(@src, "renderer.js")]')->item(0);
        parse_str(parse_url(html_entity_decode($renderer->getAttribute('src')), PHP_URL_QUERY), $query);

        return $query['v'];
    }

    public function test_css_only_master_updates_change_the_asset_revision_even_when_timestamps_are_preserved(): void
    {
        $first = $this->get('/renderers/minimalis-burgundy')->assertOk();
        $version = $this->version($first->getContent());
        $path = $this->bundle.'/renderer.css';
        $stamp = filemtime($path);
        File::put($path, '.master { opacity: 0; }');
        touch($path, $stamp);
        clearstatcache(true, $path);

        $second = $this->get('/renderers/minimalis-burgundy')->assertOk();
        $this->assertNotSame($version, $this->version($second->getContent()));
        $second->assertHeader('Cache-Control', 'no-store, private');
    }

    public function test_imported_variants_follow_current_master_motion_and_keep_their_own_palette(): void
    {
        $this->get(route('templates.asset', [$this->variant, 'renderer.js']))->assertOk()
            ->assertSee('currentMasterMotion', false)->assertDontSee('oldSnapshotMotion', false);
        $this->get(route('templates.asset', [$this->variant, 'renderer.css']))->assertOk()
            ->assertSee('.master { opacity: 1; }', false)->assertSee('--accent:#123456', false);
        $before = $this->variant->fresh()->getAttributes();
        $version = $this->version($this->get(route('templates.renderer', $this->variant))->assertOk()->getContent());
        File::append($this->bundle.'/renderer.js', "\nwindow.improvedMotion = true;");
        $current = $this->get(route('templates.renderer', $this->variant))->assertOk();
        $this->assertNotSame($version, $this->version($current->getContent()));
        $this->assertSame($before, $this->variant->fresh()->getAttributes());
    }

    public function test_new_motion_assets_fall_back_to_the_master_without_replacing_custom_uploaded_assets(): void
    {
        $fresh = $this->get(route('templates.asset', [$this->variant, 'public/images/new-motion.webp']))->assertOk();
        $this->assertSame(realpath($this->bundle.'/images/new-motion.webp'), $fresh->baseResponse->getFile()->getRealPath());
        $custom = $this->get(route('templates.asset', [$this->variant, 'public/images/custom.webp']))->assertOk();
        $this->assertSame('custom customer ornament', file_get_contents($custom->baseResponse->getFile()->getRealPath()));
        $this->get(route('templates.asset', [$this->variant, 'public/fonts/new-font.woff2']))->assertOk();
        $this->get(route('templates.asset', [$this->variant, 'public/images/../../renderer.js']))->assertNotFound();
    }

    public function test_unchanged_runtime_assets_revalidate_with_an_etag_instead_of_downloading_again(): void
    {
        $url = route('templates.asset', [$this->variant, 'renderer.js']);
        $first = $this->get($url)->assertOk();
        $etag = $first->headers->get('ETag');
        $this->assertNotNull($etag);
        $this->withHeader('If-None-Match', $etag)->get($url)->assertStatus(304);
        File::append($this->bundle.'/renderer.js', "\nwindow.newMotion = true;");
        $updated = $this->withHeader('If-None-Match', $etag)->get($url)->assertOk()->assertSee('newMotion', false);
        $this->assertNotSame($etag, $updated->headers->get('ETag'));
    }

    public function test_the_approved_snapshot_remains_available_when_the_bundled_renderer_is_disabled(): void
    {
        config(['rimba.bundled_renderers' => false]);
        $this->get(route('templates.asset', [$this->variant, 'renderer.js']))->assertOk()->assertSee('oldSnapshotMotion', false);
    }

    public function test_published_links_keep_their_approved_fallback_during_a_missing_master_build(): void
    {
        app()->usePublicPath($this->originalPublic);
        config(['rimba.bundled_renderers' => false, 'rimba.react_renderers' => []]);
        $invitation = Invitation::factory()->for($this->variant)->create(['published_at' => now()]);
        $response = $this->get(route('invitations.show', $invitation->slug))->assertOk();
        preg_match('/id="rimba-renderer-config"[^>]*>(.*?)<\/script>/s', $response->getContent(), $matches);
        $this->assertNotEmpty($matches);
        $settings = json_decode($matches[1], true);
        $this->get($settings['url'])->assertOk();
        $this->get(route('templates.asset', [$this->variant, 'renderer.js']))->assertOk()->assertSee('oldSnapshotMotion', false);
    }

    public function test_custom_palette_changes_refresh_css_without_editing_the_theme_record(): void
    {
        $url = route('templates.renderer', $this->variant);
        $before = $this->version($this->get($url)->assertOk()->getContent());
        $path = Storage::disk('local')->path($this->variant->template_package['directory'].'/invitation.config.json');
        $config = json_decode(file_get_contents($path), true);
        $config['theme']['colors']['accent'] = '#654321';
        File::put($path, json_encode($config));
        $this->assertNotSame($before, $this->version($this->get($url)->assertOk()->getContent()));
        $this->get(route('templates.asset', [$this->variant, 'renderer.css']))->assertOk()->assertSee('--accent:#654321', false);
    }

    public function test_already_published_imported_variants_follow_the_master_without_republishing_or_changing_package_rights(): void
    {
        app()->usePublicPath($this->originalPublic);
        $masters = app(MasterTemplatePackage::class);
        foreach ([[false, false], [true, false], [true, true]] as [$story, $premium]) {
            $invitation = Invitation::factory()->for($this->variant)->create(['published_at' => now()]);
            $snapshot = $invitation->order->plan_snapshot;
            $snapshot['limits'] = array_replace($snapshot['limits'], ['story' => $story, 'custom_style' => $premium]);
            $invitation->order->update(['plan_snapshot' => $snapshot]);
            $invitation->update(['details' => array_replace($invitation->details, ['bride' => 'Ayu', 'groom' => 'Bima', 'animation' => null])]);
            $stored = $invitation->fresh()->getAttributes();
            $response = $this->get(route('invitations.show', $invitation->slug))->assertOk();
            preg_match('/id="rimba-renderer-config"[^>]*>(.*?)<\/script>/s', $response->getContent(), $matches);
            $settings = json_decode($matches[1], true);
            $this->assertSame('Ayu', $settings['config']['couple']['bride']['name']);
            $this->assertSame($story, $settings['config']['entitlements']['story']);
            $this->assertSame($premium, $settings['style']['decorations']);
            $this->assertNull($settings['style']['animation']);
            $this->assertSame($masters->rendererVersion($this->variant), $settings['assetVersion']);
            $runtime = $this->get($settings['url'])->assertOk();
            $this->assertSame($settings['assetVersion'], $this->version($runtime->getContent()));
            $this->get(route('templates.asset', [$this->variant, 'renderer.js']))->assertOk()->assertDontSee('oldSnapshotMotion', false);
            $this->assertSame($stored, $invitation->fresh()->getAttributes());
            if (getenv('RIMBA_PUBLISHED_MOTION_FIXTURES') === '1' && $premium) {
                File::ensureDirectoryExists(storage_path('framework/testing/published-motion/fixtures'));
                File::put(storage_path('framework/testing/published-motion/fixtures/imported-minimalis-burgundy.json'), json_encode([
                    'html' => $response->getContent(), 'settings' => $settings, 'frame' => $runtime->getContent(),
                    'assets' => array_combine(['renderer.js', 'renderer.css'], array_map(fn ($file) => $this->get(route('templates.asset', [$this->variant, $file]))->assertOk()->getContent(), ['renderer.js', 'renderer.css'])),
                ], JSON_THROW_ON_ERROR));
            }
        }
    }
}
