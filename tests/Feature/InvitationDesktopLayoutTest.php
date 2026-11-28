<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\HtmlString;
use Tests\TestCase;

class InvitationDesktopLayoutTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_master_uses_the_same_desktop_shell_with_its_own_names_and_guest(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        foreach (Theme::all() as $theme) {
            $html = $this->get('/preview/'.$theme->slug.'?to=Keluarga+Tercinta')->assertOk()->getContent();
            $finder = $this->finder($html);
            $this->assertSame(0, $finder->query('//nav')->length, $theme->slug);
            $this->assertSame(2, $finder->query('//*[@data-desktop-panel]')->length, $theme->slug);
            $this->assertSame(1, $finder->query('//*[contains(concat(" ",normalize-space(@class)," ")," invitation-desktop-reader ")]/iframe[@data-react-frame]')->length, $theme->slug);
            preg_match('/id="rimba-renderer-config"[^>]*>(.*?)<\/script>/s', $html, $matches);
            $config = json_decode($matches[1], true, 512, JSON_THROW_ON_ERROR)['config'];
            $this->assertSame($config['couple']['bride']['name'], $finder->query('//*[@data-desktop-field="bride"]')->item(0)->textContent);
            $this->assertSame($config['couple']['groom']['name'], $finder->query('//*[@data-desktop-field="groom"]')->item(0)->textContent);
            $this->assertSame('Keluarga Tercinta', $finder->query('//*[@data-desktop-field="guest"]')->item(0)->textContent);
        }
    }

    public function test_a_new_native_design_automatically_uses_an_isolated_reader_without_recursion(): void
    {
        $theme = Theme::factory()->create(['name' => 'Desain Masa Depan']);
        $html = $this->get('/preview/'.$theme->slug.'?to=Keluarga+Baru')->assertOk()->getContent();
        $frame = $this->finder($html)->query('//iframe[@data-native-reader]')->item(0);
        $this->assertNotNull($frame);
        parse_str(parse_url($frame->getAttribute('src'), PHP_URL_QUERY), $query);
        $this->assertSame('1', $query['_rimba_reader']);
        $this->assertSame('Keluarga Baru', $query['to']);
        $this->get($frame->getAttribute('src'))->assertOk()->assertSee('Keluarga Baru')
            ->assertDontSee('data-invitation-desktop-layout', false)->assertDontSee('data-native-reader', false);
    }

    public function test_botanical_side_panels_keep_their_own_artwork_outside_the_opening_cover(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();

        foreach ([
            'soft-bloom' => 'refresh/soft-door-v2.webp',
            'pavilion-romance' => 'refresh-v2/gate.webp',
            'roseraie-scroll' => 'roseraie-door-v2.webp',
            'warm-narrative' => 'refresh/warm-portal-v2.webp',
        ] as $slug => $artwork) {
            $html = $this->get('/preview/'.$slug.'?to=Keluarga+Tercinta')->assertOk()->getContent();
            $finder = $this->finder($html);
            foreach (['left', 'right'] as $side) {
                $panel = $finder->query('//*[@data-desktop-panel and contains(@class,"'.($side === 'left' ? 'introduction' : 'celebration').'")]')->item(0);
                $this->assertNotNull($panel, $slug);
                $images = $finder->query('.//img[contains(@src,"/assets/renderers/'.$slug.'/images/'.$artwork.'")]', $panel);
                $this->assertSame($slug === 'soft-bloom' ? 2 : 1, $images->length, $slug);
                foreach ($images as $image) {
                    $this->assertSame('', $image->getAttribute('alt'));
                    $this->assertFileExists(public_path(ltrim(parse_url($image->getAttribute('src'), PHP_URL_PATH), '/')));
                }
            }
            $this->assertSame(0, $finder->query('//*[@data-desktop-art]//svg')->length, 'Opening gates must not be duplicated in the side panels.');
            $this->assertSame(0, $finder->query('//*[@data-react-opening]//*[@data-desktop-art]')->length, 'Persistent decoration must survive hiding the cover.');
        }

        $html = $this->get('/preview/noir-vow')->assertOk()->getContent();
        $this->assertSame(0, $this->finder($html)->query('//*[@data-desktop-art]')->length);
    }

    public function test_published_side_panels_use_saved_details_and_escape_the_guest_name(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['warm-narrative']])->assertSuccessful();
        $invitation = Invitation::factory()->for(Theme::where('slug', 'warm-narrative')->firstOrFail())->create(['published_at' => now()]);
        $invitation->update(['details' => array_replace($invitation->details, ['bride' => 'Nadia', 'groom' => 'Arif', 'date' => '2041-02-14', 'date_undetermined' => false])]);
        $html = $this->get('/u/'.$invitation->slug.'?'.http_build_query(['to' => '<script>alert(1)</script>']))->assertOk()->getContent();
        $finder = $this->finder($html);
        $this->assertSame('Nadia', $finder->query('//*[@data-desktop-field="bride"]')->item(0)->textContent);
        $this->assertSame('Arif', $finder->query('//*[@data-desktop-field="groom"]')->item(0)->textContent);
        $this->assertSame('14 Februari 2041', $finder->query('//*[@data-desktop-field="date"]')->item(0)->textContent);
        $this->assertStringNotContainsString('<script>alert(1)</script>', $html);
        $invitation->update(['details' => array_replace($invitation->details, ['date' => null, 'date_undetermined' => true])]);
        $html = $this->get('/u/'.$invitation->slug)->assertOk()->getContent();
        $this->assertSame('Tanggal akan diumumkan', $this->finder($html)->query('//*[@data-desktop-field="date"]')->item(0)->textContent);
    }

    public function test_reader_mode_cannot_bypass_private_preview_authorization(): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview?_rimba_reader=1')->assertNotFound();
    }

    public function test_native_invitation_footer_contains_only_an_accessible_logo(): void
    {
        $theme = Theme::factory()->create();
        $html = $this->get('/preview/'.$theme->slug.'?_rimba_reader=1')->assertOk()->getContent();
        $finder = $this->finder($html);
        $footer = $finder->query('//footer[@aria-label="Rimba Digital"]')->item(0);
        $this->assertNotNull($footer);
        $this->assertSame('', trim($footer->textContent));
        $this->assertSame(1, $finder->query('.//*[@role="img" and @aria-label="Rimba Digital"]', $footer)->length);
    }

    public function test_catalog_previews_put_the_original_cover_and_reader_inside_one_phone_screen(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();

        foreach (Theme::all() as $theme) {
            $html = $this->get('/preview/'.$theme->slug.'?to=Keluarga+Tercinta')->assertOk()->getContent();
            $finder = $this->finder($html);
            $this->assertSame(1, $finder->query('//*[@data-invitation-phone-preview]')->length, $theme->slug);
            $this->assertSame(1, $finder->query('//*[@data-preview-phone-screen]//iframe[@data-react-frame]')->length, $theme->slug);
            $this->assertSame(1, $finder->query('//*[@data-preview-phone-screen]//*[@data-react-opening]')->length, $theme->slug);
            $this->assertSame(1, $finder->query('//*[@data-preview-phone-screen]//*[@data-react-loading]')->length, $theme->slug);
            $this->assertSame(1, $finder->query('//*[@data-react-loading]//*[@data-invitation-loader-logo]')->length, $theme->slug);
            $this->assertSame('your journey', trim($finder->query('//*[@data-react-loading]//*[@data-invitation-loader-tagline]')->item(0)?->textContent ?? ''), $theme->slug);
            $this->assertSame(1, $finder->query('//img[@data-preview-phone-art and @aria-hidden="true"]')->length, $theme->slug);
            $this->assertStringContainsString('/assets/invitation-phone-burgundy.webp', $html);
            $this->assertSame(1, $finder->query('//*[@data-preview-phone-backdrop and @aria-hidden="true"]')->length);
            preg_match('/id="rimba-renderer-config"[^>]*>(.*?)<\/script>/s', $html, $matches);
            $settings = json_decode($matches[1], true, 512, JSON_THROW_ON_ERROR);
            $colors = ($settings['style']['palette'] ?? null) ?: $settings['config']['theme']['colors'];
            $scene = $finder->query('//*[@data-invitation-phone-preview]')->item(0);
            $this->assertStringContainsString('--preview-bg:'.$colors['bg'], $scene->getAttribute('style'), $theme->slug);
            $this->assertStringContainsString('--preview-accent:'.($colors['accent'] ?? $colors['gold']), $scene->getAttribute('style'), $theme->slug);
        }
    }

    public function test_preview_palette_rejects_css_injection_and_keeps_safe_fallback_colors(): void
    {
        $html = view('components.invitation-preview-phone', [
            'enabled' => true,
            'palette' => ['bg' => 'url(javascript:alert(1))', 'surface' => '#abc', 'accent' => '#123456;display:none'],
            'slot' => new HtmlString('<p>Undangan</p>'),
        ])->render();

        $this->assertStringContainsString('--preview-bg:#FAF9F6', $html);
        $this->assertStringContainsString('--preview-surface:#FAF9F6', $html);
        $this->assertStringContainsString('--preview-accent:#346739', $html);
        $this->assertStringNotContainsString('javascript:', $html);
        $this->assertStringNotContainsString('display:none', $html);
        $this->assertStringContainsString('Undangan', $html);
    }

    public function test_native_preview_uses_the_same_phone_and_keeps_a_single_authorized_reader(): void
    {
        $theme = Theme::factory()->create();
        $html = $this->get('/preview/'.$theme->slug)->assertOk()->getContent();
        $finder = $this->finder($html);
        $this->assertSame(1, $finder->query('//*[@data-preview-phone-screen]//iframe[@data-native-reader]')->length);
        $frame = $finder->query('//iframe[@data-native-reader]')->item(0);
        $inner = $this->get($frame->getAttribute('src'))->assertOk()->getContent();
        $this->assertStringNotContainsString('data-invitation-phone-preview', $inner);
        $this->assertStringNotContainsString('data-native-reader', $inner);
    }

    public function test_phone_decoration_is_omitted_from_published_customer_and_embedded_admin_views(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['dayak']])->assertSuccessful();
        $theme = Theme::where('slug', 'dayak')->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $this->get('/u/'.$invitation->slug)->assertOk()->assertDontSee('data-invitation-phone-preview', false);
        $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/preview')->assertOk()->assertDontSee('data-invitation-phone-preview', false);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->get('/admin/themes/'.$theme->id.'/preview?embedded=1')->assertOk()->assertDontSee('data-invitation-phone-preview', false);
    }

    private function finder(string $html): \DOMXPath
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);

        return new \DOMXPath($document);
    }
}
