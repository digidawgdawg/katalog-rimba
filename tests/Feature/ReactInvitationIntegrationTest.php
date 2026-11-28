<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReactInvitationIntegrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['rimba.bundled_renderers' => false]);
    }

    public function test_prada_copy_can_be_edited_previewed_saved_and_reset_to_template_defaults(): void
    {
        config(['rimba.react_renderers.prada-melati' => 'http://127.0.0.1:3102']);
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $theme = Theme::where('slug', 'prada-melati')->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $input = $invitation->details + ['greeting_heading' => 'Salam bahagia', 'greeting_text' => 'Kami mengundang keluarga tersayang.', 'closing_heading' => 'Sampai berjumpa', 'closing_text' => 'Terima kasih atas doa Anda.', 'closing_source' => 'Keluarga kami'];
        $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk()->assertSee('name="greeting_text"', false)->assertSee('name="closing_text"', false);
        $live = $this->bridge($this->post(route('invitations.preview.live', $invitation), $input)->assertOk()->getContent());
        $this->assertSame('Salam bahagia', $live['config']['greeting']['heading']);
        $this->assertSame('Sampai berjumpa', $live['config']['closing']['heading']);
        $this->assertArrayNotHasKey('greeting_text', $invitation->fresh()->details);
        $this->put(route('invitations.update', $invitation), $input)->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertSame($live['config']['greeting'], $saved['config']['greeting']);
        $this->assertSame($live['config']['closing'], $saved['config']['closing']);
        $this->put(route('invitations.update', $invitation), array_replace($input, ['greeting_heading' => '', 'closing_text' => '', 'closing_source' => '']))->assertSessionHasNoErrors();
        $cleared = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertSame('بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ', $cleared['config']['greeting']['heading']);
        $this->assertStringContainsString('pasangan-pasangan untukmu', $cleared['config']['closing']['text']);
        $this->assertSame('QS. Ar-Rum: 21', $cleared['config']['closing']['source']);
        $this->assertSame('Kami mengundang keluarga tersayang.', $cleared['config']['greeting']['text']);
    }

    public function test_prada_master_connects_catalog_admin_editor_and_published_rsvp_with_package_gates(): void
    {
        config(['rimba.react_renderers.prada-melati' => 'http://127.0.0.1:3102']);
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $theme = Theme::where('slug', 'prada-melati')->firstOrFail();
        $demo = $this->bridge($this->get('/preview/'.$theme->slug)->assertOk()->getContent());
        $this->assertSame('prada-melati', $demo['config']['templateId']);
        $this->assertSame('1.0.0', $demo['config']['templateVersion']);
        $this->assertSame('http://127.0.0.1:3102', $demo['origin']);
        $this->assertNull($demo['rsvpEndpoint']);
        $this->assertSame('BANK DEMO', $demo['config']['bankAccounts'][0]['bank']);
        $this->assertSame('warisan', $demo['config']['previewPackage']);
        $invitation = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = false;
        $snapshot['limits']['video'] = false;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user);
        $live = $this->bridge($this->post('/invitations/'.$invitation->id.'/preview', array_replace($invitation->details, ['bride' => 'Nadia']))->assertOk()->getContent());
        $this->assertSame('Nadia', $live['config']['couple']['bride']['name']);
        $this->assertNull($live['rsvpEndpoint']);
        $this->assertSame('Sari', $invitation->fresh()->details['bride']);
        $invitation->update(['details' => $invitation->details + ['rundown' => 'Acara rahasia', 'inviting' => 'Keluarga Budi', 'animation' => true]]);
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertFalse($public['config']['sections']['enabled']['rundown']);
        $this->assertFalse($public['config']['sections']['enabled']['turut']);
        $this->assertNull($public['videoUrl']);
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Budi', 'attendance' => 'yes', 'guests' => 2])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Budi']);
        $admin = User::factory()->create(['is_admin' => true]);
        $adminPreview = $this->bridge($this->asAdmin($admin)->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->getContent());
        $this->assertSame('prada-melati', $adminPreview['config']['templateId']);
    }

    private function theme(): Theme
    {
        config(['rimba.react_renderers.warm-narrative' => 'http://127.0.0.1:3101']);
        $this->artisan('rimba:themes-sync')->assertSuccessful();

        return Theme::where('slug', 'warm-narrative')->firstOrFail();
    }

    public function test_warm_closing_preserves_original_defaults_and_resets_when_custom_copy_is_cleared(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create(['published_at' => now()]);
        $this->actingAs($invitation->user);
        $original = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertSame('Terima Kasih', $original['config']['closing']['heading']);
        $this->assertSame('QS. Ar-Rum: 21', $original['config']['closing']['source']);

        $input = array_replace($invitation->details, ['closing_heading' => 'Sampai berjumpa', 'closing_text' => 'Terima kasih dari keluarga kami.', 'closing_source' => 'Keluarga besar']);
        $this->put(route('invitations.update', $invitation), $input)->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertSame('Terima kasih dari keluarga kami.', $saved['config']['closing']['text']);

        $this->put(route('invitations.update', $invitation), array_replace($input, ['closing_heading' => '', 'closing_text' => '', 'closing_source' => '']))->assertSessionHasNoErrors();
        $cleared = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertSame('Terima Kasih', $cleared['config']['closing']['heading']);
        $this->assertStringContainsString('pasangan-pasangan untukmu', $cleared['config']['closing']['text']);
        $this->assertSame('QS. Ar-Rum: 21', $cleared['config']['closing']['source']);
    }

    /** @return array<string, mixed> */
    private function bridge(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $script = $document->getElementById('rimba-renderer-config');
        $this->assertNotNull($script);

        return json_decode($script->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_catalog_uses_the_original_renderer_and_cover_without_enabling_demo_rsvp(): void
    {
        $theme = $this->theme();

        $response = $this->get('/preview/'.$theme->slug)->assertOk()->assertSee('data-react-invitation', false)
            ->assertSee('http://127.0.0.1:3101/rimba')->assertDontSee('class="react-invitation-nav"', false);
        $bridge = $this->bridge($response->getContent());

        $this->assertSame('http://127.0.0.1:3101', $bridge['origin']);
        $this->assertSame('catalog', $bridge['mode']);
        $this->assertNull($bridge['rsvpEndpoint']);
        $this->assertSame('BANK DEMO', $bridge['config']['bankAccounts'][0]['bank']);
        $this->assertSame('warisan', $bridge['config']['previewPackage']);
        preg_match('/(?:^|;\s*)frame-src\s+([^;]+)/', $response->headers->get('Content-Security-Policy'), $frameDirective);
        $frameSources = preg_split('/\s+/', trim($frameDirective[1] ?? ''));
        $this->assertContains("'self'", $frameSources);
        $this->assertContains('http://127.0.0.1:3101', $frameSources);
        $this->assertStringContainsString('original-previews/warm-narrative.jpg', $theme->coverUrl());
        Theme::where('id', '<>', $theme->id)->update(['is_active' => false]);
        $this->get('/katalog?kategori=Adat')->assertOk()->assertSee('assets/renderers/warm-narrative/catalog-thumbnail.jpg')->assertDontSee('<iframe', false);
    }

    public function test_customer_preview_uses_unsaved_data_and_never_submits_rsvp_or_changes_the_database(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create();
        $input = array_replace($invitation->details, ['title' => 'Ngunduh Mantu', 'bride' => 'Nadia', 'venue' => 'Pendopo Baru', 'bride_parents' => 'Putri Bapak Budi']);

        $response = $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/preview?to=Keluarga+Budi', $input)->assertOk();
        $bridge = $this->bridge($response->getContent());

        $this->assertSame('private', $bridge['mode']);
        $this->assertNull($bridge['rsvpEndpoint']);
        $this->assertSame('Nadia', $bridge['config']['couple']['bride']['name']);
        $this->assertSame('Ngunduh Mantu', $bridge['config']['coverTitle']);
        $this->assertSame('Putri Bapak Budi', $bridge['config']['couple']['bride']['parents']);
        $this->assertSame('Pendopo Baru', $bridge['config']['events']['akad']['venue']);
        $this->assertSame('Sari', $invitation->fresh()->details['bride']);
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
    }

    public function test_published_renderer_uses_customer_data_and_real_rsvp(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create(['published_at' => now()]);

        $response = $this->get('/u/'.$invitation->slug.'?to=Budi')->assertOk()->assertHeader('Cache-Control', 'no-store, private');
        $bridge = $this->bridge($response->getContent());
        $this->assertSame('public', $bridge['mode']);
        $this->assertSame(route('rsvp.store', $invitation->slug), $bridge['rsvpEndpoint']);
        $this->assertSame('Sari', $bridge['config']['couple']['bride']['name']);
        $this->postJson($bridge['rsvpEndpoint'], ['name' => 'Budi', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat!'])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Budi']);
    }

    public function test_editor_allows_the_renderer_in_inherited_csp_and_saves_couple_profile(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create();
        $response = $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Orang tua mempelai wanita');
        preg_match('/(?:^|;\s*)frame-src\s+([^;]+)/', $response->headers->get('Content-Security-Policy'), $frameDirective);
        $frameSources = preg_split('/\s+/', trim($frameDirective[1] ?? ''));
        $this->assertContains("'self'", $frameSources);
        $this->assertContains('http://127.0.0.1:3101', $frameSources);
        $this->put('/invitations/'.$invitation->id, $invitation->details + ['bride_full_name' => 'Sari Dewi', 'bride_parents' => 'Bapak Budi', 'hashtag' => '#SariLiber'])
            ->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame('Sari Dewi', $invitation->fresh()->details['bride_full_name']);
    }

    public function test_private_customer_data_is_not_available_to_another_account(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create();
        $this->get('/u/'.$invitation->slug)->assertNotFound();
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    public function test_admin_preview_uses_the_same_renderer_and_empty_dates_are_safe_in_the_customer_editor(): void
    {
        $theme = $this->theme();
        $admin = User::factory()->create(['is_admin' => true]);
        $response = $this->asAdmin($admin)->get('/admin/themes/'.$theme->id.'/preview?embedded=1')->assertOk();
        $this->assertSame('catalog', $this->bridge($response->getContent())['mode']);
        $invitation = Invitation::factory()->for($theme)->create(['details' => ['bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Pernikahan']]);
        $response = $this->actingAs($invitation->user, 'web')->get('/invitations/'.$invitation->id.'/preview')->assertOk();
        $this->assertSame('', $this->bridge($response->getContent())['config']['weddingDate']);
    }

    public function test_bridge_escapes_customer_text_and_rejects_unsafe_renderer_configuration(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create(['published_at' => now()]);
        $invitation->update(['details' => array_replace($invitation->details, ['bride' => '</script><script>alert(1)</script>'])]);
        $response = $this->get('/u/'.$invitation->slug)->assertOk()->assertDontSee('</script><script>alert(1)</script>', false);
        $this->assertSame('</script><script>alert(1)</script>', $this->bridge($response->getContent())['config']['couple']['bride']['name']);
        config(['rimba.react_renderers.warm-narrative' => 'javascript:alert(1)']);
        $this->get('/preview/warm-narrative')->assertOk()->assertDontSee('data-react-invitation', false);

    }

    public function test_warisan_animation_choice_and_layout_data_match_before_and_after_saving(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create(['published_at' => now()]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['name'] = 'Warisan';
        $snapshot['limits']['custom_style'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);

        $editor = $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/edit')->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($editor->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $animationSelect = $document->getElementById('invitation-animation');
        $this->assertNotNull($animationSelect);
        $this->assertSame('selected', $animationSelect->getElementsByTagName('option')->item(0)->getAttribute('selected'));

        foreach (['' => null, '1' => true, '0' => false] as $value => $expected) {
            $input = array_replace($invitation->details, ['animation' => (string) $value, 'font_style' => 'classic', 'accent' => '#C07830']);
            $preview = $this->post('/invitations/'.$invitation->id.'/preview', $input)->assertOk();
            $before = $this->bridge($preview->getContent());
            $this->assertSame($expected, $before['style']['animation']);

            $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
            $saved = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
            $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
            $this->assertSame($before['style'], $saved['style']);
            $this->assertSame($saved['style'], $public['style']);
            $this->assertSame($before['config'], $saved['config']);
            $this->assertSame($saved['config']['couple'], $public['config']['couple']);
            $this->assertSame($expected, isset($invitation->fresh()->details['animation']) ? (bool) $invitation->fresh()->details['animation'] : null);

            $editor = $this->get('/invitations/'.$invitation->id.'/edit')->assertOk();
            $document->loadHTML($editor->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
            foreach ($document->getElementById('invitation-animation')->getElementsByTagName('option') as $option) {
                if ($option->hasAttribute('selected')) {
                    $this->assertSame((string) $value, $option->getAttribute('value'));
                }
            }
        }
    }

    public function test_extra_sections_receive_customer_content_only_when_included_in_the_package(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create([
            'published_at' => now(),
            'media' => [['kind' => 'video', 'path' => 'invitations/example/video.mp4']],
        ]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['name'] = 'Warisan';
        $snapshot['limits']['custom_style'] = true;
        $snapshot['limits']['video'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $input = $invitation->details + ['rundown' => "09:00 Akad nikah\n11:00 Resepsi", 'inviting' => "Keluarga Budi\nKeluarga Dewi", 'animation' => '1'];
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();

        $saved = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertTrue($saved['config']['sections']['enabled']['rundown']);
        $this->assertTrue($saved['config']['sections']['enabled']['turut']);
        $this->assertSame([['time' => '09:00', 'title' => 'Akad nikah'], ['time' => '11:00', 'title' => 'Resepsi']], $saved['config']['rundown']['akad']);
        $this->assertSame("Keluarga Budi\nKeluarga Dewi", $saved['config']['turutMengundang'][0]['name']);
        $this->assertSame(route('invitations.media', [$invitation->id, 0]), $saved['videoUrl']);
        $this->assertSame($saved['videoUrl'], $public['videoUrl']);
        $this->assertSame($saved['config']['rundown'], $public['config']['rundown']);
        $this->assertSame($saved['config']['turutMengundang'], $public['config']['turutMengundang']);

        $snapshot['limits']['custom_style'] = false;
        $snapshot['limits']['video'] = false;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $limited = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertFalse($limited['config']['sections']['enabled']['rundown']);
        $this->assertFalse($limited['config']['sections']['enabled']['turut']);
        $this->assertSame([], $limited['config']['rundown']['akad']);
        $this->assertSame([], $limited['config']['turutMengundang']);
        $this->assertNull($limited['videoUrl']);
    }

    public function test_warisan_profiles_palette_and_registered_font_reach_the_live_and_saved_renderer(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create(['published_at' => now()]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $input = $invitation->details + ['bride_instagram' => '@sari.dewi', 'groom_instagram' => '@liber_jaya', 'theme_palette' => 'sage', 'font_style' => 'playfair-sc'];
        $this->actingAs($invitation->user);
        $live = $this->bridge($this->post('/invitations/'.$invitation->id.'/preview', $input)->assertOk()->getContent());
        $this->put('/invitations/'.$invitation->id, $input)->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertSame($live['style'], $saved['style']);
        $this->assertSame('#f1f5ec', $saved['style']['palette']['bg']);
        $this->assertSame('"Playfair Display SC", Georgia, serif', $saved['style']['fontFamily']);
        $this->assertSame('https://www.instagram.com/sari.dewi/', $saved['config']['couple']['bride']['instagram']);
        $this->assertSame('https://www.instagram.com/liber_jaya/', $saved['config']['couple']['groom']['instagram']);
    }
}
