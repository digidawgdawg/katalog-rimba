<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class CelesteAmourIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['celeste-amour']])->assertSuccessful();

        return Theme::where('slug', 'celeste-amour')->firstOrFail();
    }

    private function settings(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);

        return json_decode($document->getElementById('rimba-renderer-config')->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_the_catalog_and_admin_share_the_new_floral_master_with_all_warisan_features(): void
    {
        $theme = $this->theme();
        $this->assertSame('Floral', $theme->category);
        $this->assertStringContainsString('Lavender dan ivory', $theme->description());
        $this->get('/katalog?kategori=Floral')->assertOk()->assertSee('Celeste Amour')->assertSee('/preview/celeste-amour', false);
        $response = $this->get('/preview/celeste-amour?to=Keluarga+Tercinta')->assertOk()->assertSee('data-opening-style="elegant"', false)->assertSee('data-elegant-variant="celeste"', false)->assertSee('assets/renderers/celeste-amour/opening.css', false)->assertDontSee('data-adat-cover', false);
        $settings = $this->settings($response->getContent());
        $this->assertSame('celeste-amour', $settings['config']['templateId']);
        $this->assertSame('warisan', $settings['config']['previewPackage']);
        $this->assertNull($settings['config']['entitlements']['photos']);
        foreach (['story', 'video', 'customMusic', 'customStyle', 'shipping'] as $feature) {
            $this->assertTrue($settings['config']['entitlements'][$feature]);
        }
        foreach (['couple', 'lovestory', 'resepsi', 'dresscode', 'gallery', 'gift', 'video', 'rsvp', 'extras', 'location'] as $section) {
            $this->assertTrue($settings['config']['sections']['enabled'][$section]);
        }
        $this->assertCount(3, $settings['config']['gallery']);
        $this->assertTrue($settings['config']['sections']['enabled']['guestinfo']);
        $this->assertNotEmpty($settings['config']['guestInfo']['note']);
        $this->assertSame('2027-08-15', $settings['config']['rsvpDeadline']);
        $this->assertNull($settings['rsvpEndpoint']);
        $this->assertFileExists(public_path(ltrim($settings['videoUrl'], '/')));
        foreach ($settings['config']['gallery'] as $photo) {
            $this->assertStringStartsWith('/assets/renderers/celeste-amour/', $photo['src']);
            $this->assertFileExists(public_path(ltrim($photo['src'], '/')));
        }
        $this->get($settings['url'])->assertOk()->assertSee('/assets/renderers/celeste-amour/renderer.js');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertSee('Celeste Amour');
        $admin = $this->settings($this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->getContent());
        $this->assertSame($settings['config'], $admin['config']);
    }

    public function test_saved_and_unsaved_customer_data_use_the_same_master_and_never_receive_demo_photos(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = array_replace($snapshot['limits'], ['photos' => null, 'story' => true, 'video' => true, 'custom_style' => true, 'custom_music' => true]);
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user);
        $input = array_replace($invitation->details, ['bride' => 'Ayu', 'groom' => 'Bima', 'language' => 'en', 'title' => 'Our Wedding', 'story' => 'A quiet beginning.', 'reception_venue' => 'Our Garden', 'dresscode' => 'Earth tones', 'rundown' => '16:00 Ceremony', 'inviting' => 'Our families', 'gift_recipient' => 'Our Family', 'gift_address' => 'Our real address', 'share_message' => 'Please join our celebration.', 'theme_palette' => 'sage', 'font_style' => 'playfair-sc', 'animation' => '1']);
        $input = array_replace($input, ['date' => '2027-08-08', 'guest_transport' => 'Parkir di pintu timur.', 'guest_accommodation' => 'Penginapan keluarga.', 'guest_notes' => 'Mohon datang tepat waktu.', 'rsvp_deadline' => '2027-07-20']);
        $live = $this->settings($this->post('/invitations/'.$invitation->id.'/preview', $input)->assertOk()->getContent());
        $this->assertSame('private', $live['mode']);
        $this->assertSame('Ayu', $live['config']['couple']['bride']['name']);
        $this->assertSame('en', $live['config']['locale']);
        $this->assertTrue($live['config']['entitlements']['customStyle']);
        $this->assertSame('Please join our celebration.', $live['config']['shareMessage']);
        $this->assertSame('Parkir di pintu timur.', $live['config']['guestInfo']['transport']);
        $this->assertSame('Mohon datang tepat waktu.', $live['config']['guestInfo']['note']);
        $this->assertSame('2027-07-20', $live['config']['rsvpDeadline']);
        $this->assertSame([], $live['config']['gallery']);
        $this->assertNull($live['rsvpEndpoint']);
        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->settings($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $this->assertSame($live['config'], $saved['config']);
        $this->assertSame($live['style'], $saved['style']);
        $invitation->update(['published_at' => now()]);
        $public = $this->get('/u/'.$invitation->slug)->assertOk()->assertSee('data-elegant-variant="celeste"', false)->getContent();
        $document = new \DOMDocument;
        $document->loadHTML($public, LIBXML_NOERROR | LIBXML_NOWARNING);
        $opening = (new \DOMXPath($document))->query('//*[@data-react-opening]')->item(0);
        $this->assertStringContainsString('--opening-bg:'.$saved['style']['palette']['bg'], $opening->getAttribute('style'));
        $this->assertStringContainsString('--opening-heading:'.$saved['style']['fontFamily'], $opening->getAttribute('style'));
    }

    public function test_lower_packages_cannot_enable_premium_template_features(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create(['published_at' => now()]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = array_replace($snapshot['limits'], ['photos' => 3, 'story' => false, 'video' => false, 'custom_style' => false, 'custom_music' => false]);
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $invitation->update(['details' => array_replace($invitation->details, ['story' => 'Should not leak', 'dresscode' => 'Private dress code', 'rundown' => 'Private schedule', 'inviting' => 'Private family list', 'gift_address' => 'Private shipping address', 'animation' => true])]);
        $public = $this->settings($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        foreach (['story', 'video', 'customMusic', 'customStyle', 'shipping'] as $feature) {
            $this->assertFalse($public['config']['entitlements'][$feature]);
        }
        $this->assertSame([], $public['config']['loveStory']);
        $this->assertFalse($public['config']['sections']['enabled']['extras']);
        $this->assertFalse($public['config']['sections']['enabled']['video']);
        $this->assertNull($public['config']['giftShipping']);
        $this->assertNull($public['videoUrl']);
    }

    public function test_only_published_invitations_persist_rsvp_and_escape_guest_names(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create(['published_at' => now()]);
        $html = $this->get('/u/'.$invitation->slug.'?'.http_build_query(['to' => '<script>unsafe</script>']))->assertOk()->assertDontSee('<script>unsafe</script>', false)->getContent();
        $public = $this->settings($html);
        $this->assertSame('public', $public['mode']);
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Sahabat', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia.'])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Sahabat']);
        $this->actingAs($invitation->user);
        $private = $this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->assertDontSee('data-react-opening', false);
        $this->assertNull($this->settings($private->getContent())['rsvpEndpoint']);
    }

    public function test_existing_category_covers_keep_their_original_designs(): void
    {
        $this->theme();
        $this->artisan('rimba:themes-sync', ['--theme' => ['noir-vow', 'olive-vow-scroll']])->assertSuccessful();
        $this->get('/preview/noir-vow')->assertOk()->assertSee('data-cover-design="cinematic"', false)->assertDontSee('celeste-amour/opening.css', false);
        $this->get('/preview/olive-vow-scroll')->assertOk()->assertSee('data-elegant-variant="olive"', false)->assertDontSee('celeste-amour/opening.css', false);
    }

    public function test_the_opening_uses_a_layered_envelope_and_one_accessible_open_control(): void
    {
        $theme = $this->theme();
        $response = $this->get('/preview/celeste-amour?to=Keluarga+Tercinta')->assertOk();
        $html = $response->getContent();
        if (getenv('RIMBA_CELESTE_COVER_FIXTURES') === '1') {
            $directory = storage_path('framework/testing/celeste-opening');
            File::ensureDirectoryExists($directory);
            File::put($directory.'/preview.html', $html);
            File::put($directory.'/renderer.html', $this->get($this->settings($html)['url'])->assertOk()->getContent());
            $invitation = Invitation::factory()->for($theme)->create([
                'published_at' => now(), 'first_published_at' => now(),
                'details' => ['bride' => 'Amelia Putri Maharani', 'groom' => 'Adrian Pratama Wijaya', 'title' => 'Undangan Pernikahan', 'date' => '2027-08-29', 'time' => '15:00', 'venue' => 'Villa Celeste', 'animation' => false],
            ]);
            File::put($directory.'/reduced.html', $this->get('/u/'.$invitation->slug.'?to=Keluarga+Besar+yang+Terkasih')->assertOk()->getContent());
            $invitation->update(['details' => array_replace($invitation->details, ['animation' => true])]);
            File::put($directory.'/long-names.html', $this->get('/u/'.$invitation->slug.'?to=Keluarga+Besar+yang+Terkasih')->assertOk()->getContent());
        }
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $opening = $xpath->query('//*[@data-react-opening]')->item(0);
        $this->assertSame('authored', $opening->getAttribute('data-cover-motion'));
        $this->assertSame(1, $xpath->query('.//h1', $opening)->length);
        $this->assertSame(1, $xpath->query('.//button[@data-opening-button and @disabled]', $opening)->length);
        $this->assertSame(1, $xpath->query('.//*[@class="celeste-envelope-letter" and @aria-hidden="true"]', $opening)->length);
        $this->assertSame(1, $xpath->query('.//*[@class="celeste-envelope-flap-front"]', $opening)->length);
        $this->assertSame(1, $xpath->query('.//*[@class="celeste-envelope-flap-back"]', $opening)->length);
        $this->assertStringContainsString('Keluarga Tercinta', $opening->textContent);
        $this->assertSame(0, $xpath->query('.//rimba-letter|.//rimba-char', $opening)->length);
    }
}
