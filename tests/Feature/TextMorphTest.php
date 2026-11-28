<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\SiteSetting;
use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class TextMorphTest extends TestCase
{
    use RefreshDatabase;

    public function test_home_preserves_the_admin_copy_and_has_no_pause_control_or_rotating_phrases(): void
    {
        $title = 'Cerita kami <img src=x onerror=alert(1)>';
        SiteSetting::create(['key' => 'homepage', 'value' => array_replace(config('rimba.copy'), ['hero_title' => $title])]);
        $response = $this->get('/')->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $heading = $xpath->query('//h1')->item(0);
        $this->assertSame($title, $heading->textContent);
        $this->assertSame(0, $xpath->query('.//img', $heading)->length);
        $this->assertSame(0, $xpath->query('//*[@data-text-morph-toggle or @data-text-morph-phrase]')->length);
        $this->assertSame(1, $xpath->query('//html[@data-text-morph-site]')->length);
    }

    public function test_marketing_text_motion_is_kept_out_of_shopping_and_authentication_workflows(): void
    {
        foreach (['/' => 1, '/en' => 1, '/katalog' => 0, '/login' => 0, '/register' => 0, route('ordering-guide', absolute: false) => 0] as $url => $expected) {
            $html = $this->get($url)->assertOk()->getContent();
            $document = new \DOMDocument;
            $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
            $xpath = new \DOMXPath($document);
            $this->assertSame($expected, $xpath->query('//html[@data-text-morph-site]')->length, $url);
            $this->assertSame($expected, $xpath->query('//script[contains(@src, "/assets/text-morph.js") and @async and not(@defer)]')->length, $url);
            $this->assertSame($expected, $xpath->query('//link[contains(@href, "/assets/text-morph.css")]')->length, $url);
            $this->assertSame(0, $xpath->query('//*[@data-text-morph-toggle]')->length, $url);
            if ($url === '/' && getenv('RIMBA_TEXT_SCOPE_FIXTURES') === '1') {
                File::ensureDirectoryExists(storage_path('framework/testing/invitation-text-scope'));
                File::put(storage_path('framework/testing/invitation-text-scope/home.html'), $html);
            }
        }
    }

    public function test_every_master_preview_and_published_customer_invitation_excludes_site_text_motion(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();

        foreach (Theme::all() as $theme) {
            $preview = $this->get('/preview/'.$theme->slug)->assertOk();
            $this->assertInvitationHasNoSiteTextMotion($preview->getContent(), $theme->slug.' preview');
            $invitation = Invitation::factory()->create([
                'theme_id' => $theme->id, 'published_at' => now(), 'first_published_at' => now(),
            ]);
            $published = $this->get('/u/'.$invitation->slug)->assertOk();
            $this->assertInvitationHasNoSiteTextMotion($published->getContent(), $theme->slug.' published');

            if ($theme->slug === 'cherie-rouge-scroll' && getenv('RIMBA_TEXT_SCOPE_FIXTURES') === '1') {
                File::ensureDirectoryExists(storage_path('framework/testing/invitation-text-scope'));
                File::put(storage_path('framework/testing/invitation-text-scope/master.html'), $preview->getContent());
                File::put(storage_path('framework/testing/invitation-text-scope/published.html'), $published->getContent());
                $document = new \DOMDocument;
                $document->loadHTML($preview->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
                $frame = (new \DOMXPath($document))->query('//iframe[@data-react-frame]')->item(0);
                $renderer = $this->get($frame->getAttribute('src'))->assertOk();
                File::put(storage_path('framework/testing/invitation-text-scope/renderer.html'), $renderer->getContent());
            }
        }
    }

    public function test_saved_live_and_embedded_customer_previews_exclude_site_text_motion(): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user);

        foreach (['', '?_rimba_editor=1'] as $query) {
            $html = $this->get('/invitations/'.$invitation->id.'/preview'.$query)->assertOk()->getContent();
            $this->assertInvitationHasNoSiteTextMotion($html, 'saved preview'.$query);
        }
        $html = $this->post('/invitations/'.$invitation->id.'/preview', $invitation->details)->assertOk()->getContent();
        $this->assertInvitationHasNoSiteTextMotion($html, 'live preview');
    }

    public function test_native_invitation_wrapper_and_reader_exclude_site_text_motion(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'first_published_at' => now()]);

        foreach (['', '?_rimba_reader=1'] as $query) {
            $html = $this->get('/u/'.$invitation->slug.$query)->assertOk()->getContent();
            $this->assertInvitationHasNoSiteTextMotion($html, 'native invitation'.$query);
            if (getenv('RIMBA_TEXT_SCOPE_FIXTURES') === '1') {
                File::ensureDirectoryExists(storage_path('framework/testing/invitation-text-scope'));
                File::put(storage_path('framework/testing/invitation-text-scope/'.($query ? 'native-reader' : 'native').'.html'), $html);
            }
        }
    }

    private function assertInvitationHasNoSiteTextMotion(string $html, string $context): void
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(0, $xpath->query('//html[@data-text-morph-site]')->length, $context);
        $this->assertSame(0, $xpath->query('//script[contains(@src, "/assets/text-morph.js")]')->length, $context);
        $this->assertSame(0, $xpath->query('//link[contains(@href, "/assets/text-morph.css")]')->length, $context);
        $this->assertSame(1, $xpath->query('//script[contains(@src, "/assets/site-states.js")]')->length, $context.' preserves loading');
    }
}
