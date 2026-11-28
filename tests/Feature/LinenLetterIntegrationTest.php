<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LinenLetterIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['linen-letter']])->assertSuccessful();

        return Theme::where('slug', 'linen-letter')->firstOrFail();
    }

    private function settings(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);

        return json_decode($document->getElementById('rimba-renderer-config')->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_the_catalog_and_admin_share_the_new_minimalist_master_with_all_warisan_features(): void
    {
        $theme = $this->theme();
        $this->assertSame('Minimalis', $theme->category);
        $this->assertStringContainsString('Amplop taupe', $theme->description());
        $this->get('/katalog?kategori=Minimalis')->assertOk()->assertSee('Linen Letter')->assertSee('/preview/linen-letter', false);
        $response = $this->get('/preview/linen-letter?to=Keluarga+Tercinta')->assertOk()->assertSee('data-opening-style="minimalist"', false)->assertSee('data-cover-design="cinematic"', false)->assertDontSee('linen-letter-opening.css', false)->assertDontSee('data-adat-cover', false);
        $settings = $this->settings($response->getContent());
        $this->assertSame('linen-letter', $settings['config']['templateId']);
        $this->assertSame('warisan', $settings['config']['previewPackage']);
        $this->assertNull($settings['config']['entitlements']['photos']);
        foreach (['story', 'video', 'customMusic', 'customStyle', 'shipping'] as $feature) {
            $this->assertTrue($settings['config']['entitlements'][$feature]);
        }
        foreach (['couple', 'lovestory', 'resepsi', 'dresscode', 'gallery', 'gift', 'video', 'rsvp', 'extras', 'location'] as $section) {
            $this->assertTrue($settings['config']['sections']['enabled'][$section]);
        }
        $this->assertCount(4, $settings['config']['gallery']);
        $this->assertNull($settings['rsvpEndpoint']);
        $this->assertFileExists(public_path(ltrim($settings['videoUrl'], '/')));
        foreach ($settings['config']['gallery'] as $photo) {
            $this->assertStringStartsWith('/assets/renderers/linen-letter/', $photo['src']);
            $this->assertFileExists(public_path(ltrim($photo['src'], '/')));
        }
        $this->get($settings['url'])->assertOk()->assertSee('/assets/renderers/linen-letter/renderer.js');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertSee('Linen Letter');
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
        $live = $this->settings($this->post('/invitations/'.$invitation->id.'/preview', $input)->assertOk()->getContent());
        $this->assertSame('private', $live['mode']);
        $this->assertSame('Ayu', $live['config']['couple']['bride']['name']);
        $this->assertSame('en', $live['config']['locale']);
        $this->assertTrue($live['config']['entitlements']['customStyle']);
        $this->assertSame('Please join our celebration.', $live['config']['shareMessage']);
        $this->assertSame([], $live['config']['gallery']);
        $this->assertNull($live['rsvpEndpoint']);
        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->settings($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $this->assertSame($live['config'], $saved['config']);
        $this->assertSame($live['style'], $saved['style']);
        $invitation->update(['published_at' => now()]);
        $public = $this->get('/u/'.$invitation->slug)->assertOk()->assertSee('data-cover-design="cinematic"', false)->getContent();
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

    public function test_the_linen_letter_cover_does_not_replace_existing_minimalist_covers(): void
    {
        $this->theme();
        $this->artisan('rimba:themes-sync', ['--theme' => ['noir-vow']])->assertSuccessful();
        $this->get('/preview/noir-vow')->assertOk()->assertSee('data-cover-design="cinematic"', false)->assertDontSee('linen-letter-opening.css', false)->assertDontSee('data-letter-cover', false);
    }
}
