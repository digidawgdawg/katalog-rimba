<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InvitationOpeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_swan_opening_owns_its_motion_and_preserves_customer_names_and_appearance(): void
    {
        $config = app(WorkspaceThemeCatalog::class)->definition('swan-reverie-scroll')['sample'];
        $config['locale'] = 'en';
        $config['couple']['bride']['name'] = 'Anindya <Prameswari>';
        $settings = ['config' => $config, 'mode' => 'public', 'style' => ['animation' => false, 'palette' => ['bg' => '#F4F1E8', 'text' => '#35412B', 'accent' => '#59633B'], 'fontFamily' => 'Mazzard, Arial, sans-serif']];
        $html = view('components.invitation-opening', ['settings' => $settings])->render();
        $this->assertStringContainsString('data-cover-motion="authored"', $html);
        $this->assertStringContainsString('data-opening-motion="reduced"', $html);
        $this->assertStringContainsString('Anindya &lt;Prameswari&gt;', $html);
        $this->assertStringContainsString('Mazzard, Arial, sans-serif', $html);
        $this->assertStringContainsString('--opening-accent:#59633B', $html);
        $this->assertStringContainsString('Open invitation', $html);
        $this->assertStringNotContainsString('Preview Warisan', $html);
        $this->assertSame(1, substr_count($html, 'class="swan-opening-frame"'));

        $settings['config'] = app(WorkspaceThemeCatalog::class)->definition('olive-vow-scroll')['sample'];
        $html = view('components.invitation-opening', ['settings' => $settings])->render();
        $this->assertStringNotContainsString('data-cover-motion="authored"', $html);
        $this->assertStringNotContainsString('swan-opening-frame', $html);
    }

    public function test_elegant_previews_restore_the_designed_portrait_covers(): void
    {
        $slugs = ['sage-amour-scroll', 'olive-vow-scroll', 'twilight-castle'];
        $this->artisan('rimba:themes-sync', ['--theme' => $slugs])->assertSuccessful();
        foreach ($slugs as $slug) {
            $html = $this->get('/preview/'.$slug.'?'.http_build_query(['to' => 'Keluarga <Tercinta>']))->assertOk()->getContent();
            $this->assertExistingCover($html, $slug);
            $this->assertStringContainsString('Keluarga &lt;Tercinta&gt;', $html);
        }
    }

    public function test_elegant_opening_keeps_customer_appearance_and_handles_no_photo(): void
    {
        foreach (['sage-amour-scroll', 'olive-vow-scroll', 'twilight-castle'] as $slug) {
            $sample = app(WorkspaceThemeCatalog::class)->definition($slug)['sample'];
            $sample['templateId'] = $slug;
            $sample['sectionPhotos']['cover'] = [['src' => '/storage/our-portrait.webp']];
            $settings = ['config' => $sample, 'mode' => 'public', 'style' => ['animation' => false, 'palette' => ['bg' => '#EEEAE2', 'text' => '#252525', 'accent' => '#614635'], 'fontFamily' => 'Mazzard, Arial, sans-serif']];
            $html = view('components.invitation-opening', ['settings' => $settings])->render();
            $this->assertStringContainsString('src="/storage/our-portrait.webp"', $html);
            $this->assertStringContainsString('--opening-bg:#EEEAE2', $html);
            $this->assertStringContainsString('--opening-accent:#614635', $html);
            $this->assertStringContainsString('Mazzard, Arial, sans-serif', $html);
            $this->assertStringContainsString('data-opening-motion="reduced"', $html);
            $this->assertStringNotContainsString('Preview Warisan', $html);

            $settings['config']['sectionPhotos']['cover'] = [];
            $settings['config']['gallery'] = [];
            $html = view('components.invitation-opening', ['settings' => $settings])->render();
            $this->assertStringContainsString('data-cover-has-art="false"', $html);
            $this->assertStringNotContainsString('src=""', $html);
            $this->assertStringContainsString('data-opening-button', $html);
        }
    }

    public function test_minimalist_previews_restore_the_cinematic_covers_and_their_own_photos(): void
    {
        $slugs = ['noir-vow', 'minimalis-burgundy', 'modern-editorial-slideshow', 'ivory-bloom-scroll'];
        $this->artisan('rimba:themes-sync', ['--theme' => $slugs])->assertSuccessful();
        foreach ($slugs as $slug) {
            $html = $this->get('/preview/'.$slug)->assertOk()->getContent();
            $this->assertExistingCover($html, $slug);
            $settings = $this->rendererSettings($html);
            $sample = app(WorkspaceThemeCatalog::class)->definition($slug)['sample'];
            $this->assertSame($sample['sectionPhotos']['cover'][0]['src'] ?? $sample['gallery'][0]['src'], $settings['config']['sectionPhotos']['cover'][0]['src'] ?? $settings['config']['gallery'][0]['src']);
        }
    }

    public function test_minimalist_cover_respects_selected_photo_palette_and_font_and_handles_missing_artwork(): void
    {
        $sample = app(WorkspaceThemeCatalog::class)->definition('ivory-bloom-scroll')['sample'];
        $sample['sectionPhotos']['cover'] = [['src' => '/storage/customer-cover.webp']];
        $settings = ['config' => $sample, 'mode' => 'public', 'style' => ['palette' => ['bg' => '#EEEAE2', 'text' => '#252525', 'gold' => '#614635'], 'fontFamily' => 'Mazzard, Arial, sans-serif']];
        $html = view('components.invitation-opening', ['settings' => $settings])->render();
        $this->assertStringContainsString('src="/storage/customer-cover.webp"', $html);
        $this->assertStringContainsString('--opening-bg:#EEEAE2', $html);
        $this->assertStringContainsString('--opening-accent:#614635', $html);
        $this->assertStringContainsString('Mazzard, Arial, sans-serif', $html);
        $this->assertStringNotContainsString('Preview Warisan', $html);

        $settings['config']['sectionPhotos']['cover'][0]['src'] = 'javascript:alert(1)';
        $html = view('components.invitation-opening', ['settings' => $settings])->render();
        $this->assertStringContainsString('data-cover-has-art="false"', $html);
        $this->assertStringNotContainsString('javascript:', $html);
        $this->assertStringContainsString('data-opening-button', $html);
    }

    public function test_every_master_keeps_its_designed_cover_and_an_isolated_reader_gate(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $this->assertCount(count(app(WorkspaceThemeCatalog::class)->choices()), Theme::all());
        foreach (Theme::all() as $theme) {
            $html = $this->get('/preview/'.$theme->slug.'?to=Keluarga+Tercinta')->assertOk()->getContent();
            if (! in_array($theme->slug, ['dayak', 'melayu', 'lentera-xi-scroll', 'warm-narrative', 'prada-melati', 'insang-kencana'], true)) {
                $this->assertExistingCover($html, $theme->slug);
            } else {
                $document = new \DOMDocument;
                $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
                $finder = new \DOMXPath($document);
                $this->assertSame(1, $finder->query('//*[@data-adat-cover]')->length, $theme->slug);
                $this->assertSame(1, $finder->query('//button[@data-opening-button and @disabled]')->length, $theme->slug);
                $this->assertSame(1, $finder->query('//iframe[@data-react-frame and @inert]')->length, $theme->slug);
                $this->assertSame('adat', $this->rendererSettings($html)['coverMode']);
            }
            $this->assertStringContainsString('Keluarga Tercinta', $html);
        }
    }

    public function test_private_editor_preview_does_not_have_an_opening_gate(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['roseraie-scroll']])->assertSuccessful();
        $theme = Theme::where('slug', 'roseraie-scroll')->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create();
        $html = $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent();
        $this->assertStringNotContainsString('data-react-opening', $html);
        $this->assertStringNotContainsString('floral-wedding-door.png', $html);
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $this->assertSame(0, (new \DOMXPath($document))->query('//iframe[@data-react-frame and @inert]')->length);
    }

    public function test_floral_previews_keep_each_templates_own_door_artwork(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        foreach (['soft-bloom', 'pavilion-romance', 'roseraie-scroll'] as $slug) {
            $html = $this->get('/preview/'.$slug)->assertOk()->getContent();
            $this->assertExistingCover($html, $slug);
            $this->assertStringContainsString('data-door-art="ornate"', $html);
            $artwork = match ($slug) {
                'soft-bloom' => 'soft-bloom/images/refresh/soft-door-v2.webp',
                'pavilion-romance' => 'pavilion-romance/images/refresh-v2/gate.webp',
                'roseraie-scroll' => 'roseraie-scroll/images/roseraie-door-v2.webp',
            };
            $this->assertStringContainsString($artwork, $html);
        }
    }

    public function test_local_floral_door_keeps_the_original_user_artwork(): void
    {
        $filename = public_path('assets/floral-wedding-door.png');
        $this->assertSame('82127bfd4aaa33d14116f056c6b3ae4ce5031b2ef0a44a11f9fdd42aabf344cb', hash_file('sha256', $filename));
        $dimensions = getimagesize($filename);
        $this->assertSame(1086, $dimensions[0]);
        $this->assertSame(1448, $dimensions[1]);
        $this->assertSame('image/png', $dimensions['mime']);
    }

    public function test_published_floral_invitations_keep_their_designed_cover_and_customer_names(): void
    {
        $slugs = ['soft-bloom', 'pavilion-romance', 'roseraie-scroll'];
        $this->artisan('rimba:themes-sync', ['--theme' => $slugs])->assertSuccessful();
        foreach ($slugs as $slug) {
            $theme = Theme::where('slug', $slug)->firstOrFail();
            $invitation = Invitation::factory()->for($theme)->create(['published_at' => now()]);
            $invitation->update(['details' => array_replace($invitation->details, ['bride' => 'Nadia', 'groom' => 'Arif'])]);
            $html = $this->get('/u/'.$invitation->slug)->assertOk()->getContent();
            $this->assertExistingCover($html, $slug);
            $settings = $this->rendererSettings($html);
            $this->assertSame('public', $settings['mode']);
            $this->assertSame('Nadia', $settings['config']['couple']['bride']['name']);
            $this->assertSame('Arif', $settings['config']['couple']['groom']['name']);
            $this->assertSame(route('rsvp.store', $invitation->slug), $settings['rsvpEndpoint']);
        }
    }

    public function test_the_shared_adat_cover_keeps_local_ornaments_and_only_the_open_button_for_its_six_designs(): void
    {
        $catalog = app(WorkspaceThemeCatalog::class);
        $slugs = ['dayak', 'melayu', 'lentera-xi-scroll', 'warm-narrative', 'prada-melati', 'insang-kencana'];
        $this->assertCount(6, $slugs);
        $this->artisan('rimba:themes-sync', ['--theme' => $slugs])->assertSuccessful();

        foreach ($slugs as $slug) {
            $this->assertSame('Adat', $catalog->definition($slug)['category']);
            $html = $this->get('/preview/'.$slug.'?'.http_build_query(['to' => 'Keluarga <Tercinta>']))->assertOk()->getContent();
            $document = new \DOMDocument;
            $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
            $finder = new \DOMXPath($document);
            $cover = $finder->query('//*[@data-adat-cover]')->item(0);
            $this->assertNotNull($cover, $slug);
            $this->assertSame($slug, $cover->getAttribute('data-adat-cover'));
            $this->assertSame(1, $finder->query('.//h1', $cover)->length, $slug);
            $this->assertSame(1, $finder->query('.//button[@data-opening-button and @disabled]', $cover)->length, $slug);
            $this->assertSame(1, $finder->query('.//button', $cover)->length, $slug);
            $this->assertSame(1, $finder->query('//iframe[@data-react-frame and @inert]')->length, $slug);
            $this->assertSame(1, $finder->query('//link[contains(@href,"/assets/adat-opening.css?v=")]')->length, $slug);
            $this->assertStringContainsString('Keluarga &lt;Tercinta&gt;', $html);
            $images = $finder->query('.//div[@aria-hidden="true"]//img', $cover);
            $this->assertGreaterThanOrEqual(3, $images->length, $slug);
            foreach ($images as $image) {
                $this->assertStringStartsWith('/assets/renderers/'.$slug.'/images/', $image->getAttribute('src'));
                $this->assertFileExists(public_path(ltrim($image->getAttribute('src'), '/')));
                $this->assertSame('', $image->getAttribute('alt'));
            }
            $this->assertSame(0, $finder->query('./*[@data-floral-door or @data-opening-remote-art]', $cover)->length, $slug);
        }
    }

    public function test_adat_covers_keep_real_names_and_reduced_motion_without_needing_customer_photos(): void
    {
        foreach (['dayak', 'melayu', 'lentera-xi-scroll', 'warm-narrative', 'prada-melati', 'insang-kencana'] as $slug) {
            $config = app(WorkspaceThemeCatalog::class)->definition($slug)['sample'];
            $config['templateId'] = $slug;
            $config['locale'] = 'en';
            $config['couple']['bride']['name'] = 'Ayu <Tercinta>';
            $config['sectionPhotos']['cover'] = [];
            $config['gallery'] = [];
            $html = view('components.invitation-opening', ['settings' => ['config' => $config, 'mode' => 'public', 'style' => ['animation' => false]]])->render();
            $this->assertStringContainsString('Ayu &lt;Tercinta&gt;', $html);
            $this->assertStringContainsString('data-opening-motion="reduced"', $html);
            $this->assertStringContainsString('Open invitation', $html);
            $this->assertStringNotContainsString('src=""', $html);
            $this->assertStringNotContainsString('demo-couple', $html);
            $this->assertStringNotContainsString('Preview Warisan', $html);
        }
    }

    public function test_public_cover_uses_customer_data_and_escapes_the_guest_name(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['roseraie-scroll']])->assertSuccessful();
        $theme = Theme::where('slug', 'roseraie-scroll')->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $response = $this->get('/u/'.$invitation->slug.'?'.http_build_query(['to' => '<script>alert(1)</script>']));
        $response->assertOk()->assertSee('data-react-opening', false)->assertSee('&lt;script&gt;alert(1)&lt;/script&gt;', false)->assertDontSee('<script>alert(1)</script>', false)->assertDontSee('Preview Warisan', false);
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $this->assertSame(0, (new \DOMXPath($document))->query('//*[@data-opening-effects]')->length, 'A lower package must not gain Warisan particles.');
    }

    public function test_cover_scope_follows_the_actual_catalog_category(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['warm-narrative']])->assertSuccessful();
        $theme = Theme::where('slug', 'warm-narrative')->firstOrFail();
        $theme->update(['category' => 'Floral']);
        $html = $this->get('/preview/warm-narrative')->assertOk()->getContent();
        $this->assertExistingCover($html, 'warm-narrative');
        $theme->update(['category' => 'Adat']);
        $this->get('/preview/warm-narrative')->assertOk()->assertSee('data-adat-cover="warm-narrative"', false);
    }

    private function assertExistingCover(string $html, string $slug): void
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        $opening = $finder->query('//*[@data-react-opening]')->item(0);
        $this->assertNotNull($opening, $slug);
        $this->assertSame(0, $finder->query('//*[@data-adat-cover]')->length, $slug);
        $this->assertSame(0, $finder->query('//link[contains(@href,"/assets/adat-opening.css")]')->length, $slug);
        $this->assertSame(1, $finder->query('.//h1', $opening)->length, $slug);
        $this->assertSame(1, $finder->query('.//button[@data-opening-button and @disabled]', $opening)->length, $slug);
        $this->assertSame(1, $finder->query('.//button', $opening)->length, $slug);
        $frame = $finder->query('//iframe[@data-react-frame]')->item(0);
        $this->assertNotNull($frame, $slug);
        $this->assertTrue($frame->hasAttribute('inert'), $slug);
        $this->assertSame('true', $frame->getAttribute('aria-hidden'), $slug);
        $settings = $this->rendererSettings($html);
        $this->assertSame('existing', $settings['coverMode'], $slug);
        $this->assertSame($slug, $settings['config']['templateId']);
        $this->assertSame($settings['url'], $frame->getAttribute('src'));
        $style = match ($slug) {
            'aurea-vow-scroll', 'vellum-vow-scroll', 'forma-vow-scroll' => 'minimalist',
            'bleu-vow-scroll' => 'ink',
            'elan-noir', 'clair-obscur-scroll', 'linen-letter', 'linen-vow-scroll', 'noir-vow', 'minimalis-burgundy', 'modern-editorial-slideshow', 'ivory-bloom-scroll' => 'minimalist',
            'jardin-reverie-scroll', 'pinto-seulanga-scroll', 'bleuet-jardin-scroll', 'perle-azure-scroll', 'maison-monochrome-scroll', 'villa-serene-scroll', 'jardin-soleil', 'fleur-de-givre', 'violette-lettre', 'celeste-amour', 'swan-reverie-scroll', 'amour-lace-scroll', 'sienna-tapestry', 'sage-amour-scroll', 'olive-vow-scroll', 'twilight-castle' => 'elegant',
            'soft-bloom', 'pavilion-romance', 'roseraie-scroll', 'warm-narrative', 'emerald-bloom-scroll' => 'garden',
            'cherie-rouge-scroll', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'serambi-kencana' => 'photo',
        };
        $this->assertSame($style, $opening->getAttribute('data-opening-style'), $slug);
        if ($slug === 'vellum-vow-scroll') {
            $this->assertSame('vellum', $opening->getAttribute('data-cover-design'));
            $this->assertSame(1, $finder->query('.//button[@data-opening-button]//*[@data-vellum-envelope]', $opening)->length);
        } elseif ($slug === 'aurea-vow-scroll') {
            $this->assertSame('aurea', $opening->getAttribute('data-cover-design'));
            $this->assertSame(2, $finder->query('.//img[contains(@class,"aurea-opening-foliage")]', $opening)->length);
            $this->assertSame(3, $finder->query('.//div[contains(@class,"aurea-opening-stamp")]/span', $opening)->length);
        } elseif ($slug === 'swan-reverie-scroll') {
            $this->assertSame('true', $opening->getAttribute('data-cover-has-art'));
            $this->assertSame(5, $finder->query('.//div[contains(@class,"sr-scene")]//img', $opening)->length);
            foreach (['swan-lake-v2', 'swan-left-v2', 'swan-right-v2', 'olive-crown-v2', 'lilies-v2'] as $layer) {
                $this->assertSame(1, $finder->query('.//img[contains(@src,"/swan-reverie-scroll/images/refresh/'.$layer.'.webp")]', $opening)->length);
            }
        } elseif (in_array($slug, ['bleuet-jardin-scroll', 'celeste-amour', 'cherie-rouge-scroll', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'serambi-kencana'], true)) {
            $artwork = match ($slug) {
                'bleuet-jardin-scroll' => 'refresh/bleuet-garland-v2.webp',
                'celeste-amour' => 'celeste-florals.webp',
                'cherie-rouge-scroll' => 'rouge-envelope-v1.webp',
                'laras-pradipta' => 'refresh-v2/garden.webp',
                'joglo-sogan' => 'sogan/joglo.webp',
                'arum-velours' => 'arum/floral-cluster.webp',
                'sagara-pasundan' => 'pasundan-lake.webp',
                'nusa-pranaya' => 'tenun-border.svg',
                'serambi-kencana' => 'refresh/serambi-riau-v2.webp',
            };
            $this->assertGreaterThanOrEqual(1, $finder->query('.//img[contains(@src,"/assets/renderers/'.$slug.'/images/'.$artwork.'")]', $opening)->length, $slug);
        } elseif (in_array($style, ['minimalist', 'elegant'], true)) {
            $attribute = $style === 'minimalist' ? 'data-minimalist-cover-art' : 'data-elegant-cover-art';
            $portrait = $finder->query('.//img[@'.$attribute.']', $opening)->item(0);
            $this->assertNotNull($portrait, $slug);
            $config = $settings['config'];
            $this->assertSame($config['sectionPhotos']['cover'][0]['src'] ?? $config['gallery'][0]['src'], $portrait->getAttribute('src'), $slug);

        } elseif ($style === 'ink') {
            $this->assertSame(1, $finder->query('.//img[contains(@src,"/bleu-vow-scroll/images/ink-pavilion.webp")]', $opening)->length, $slug);
            $this->assertSame(0, $finder->query('./*[@data-floral-door]', $opening)->length, $slug);
        } else {
            $this->assertSame('ornate', $opening->getAttribute('data-door-art'));
            if ($slug === 'soft-bloom') {
                $this->assertSame(2, $finder->query('.//*[@data-soft-door-leaf]', $opening)->length, $slug);
            } elseif ($slug === 'warm-narrative') {
                $this->assertSame(2, $finder->query('.//div[starts-with(@class,"warm-opening-door ")]', $opening)->length, $slug);
            } else {
                $this->assertSame(1, $finder->query('.//*[@data-floral-door]', $opening)->length, $slug);
                $this->assertSame(2, $finder->query('.//*[@data-door-leaf]', $opening)->length, $slug);
                $this->assertSame($slug === 'roseraie-scroll' ? 0 : 1, $finder->query('.//*[@data-door-frame]', $opening)->length, $slug);
            }
        }
    }

    private function rendererSettings(string $html): array
    {
        preg_match('/id="rimba-renderer-config"[^>]*>(.*?)<\/script>/s', $html, $matches);

        return json_decode($matches[1], true, 512, JSON_THROW_ON_ERROR);
    }
}
