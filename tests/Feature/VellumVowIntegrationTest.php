<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\MasterTemplatePackage;
use App\Services\TemplatePackage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Vite;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class VellumVowIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        if (getenv('RIMBA_VELLUM_COVER_FIXTURES') === '1') {
            Vite::useHotFile(storage_path('framework/testing/vellum-cover-no-dev.hot'));
        }
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => ['vellum-vow-scroll']])->assertSuccessful();

        return Theme::where('slug', 'vellum-vow-scroll')->firstOrFail();
    }

    private function bridge(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $node = $document->getElementById('rimba-renderer-config');
        $this->assertNotNull($node);

        return json_decode($node->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_catalog_and_admin_share_a_minimalist_warisan_master_with_local_media(): void
    {
        $theme = $this->theme();
        $this->assertSame('Minimalis', $theme->category);
        $this->get('/katalog')->assertOk()->assertSee('Vellum Vow');
        $preview = $this->get('/preview/vellum-vow-scroll')->assertOk();
        $preview->assertSee('data-cover-design="vellum"', false)
            ->assertSee('data-cover-motion="authored"', false)
            ->assertSee('data-vellum-letter-viewport', false)
            ->assertSee('data-vellum-letter', false)
            ->assertSee('/assets/vellum-opening.js', false)
            ->assertSee('class="vv-opening-envelope-wrap"', false)
            ->assertSee('/assets/renderers/vellum-vow-scroll/images/ivory-envelope.webp')
            ->assertDontSee('floral-wedding-door.png');
        $catalog = $this->bridge($preview->getContent());
        if (getenv('RIMBA_VELLUM_COVER_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('framework/testing/vellum-opening'));
            File::put(storage_path('framework/testing/vellum-opening/catalog.json'), json_encode(['html' => $preview->getContent(), 'settings' => $catalog, 'frame' => $this->get($catalog['url'])->assertOk()->getContent()], JSON_THROW_ON_ERROR));
        }
        $this->assertSame('vellum-vow-scroll', $catalog['config']['templateId']);
        $this->assertSame('warisan', $catalog['config']['previewPackage']);
        $this->assertNull($catalog['config']['entitlements']['photos']);
        foreach (['story', 'video', 'customMusic', 'customStyle', 'shipping'] as $right) {
            $this->assertTrue($catalog['config']['entitlements'][$right]);
        }
        foreach (['couple', 'lovestory', 'akad', 'resepsi', 'extras', 'dresscode', 'gallery', 'video', 'gift', 'rsvp', 'guestinfo'] as $section) {
            $this->assertTrue($catalog['config']['sections']['enabled'][$section]);
        }
        $this->assertStringStartsWith('/assets/renderers/vellum-vow-scroll/', $catalog['videoUrl']);
        $this->assertStringStartsWith('/assets/renderers/vellum-vow-scroll/', $catalog['config']['music']['src']);
        $this->assertStringContainsString('DEMO', $catalog['config']['bankAccounts'][0]['name']);
        $this->assertNull($catalog['rsvpEndpoint']);
        foreach ($catalog['config']['gallery'] as $photo) {
            $this->assertStringStartsWith('/assets/renderers/vellum-vow-scroll/', $photo['src']);
            $this->assertFileExists(public_path(ltrim($photo['src'], '/')));
        }
        $this->get($catalog['url'])->assertOk()->assertSee('/assets/renderers/vellum-vow-scroll/renderer.js');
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
        $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Vellum Vow');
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
        $this->assertSame('vellum-vow-scroll', $config['templateId']);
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
        $published = $this->get('/u/'.$invitation->slug)->assertOk()->assertSee('data-cover-motion="authored"', false)->assertSee('data-vellum-letter', false)->assertSee('Open invitation');
        $public = $this->bridge($published->getContent());
        $this->assertStringContainsString('/u/'.$invitation->slug, $public['config']['shareUrl']);
        $this->postJson($public['rsvpEndpoint'], [
            'name' => 'Tamu Vellum', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia.',
        ])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Vellum']);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    public function test_generated_assets_have_integrity_and_the_master_is_exportable(): void
    {
        $this->theme();
        $root = resource_path('invitations/themes/minimalist/vellum-vow-scroll/');
        $manifest = json_decode(file_get_contents($root.'assets.manifest.json'), true, flags: JSON_THROW_ON_ERROR);
        foreach ($manifest['assets'] as $asset) {
            $this->assertFileExists($root.$asset['path']);
            $this->assertSame($asset['sha256'], hash_file('sha256', $root.$asset['path']));
        }
        $archive = app(MasterTemplatePackage::class)->example('vellum-vow-scroll');
        try {
            $this->assertLessThanOrEqual(10485760, filesize($archive));
            $prepared = app(TemplatePackage::class)->prepare(new UploadedFile($archive, 'vellum-master.zip', null, null, true));
            $this->assertSame('vellum-vow-scroll', $prepared['manifest']['theme_id']);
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
