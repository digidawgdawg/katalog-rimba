<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\InvitationTemplateContent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class VillaSereneIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => ['villa-serene-scroll']])->assertSuccessful();

        return Theme::where('slug', 'villa-serene-scroll')->firstOrFail();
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

    public function test_villa_serene_is_registered_as_a_elegant_master_with_full_warisan_preview(): void
    {
        $theme = $this->theme();
        $this->assertSame('Elegan', $theme->category);
        $this->assertStringContainsString('tepian danau', $theme->description());
        $this->get('/katalog?kategori=Elegan')->assertOk()->assertSee('Villa Serene');
        $html = $this->get('/preview/villa-serene-scroll')->assertOk()->getContent();
        $settings = $this->bridge($html);
        $this->assertSame('warisan', $settings['config']['previewPackage']);
        $this->assertTrue($settings['config']['entitlements']['customStyle']);
        foreach (['cover', 'greeting', 'couple', 'lovestory', 'akad', 'resepsi', 'dresscode', 'gallery', 'video', 'rsvp', 'gift', 'rundown', 'turut', 'closing'] as $id) {
            $this->assertContains($id, $settings['config']['sections']['order']);
            $this->assertTrue($settings['config']['sections']['enabled'][$id]);
        }
        $this->assertStringContainsString('data-opening-style="elegant"', $html);
        $this->assertStringContainsString('/assets/renderers/villa-serene-scroll/images/villa-olive-v2.webp', $html);
        foreach (['olive', 'ribbon', 'villa'] as $ornament) {
            $this->assertFileExists(public_path('assets/renderers/villa-serene-scroll/images/villa-'.$ornament.'-v2.webp'));
        }
        $this->assertStringContainsString('data-preview-phone-screen', $html);
        $this->assertNull($settings['rsvpEndpoint']);
        $this->assertStringContainsString('/villa-serene-scroll/', $settings['videoUrl']);
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $admin = $this->bridge($this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->getContent());
        $this->assertSame($settings['config'], $admin['config']);
    }

    public function test_empty_villa_cover_uses_decorative_architecture_only_for_warisan_and_preserves_customer_names(): void
    {
        $content = json_decode(file_get_contents(base_path('resources/invitations/themes/elegant/villa-serene-scroll/invitation.config.json')), true, flags: JSON_THROW_ON_ERROR);
        $content['gallery'] = [];
        $content['sectionPhotos']['cover'] = [];
        $content['couple']['bride']['name'] = 'Nadia <Keluarga>';
        $settings = ['config' => $content, 'mode' => 'private', 'style' => ['animation' => false]];

        $html = view('components.invitation-opening', ['settings' => $settings])->render();

        $this->assertStringContainsString('Nadia &lt;Keluarga&gt;', $html);
        $this->assertStringContainsString('villa-villa-v2.webp', $html);
        $this->assertStringNotContainsString('villa-couple-v1.webp', $html);
        $this->assertStringNotContainsString('src=""', $html);

        $settings['config']['entitlements']['customStyle'] = false;
        $basic = view('components.invitation-opening', ['settings' => $settings])->render();
        $this->assertStringNotContainsString('villa-villa-v2.webp', $basic);
        $this->assertStringNotContainsString('villa-olive-v2.webp', $basic);
    }

    #[TestWith([false])]
    #[TestWith([true])]
    public function test_customer_edits_publish_and_rsvp_follow_the_order_snapshot(bool $premium): void
    {
        $theme = $this->theme();
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = array_replace($snapshot['limits'], ['story' => $premium, 'video' => $premium, 'custom_style' => $premium, 'photos' => $premium ? null : 15]);
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user);
        $this->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $theme->id])->assertRedirect()->assertSessionHasNoErrors();
        $input = array_replace($invitation->fresh()->details, [
            'language' => 'en', 'bride' => 'Amara', 'groom' => 'Dimas', 'title' => 'Hari Keluarga Kami',
            'greeting_heading' => 'Selamat Datang', 'greeting_text' => 'Pesan keluarga kami.',
            'closing_heading' => 'Sampai Berjumpa', 'closing_text' => 'Terima kasih dari Amara dan Dimas.',
        ]);
        if ($premium) {
            $input += ['story' => 'Kisah pelanggan.', 'dresscode' => 'Earth tones', 'reception_venue' => 'Rumah Keluarga', 'rundown' => '09.00 Doa bersama', 'inviting' => 'Keluarga Besar', 'gift_address' => 'Alamat keluarga', 'gift_recipient' => 'Amara'];
            $input['share_message'] = 'Pesan keluarga untuk tamu kami.';
            $input['video_url'] = 'https://youtu.be/M7lc1UVf-VE';
            $input['rsvp_deadline'] = $input['date'];
        }
        $draft = $this->bridge($this->post('/invitations/'.$invitation->id.'/preview', $input)->assertOk()->getContent());
        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview?plan=warisan')->assertOk()->getContent());
        $this->assertSame($draft['config'], $saved['config']);
        $this->assertSame('villa-serene-scroll', $saved['config']['templateId']);
        $this->assertSame($premium, $saved['config']['entitlements']['customStyle']);
        $this->assertSame($premium, $saved['config']['sections']['enabled']['rundown']);
        $this->assertSame($premium, $saved['config']['giftShipping'] !== null);
        $this->assertSame($premium ? 'Pesan keluarga untuk tamu kami.' : '', $saved['config']['shareMessage']);
        $this->assertSame($premium ? $input['date'] : '', $saved['config']['rsvpDeadline']);
        $this->assertSame([], $saved['config']['gallery']);
        $this->assertSame('', $saved['config']['couple']['bride']['photo']);
        $this->assertSame('', $saved['config']['music']['src']);
        $this->assertSame($premium ? 'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0' : null, $saved['videoUrl']);
        $this->assertSame($input['closing_text'], $saved['config']['closing']['text']);
        $this->assertArrayNotHasKey('previewPackage', $saved['config']);
        if ($premium) {
            $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Foto sampul')->assertSee('Foto poster video')
                ->assertSee('name="gift_address"', false)->assertSee('name="share_message"', false)->assertSee('name="rsvp_deadline"', false)
                ->assertSee('Aktifkan animasi lembut saat menggulir');
        }
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Linen', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia.'])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Linen']);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    public function test_warisan_keeps_the_complete_gallery_and_section_editor_schema(): void
    {
        $theme = $this->theme();
        $invitation = Invitation::factory()->for($theme)->create(['published_at' => now(), 'media' => array_fill(0, 35, ['kind' => 'photo', 'path' => 'invitations/placeholder.webp'])]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['photos'] = null;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $settings = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertCount(35, $settings['config']['gallery']);
        $schema = app(InvitationTemplateContent::class)->schema($theme);
        foreach (['cover', 'greeting', 'couple', 'story', 'event', 'dresscode', 'gallery', 'video', 'rsvp', 'gift', 'rundown', 'inviting', 'closing'] as $id) {
            $this->assertContains($id, $schema['order']);
        }
    }
}
