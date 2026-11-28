<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\MasterTemplatePackage;
use App\Services\TemplatePackage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class CherieRougeIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => ['cherie-rouge-scroll']])->assertSuccessful();

        return Theme::where('slug', 'cherie-rouge-scroll')->firstOrFail();
    }

    private function bridge(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $node = $document->getElementById('rimba-renderer-config');
        $this->assertNotNull($node);

        return json_decode($node->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_selected_cherie_template_keeps_separate_transparent_cover_portraits_through_edit_preview_and_publication(): void
    {
        Storage::fake('local');
        $theme = $this->theme();
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->put(route('invitations.template', $invitation), ['theme_id' => $theme->id])->assertSessionHasNoErrors();
        $editor = $this->get(route('invitations.edit', $invitation))->assertOk();
        $editor->assertSee('name="cover_bride_photo"', false)->assertSee('name="cover_groom_photo"', false)->assertSee('PNG atau WebP transparan');
        $bride = file_get_contents(public_path('assets/renderers/cherie-rouge-scroll/images/rouge-bride-v1.webp'));
        $groom = file_get_contents(public_path('assets/renderers/cherie-rouge-scroll/images/rouge-groom-v1.webp'));
        $this->put(route('invitations.update', $invitation), array_replace($invitation->fresh()->details, [
            'cover_bride_photo' => UploadedFile::fake()->createWithContent('wanita.webp', $bride),
            'cover_groom_photo' => UploadedFile::fake()->createWithContent('pria.webp', $groom),
        ]))->assertSessionHasNoErrors();
        $saved = $invitation->fresh();
        $this->assertSame($theme->id, $saved->theme_id);
        foreach (['cover_bride_photo' => $bride, 'cover_groom_photo' => $groom] as $kind => $bytes) {
            $photo = collect($saved->media)->firstWhere('kind', $kind);
            $this->assertNotNull($photo);
            $this->assertSame($bytes, Storage::disk('local')->get($photo['path']));
        }
        $private = $this->bridge($this->get(route('invitations.preview', $saved))->assertOk()->getContent());
        $this->assertSame('cherie-rouge-scroll', $private['config']['templateId']);
        foreach (['cover_bride', 'cover_groom'] as $slot) {
            $this->assertCount(1, $private['config']['sectionPhotos'][$slot]);
        }
        $this->post(route('invitations.publish', $saved))->assertSessionHasNoErrors();
        $public = $this->bridge($this->get(route('invitations.show', $saved->slug))->assertOk()->getContent());
        $this->assertSame('cherie-rouge-scroll', $public['config']['templateId']);
        $this->assertSame($private['config']['sectionPhotos'], $public['config']['sectionPhotos']);
        $this->assertSame($saved->details['bride'], $public['config']['couple']['bride']['name']);
        $this->assertSame('', $public['config']['couple']['bride']['photo']);
        $this->artisan('rimba:themes-sync', ['--theme' => ['linen-vow-scroll']])->assertSuccessful();
        $other = Theme::where('slug', 'linen-vow-scroll')->firstOrFail();
        $this->put(route('invitations.template', $saved), ['theme_id' => $other->id])->assertSessionHasNoErrors();
        $changed = $this->bridge($this->get(route('invitations.preview', $saved))->assertOk()->getContent());
        $this->assertSame($other->id, $saved->fresh()->theme_id);
        $this->assertSame('linen-vow-scroll', $changed['config']['templateId']);
        $this->assertArrayNotHasKey('cover_bride', $changed['config']['sectionPhotos']);
        $this->assertArrayNotHasKey('cover_groom', $changed['config']['sectionPhotos']);
        $changedPublic = $this->bridge($this->get(route('invitations.show', $saved->slug))->assertOk()->getContent());
        $this->assertSame('linen-vow-scroll', $changedPublic['config']['templateId']);
        $this->assertArrayNotHasKey('cover_bride', $changedPublic['config']['sectionPhotos']);
    }

    public function test_cherie_cutout_uploads_require_supported_formats_and_follow_the_photo_quota(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->for($this->theme())->create();
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $invitation->details + [
            'cover_bride_photo' => UploadedFile::fake()->createWithContent('portrait.jpg', file_get_contents(public_path('assets/renderers/cherie-rouge-scroll/catalog-thumbnail.jpg'))),
        ])->assertSessionHasErrors('cover_bride_photo');
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['photos'] = 1;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $input = $invitation->details;
        foreach (['cover_bride_photo' => 'bride', 'cover_groom_photo' => 'groom'] as $field => $person) {
            $input[$field] = UploadedFile::fake()->createWithContent($person.'.webp', file_get_contents(public_path('assets/renderers/cherie-rouge-scroll/images/rouge-'.$person.'-v1.webp')));
        }
        $this->put(route('invitations.update', $invitation), $input)->assertSessionHasErrors('cover_bride_photo');
        $this->assertSame([], $invitation->fresh()->media);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_catalog_and_admin_share_a_minimalist_warisan_master_with_local_media(): void
    {
        $theme = $this->theme();
        $this->assertSame('Elegan', $theme->category);
        $this->get('/katalog')->assertOk()->assertSee('Cherie Rouge');
        $preview = $this->get('/preview/cherie-rouge-scroll')->assertOk();
        $preview->assertSee('data-cherie-opening', false)
            ->assertSee('cr-opening-letter', false)
            ->assertSee('cr-opening-flap', false)
            ->assertSee('/assets/renderers/cherie-rouge-scroll/opening.js')
            ->assertSee('/assets/renderers/cherie-rouge-scroll/images/rouge-envelope-v1.webp')
            ->assertDontSee('floral-wedding-door.png');
        $catalog = $this->bridge($preview->getContent());
        $this->assertSame('cherie-rouge-scroll', $catalog['config']['templateId']);
        $this->assertSame('warisan', $catalog['config']['previewPackage']);
        $this->assertNull($catalog['config']['entitlements']['photos']);
        foreach (['story', 'video', 'customMusic', 'customStyle', 'shipping'] as $right) {
            $this->assertTrue($catalog['config']['entitlements'][$right]);
        }
        foreach (['couple', 'lovestory', 'akad', 'resepsi', 'extras', 'dresscode', 'gallery', 'video', 'gift', 'rsvp', 'guestinfo'] as $section) {
            $this->assertTrue($catalog['config']['sections']['enabled'][$section]);
        }
        $this->assertStringStartsWith('/assets/renderers/cherie-rouge-scroll/', $catalog['videoUrl']);
        $this->assertStringStartsWith('/assets/renderers/cherie-rouge-scroll/', $catalog['config']['music']['src']);
        $this->assertStringContainsString('DEMO', $catalog['config']['bankAccounts'][0]['name']);
        $this->assertNull($catalog['rsvpEndpoint']);
        foreach ($catalog['config']['gallery'] as $photo) {
            $this->assertStringStartsWith('/assets/renderers/cherie-rouge-scroll/', $photo['src']);
            $this->assertFileExists(public_path(ltrim($photo['src'], '/')));
        }
        $this->get($catalog['url'])->assertOk()->assertSee('/assets/renderers/cherie-rouge-scroll/renderer.js');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $admin = $this->bridge($this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->getContent());
        $this->assertSame($catalog['config'], $admin['config']);
    }

    #[TestWith([false, false])]
    #[TestWith([true, false])]
    #[TestWith([true, true])]
    public function test_editor_publish_and_rsvp_preserve_customer_data_and_package_rights(bool $story, bool $premium): void
    {
        $theme = $this->theme();
        $invitation = Invitation::factory()->create();
        $order = $invitation->order;
        $snapshot = $order->plan_snapshot;
        $snapshot['limits'] = array_replace($snapshot['limits'], [
            'photos' => $premium ? null : ($story ? 25 : 15),
            'story' => $story, 'video' => $story, 'custom_music' => $story, 'custom_style' => $premium,
        ]);
        $order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user);
        $this->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $theme->id])->assertRedirect()->assertSessionHasNoErrors();
        $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Cherie Rouge');
        $input = array_replace($invitation->fresh()->details, [
            'language' => 'en', 'title' => 'Arif dan Nadia', 'bride' => 'Nadia', 'groom' => 'Arif',
            'bride_full_name' => 'Nadia Putri', 'greeting_heading' => 'Dear family', 'greeting_text' => 'Join our celebration.',
            'closing_heading' => 'See you soon', 'closing_text' => 'Thank you for your love.',
            'ceremony_label' => 'Our wedding ceremony',
        ]);
        if ($story) {
            $input += ['story' => 'We met in the garden.', 'dresscode' => 'Emerald and ivory', 'reception_venue' => 'Our family garden'];
        }
        if ($premium) {
            $input += [
                'gift_recipient' => 'Keluarga Uji', 'gift_address' => 'Alamat Keluarga Uji', 'gift_notes' => 'Hubungi keluarga',
                'rundown' => '09.00 Upacara keluarga', 'inviting' => 'Keluarga Besar Uji',
                'guest_transport' => 'Shuttle keluarga', 'guest_accommodation' => 'Penginapan keluarga',
                'guest_notes' => 'Gunakan alas kaki nyaman', 'rsvp_deadline' => $input['date'],
                'share_message' => 'Join Arif and Nadia in the garden.', 'theme_palette' => 'sage', 'font_style' => 'playfair-sc', 'animation' => '1',
            ];
        }
        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $private = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $config = $private['config'];
        $this->assertSame('cherie-rouge-scroll', $config['templateId']);
        $this->assertSame('Nadia', $config['couple']['bride']['name']);
        $this->assertSame('en', $config['locale']);
        $this->assertSame('Dear family', $config['greeting']['heading']);
        $this->assertSame('Our wedding ceremony', $config['events']['akad']['title']);
        $this->assertTrue($config['sections']['enabled']['couple']);
        $this->assertSame($story, $config['entitlements']['story']);
        $this->assertSame($premium, $config['entitlements']['customStyle']);
        $this->assertSame($premium, $private['style']['decorations']);
        $this->assertSame($premium, $config['entitlements']['shipping']);
        $this->assertSame($premium ? $input['share_message'] : '', $config['shareMessage']);
        $this->assertSame($premium ? null : ($story ? 25 : 15), $config['entitlements']['photos']);
        $this->assertSame([], $config['gallery']);
        $this->assertSame('', $config['music']['src']);
        $this->assertArrayNotHasKey('photo', $config['events']['akad']);
        $this->assertNull($private['videoUrl']);
        $this->assertNull($private['rsvpEndpoint']);
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertStringContainsString('/u/'.$invitation->slug, $public['config']['shareUrl']);
        $this->postJson($public['rsvpEndpoint'], [
            'name' => 'Tamu Cherie', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia.',
        ])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Cherie']);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    public function test_generated_assets_have_integrity_and_the_master_is_exportable(): void
    {
        $this->theme();
        $root = resource_path('invitations/themes/elegant/cherie-rouge-scroll/');
        $manifest = json_decode(file_get_contents($root.'assets.manifest.json'), true, flags: JSON_THROW_ON_ERROR);
        foreach ($manifest['assets'] as $asset) {
            $this->assertFileExists($root.$asset['path']);
            $this->assertSame($asset['sha256'], hash_file('sha256', $root.$asset['path']));
        }
        $archive = app(MasterTemplatePackage::class)->example('cherie-rouge-scroll');
        try {
            $this->assertLessThanOrEqual(10485760, filesize($archive));
            $prepared = app(TemplatePackage::class)->prepare(new UploadedFile($archive, 'vellum-master.zip', null, null, true));
            $this->assertSame('cherie-rouge-scroll', $prepared['manifest']['theme_id']);
            $this->assertArrayHasKey('renderer.js', $prepared['files']);
        } finally {
            @unlink($archive);
        }
    }

    #[TestWith(['1', true])]
    #[TestWith(['0', false])]
    #[TestWith(['', null])]
    public function test_saved_section_motion_is_preserved_in_private_and_published_invitations(string $choice, ?bool $expected): void
    {
        $theme = $this->theme();
        $invitation = Invitation::factory()->for($theme)->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user);

        $input = array_replace($invitation->details, ['animation' => $choice]);
        $this->put(route('invitations.update', $invitation), $input)->assertRedirect()->assertSessionHasNoErrors();
        $this->post(route('invitations.publish', $invitation))->assertRedirect()->assertSessionHasNoErrors();

        foreach ([route('invitations.preview', $invitation), route('invitations.show', $invitation->slug)] as $url) {
            $settings = $this->bridge($this->get($url)->assertOk()->getContent());
            $this->assertSame($expected, $settings['style']['animation']);
            $this->assertSame($expected !== false, $settings['style']['decorations']);
        }
    }
}
