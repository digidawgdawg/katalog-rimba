<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\InvitationTemplateContent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class BleuetJardinIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => ['bleuet-jardin-scroll']])->assertSuccessful();

        return Theme::where('slug', 'bleuet-jardin-scroll')->firstOrFail();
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

    public function test_bleuet_jardin_is_registered_as_a_floral_master_with_full_warisan_preview(): void
    {
        $theme = $this->theme();
        $this->assertSame('Floral', $theme->category);
        $this->assertStringContainsString('biru', $theme->description());
        $this->get('/katalog?kategori=Floral')->assertOk()->assertSee('Bleuet Jardin');
        $html = $this->get('/preview/bleuet-jardin-scroll')->assertOk()->getContent();
        $settings = $this->bridge($html);
        $this->assertSame('warisan', $settings['config']['previewPackage']);
        $this->assertTrue($settings['config']['entitlements']['customStyle']);
        foreach (['cover', 'greeting', 'couple', 'lovestory', 'akad', 'resepsi', 'dresscode', 'gallery', 'video', 'rsvp', 'gift', 'rundown', 'turut', 'closing'] as $id) {
            $this->assertContains($id, $settings['config']['sections']['order']);
            $this->assertTrue($settings['config']['sections']['enabled'][$id]);
        }
        $this->assertStringContainsString('data-opening-style="elegant"', $html);
        $this->assertStringContainsString('bj-opening-garden', $html);
        $this->assertStringContainsString('/bleuet-jardin-scroll/opening-refresh.css', $html);
        $this->assertStringContainsString('/bleuet-jardin-scroll/images/refresh/bleuet-garland-v2.webp', $html);
        $this->assertStringContainsString('data-preview-phone-screen', $html);
        $this->assertNull($settings['rsvpEndpoint']);
        $this->assertStringContainsString('/bleuet-jardin-scroll/', $settings['videoUrl']);
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $admin = $this->bridge($this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->getContent());
        $this->assertSame($settings['config'], $admin['config']);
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
            $input['guest_transport'] = 'Kendaraan keluarga';
            $input['guest_accommodation'] = 'Penginapan keluarga';
            $input['guest_notes'] = 'Catatan keluarga';
            $input['rsvp_deadline'] = $input['date'];
        }
        $draft = $this->bridge($this->post('/invitations/'.$invitation->id.'/preview', $input)->assertOk()->getContent());
        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview?plan=warisan')->assertOk()->getContent());
        $this->assertSame($draft['config'], $saved['config']);
        $this->assertSame('bleuet-jardin-scroll', $saved['config']['templateId']);
        $this->assertSame($premium, $saved['config']['entitlements']['customStyle']);
        $this->assertSame($premium, $saved['config']['sections']['enabled']['rundown']);
        $this->assertSame($premium, $saved['config']['giftShipping'] !== null);
        $this->assertSame($premium ? 'Pesan keluarga untuk tamu kami.' : '', $saved['config']['shareMessage']);
        $this->assertSame($premium ? $input['date'] : '', $saved['config']['rsvpDeadline']);
        $this->assertSame($premium ? ['transport' => 'Kendaraan keluarga', 'accommodation' => 'Penginapan keluarga', 'note' => 'Catatan keluarga'] : ['transport' => '', 'accommodation' => '', 'note' => ''], $saved['config']['guestInfo']);
        $this->assertSame([], $saved['config']['gallery']);
        $this->assertSame('', $saved['config']['couple']['bride']['photo']);
        $this->assertSame('', $saved['config']['music']['src']);
        $this->assertSame($premium ? 'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0' : null, $saved['videoUrl']);
        $this->assertSame($input['closing_text'], $saved['config']['closing']['text']);
        $this->assertArrayNotHasKey('previewPackage', $saved['config']);
        if ($premium) {
            $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertDontSee('name="cover_photo"', false)->assertSee('Foto poster video')
                ->assertSee('name="gift_address"', false)->assertSee('name="share_message"', false)->assertSee('name="rsvp_deadline"', false)
                ->assertSee('Aktifkan animasi lembut saat menggulir');
        }
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Bleuet', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia.'])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Bleuet']);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    public function test_guest_details_share_the_rsvp_editor_section_and_require_package_permission(): void
    {
        $theme = $this->theme();
        $invitation = Invitation::factory()->for($theme)->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user);
        $document = new \DOMDocument;
        $document->loadHTML($this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        foreach (['guest_transport', 'guest_accommodation', 'guest_notes'] as $field) {
            $controls = $finder->query('//*[@name="'.$field.'"]');
            $this->assertSame(1, $controls->length);
            $this->assertSame('rsvp', $finder->query('ancestor::*[@data-invitation-section]', $controls->item(0))->item(0)?->getAttribute('id'));
        }
        $snapshot['limits']['custom_style'] = false;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $details = $invitation->details;
        $this->put('/invitations/'.$invitation->id, $details + ['guest_transport' => 'Tidak diizinkan', 'guest_accommodation' => 'Tidak diizinkan', 'guest_notes' => 'Tidak diizinkan'])
            ->assertSessionHasErrors(['guest_transport', 'guest_accommodation', 'guest_notes']);
        $this->assertSame($details, $invitation->fresh()->details);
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
