<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\MasterTemplatePackage;
use App\Services\TemplatePackage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class SerambiKencanaIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => ['serambi-kencana']])->assertSuccessful();

        return Theme::where('slug', 'serambi-kencana')->firstOrFail();
    }

    private function bridge(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $node = $document->getElementById('rimba-renderer-config');
        $this->assertNotNull($node);

        return json_decode($node->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_catalog_and_admin_share_an_adat_warisan_master_with_local_media(): void
    {
        $theme = $this->theme();
        $this->assertSame('Adat', $theme->category);
        $this->get('/katalog')->assertOk()->assertSee('Serambi Kencana');
        $preview = $this->get('/preview/serambi-kencana')->assertOk();
        $preview->assertSee('data-cover="serambi-kencana"', false)
            ->assertSee('/assets/renderers/serambi-kencana/images/gold-lantern.webp')
            ->assertSee('/assets/renderers/serambi-kencana/images/refresh/serambi-portal-v2.webp')
            ->assertSee('/assets/renderers/serambi-kencana/opening-refresh.css')
            ->assertSee('sk-portal-half sk-portal-left', false)
            ->assertSee('sk-portal-half sk-portal-right', false)
            ->assertDontSee('floral-wedding-door.png');
        $catalog = $this->bridge($preview->getContent());
        $this->assertSame('serambi-kencana', $catalog['config']['templateId']);
        $this->assertSame('warisan', $catalog['config']['previewPackage']);
        $this->assertNull($catalog['config']['entitlements']['photos']);
        foreach (['story', 'video', 'customMusic', 'customStyle', 'shipping'] as $right) {
            $this->assertTrue($catalog['config']['entitlements'][$right]);
        }
        foreach (['couple', 'lovestory', 'akad', 'resepsi', 'extras', 'dresscode', 'gallery', 'video', 'gift', 'rsvp', 'guestinfo'] as $section) {
            $this->assertTrue($catalog['config']['sections']['enabled'][$section]);
        }
        $this->assertStringStartsWith('/assets/renderers/serambi-kencana/', $catalog['videoUrl']);
        $this->assertStringStartsWith('/assets/renderers/serambi-kencana/', $catalog['config']['music']['src']);
        $this->assertStringContainsString('DEMO', $catalog['config']['bankAccounts'][0]['name']);
        $this->assertNull($catalog['rsvpEndpoint']);
        foreach ($catalog['config']['gallery'] as $photo) {
            $this->assertStringStartsWith('/assets/renderers/serambi-kencana/', $photo['src']);
            $this->assertFileExists(public_path(ltrim($photo['src'], '/')));
        }
        $this->get($catalog['url'])->assertOk()->assertSee('/assets/renderers/serambi-kencana/renderer.js');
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
        $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Serambi Kencana');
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
        $this->assertSame('serambi-kencana', $config['templateId']);
        $this->assertSame('Nadia', $config['couple']['bride']['name']);
        $this->assertSame('en', $config['locale']);
        $this->assertSame('Dear family', $config['greeting']['heading']);
        $this->assertSame('Our wedding ceremony', $config['events']['akad']['title']);
        $this->assertTrue($config['sections']['enabled']['couple']);
        $this->assertSame($story, $config['entitlements']['story']);
        $this->assertSame($premium, $config['entitlements']['customStyle']);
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
            'name' => 'Tamu Serambi', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia.',
        ])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Serambi']);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    public function test_generated_assets_have_integrity_and_the_master_is_exportable(): void
    {
        $this->theme();
        $root = resource_path('invitations/themes/adat/serambi-kencana/');
        $manifest = json_decode(file_get_contents($root.'assets.manifest.json'), true, flags: JSON_THROW_ON_ERROR);
        foreach ($manifest['assets'] as $asset) {
            $this->assertFileExists($root.$asset['path']);
            $this->assertSame($asset['sha256'], hash_file('sha256', $root.$asset['path']));
        }
        $archive = app(MasterTemplatePackage::class)->example('serambi-kencana');
        try {
            $this->assertLessThanOrEqual(10485760, filesize($archive));
            $prepared = app(TemplatePackage::class)->prepare(new UploadedFile($archive, 'serambi-master.zip', null, null, true));
            $this->assertSame('serambi-kencana', $prepared['manifest']['theme_id']);
            $this->assertArrayHasKey('renderer.js', $prepared['files']);
        } finally {
            @unlink($archive);
        }
    }
}
