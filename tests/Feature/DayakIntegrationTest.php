<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class DayakIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => ['dayak'], '--restore' => true])->assertSuccessful();

        return Theme::where('slug', 'dayak')->firstOrFail();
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

    public function test_dayak_is_an_adat_master_with_pavilion_content_and_local_artwork(): void
    {
        $theme = $this->theme();
        $this->assertSame('Adat', $theme->category);
        $this->get('/katalog')->assertOk()->assertSee('Dayak')->assertSee('/preview/dayak', false);
        $catalog = $this->bridge($this->get('/preview/dayak')->assertOk()->getContent());
        $this->assertSame('dayak', $catalog['config']['templateId']);
        foreach (['cover', 'greeting', 'couple', 'lovestory', 'akad', 'resepsi', 'dresscode', 'gallery', 'video', 'rsvp', 'gift', 'rundown', 'turut', 'closing'] as $id) {
            $this->assertContains($id, $catalog['config']['sections']['order']);
            $this->assertTrue($catalog['config']['sections']['enabled'][$id]);
        }
        $this->assertCount(3, $catalog['config']['loveStory']);
        $this->assertCount(4, $catalog['config']['gallery']);
        $this->assertNull($catalog['rsvpEndpoint']);
        $this->get($catalog['url'])->assertOk()->assertSee('/assets/renderers/dayak/renderer.js');
        $this->assertFileExists(public_path('assets/renderers/dayak/images/dayak-frame.webp'));
        foreach (['corner', 'band', 'beads', 'fern', 'hornbill'] as $ornament) {
            $this->assertFileExists(public_path('assets/renderers/dayak/images/dayak-'.$ornament.'-v3.webp'));
        }
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $admin = $this->bridge($this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->getContent());
        $this->assertSame($catalog['config'], $admin['config']);
    }

    public function test_dayak_entry_preserves_customer_names_and_works_without_a_photo(): void
    {
        $config = app(WorkspaceThemeCatalog::class)->definition('dayak')['sample'];
        $config['gallery'] = [];
        $config['sectionPhotos']['cover'] = [];
        $config['couple']['bride']['name'] = 'Mishel <Keluarga>';
        $settings = ['config' => $config, 'mode' => 'public', 'style' => ['animation' => false]];

        $html = view('components.invitation-opening', ['settings' => $settings])->render();

        $this->assertStringContainsString('Mishel &lt;Keluarga&gt;', $html);
        $this->assertStringContainsString('/assets/renderers/dayak/images/dayak-opening-v2.webp', $html);
        $this->assertStringContainsString('dayak-opening-emblem', $html);
        $this->assertStringContainsString('/assets/renderers/dayak/images/dayak-band-v3.webp', $html);
        $this->assertStringContainsString('/assets/renderers/dayak/images/dayak-corner-v3.webp', $html);
        $this->assertStringContainsString('data-opening-motion="reduced"', $html);
        $this->assertStringContainsString('data-opening-button disabled', $html);
        $this->assertStringNotContainsString('src=""', $html);
        $this->assertStringNotContainsString('rimba-opening-art', $html);
        $this->assertStringNotContainsString('Preview Warisan', $html);
    }

    #[TestWith([false, false])]
    #[TestWith([true, true])]
    public function test_customers_edit_publish_and_receive_rsvp_using_their_package(bool $story, bool $customStyle): void
    {
        $theme = $this->theme();
        $invitation = Invitation::factory()->create();
        $order = $invitation->order;
        $snapshot = $order->plan_snapshot;
        $snapshot['limits'] = array_replace($snapshot['limits'], ['story' => $story, 'custom_style' => $customStyle]);
        $order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user);
        $this->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $theme->id])->assertRedirect()->assertSessionHasNoErrors();
        $input = array_replace($invitation->fresh()->details, [
            'language' => 'en', 'title' => 'Perayaan Nadia dan Arif', 'bride' => 'Nadia', 'groom' => 'Arif',
            'greeting_heading' => 'Salam Keluarga', 'greeting_text' => 'Mari merayakan bersama keluarga kami.',
            'closing_heading' => 'Sampai Berjumpa', 'closing_text' => 'Terima kasih atas kehadiran Anda.',
            'ceremony_label' => 'Upacara Keluarga',
        ]);
        if ($story) {
            $input += ['story' => 'Pertemuan pertama kami.', 'dresscode' => 'Warna bumi', 'reception_venue' => 'Balai Keluarga'];
        }
        if ($customStyle) {
            $input += ['gift_recipient' => 'Penerima Uji', 'gift_address' => 'Alamat Uji', 'gift_notes' => 'Hubungi keluarga', 'rundown' => '09.00 Upacara keluarga', 'inviting' => 'Keluarga Besar'];
        }
        $draft = $this->bridge($this->post('/invitations/'.$invitation->id.'/preview', $input)->assertOk()->getContent());
        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $this->assertSame($draft['config'], $saved['config']);
        $this->assertSame('dayak', $saved['config']['templateId']);
        $this->assertSame('en', $saved['config']['locale']);
        $this->assertSame($input['greeting_text'], $saved['config']['greeting']['text']);
        $this->assertSame('Upacara Keluarga', $saved['config']['events']['akad']['title']);
        $this->assertSame($story, $saved['config']['sections']['enabled']['lovestory']);
        $this->assertSame($customStyle, $saved['config']['sections']['enabled']['rundown']);
        $this->assertSame($customStyle, $saved['config']['giftShipping'] !== null);
        $this->assertSame([], $saved['config']['gallery']);
        $this->assertSame('', $saved['config']['music']['src']);
        $this->assertNull($saved['rsvpEndpoint']);
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertStringContainsString('/u/'.$invitation->slug, $public['config']['shareUrl']);
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Dayak', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia.'])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Dayak']);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    public function test_gallery_keeps_all_photos_allowed_by_an_unlimited_order(): void
    {
        $theme = $this->theme();
        $invitation = Invitation::factory()->for($theme)->create([
            'published_at' => now(), 'media' => array_fill(0, 35, ['kind' => 'photo', 'path' => 'invitations/placeholder.webp']),
        ]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['photos'] = null;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertCount(35, $public['config']['gallery']);
    }
}
