<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\InvitationTemplateContent;
use App\Services\InvitationThemeConfig;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class JardinReverieIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => ['jardin-reverie-scroll']])->assertSuccessful();

        return Theme::where('slug', 'jardin-reverie-scroll')->firstOrFail();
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

    #[TestWith([true, true])]
    #[TestWith([true, false])]
    #[TestWith([false, true])]
    public function test_native_cover_layers_follow_motion_permissions_and_keep_the_opening_action(bool $decorations, bool $animation): void
    {
        $config = json_decode(file_get_contents(resource_path('invitations/themes/floral/jardin-reverie-scroll/invitation.config.json')), true, flags: JSON_THROW_ON_ERROR);
        $html = view('components.invitation-opening', ['settings' => [
            'config' => $config,
            'mode' => 'preview',
            'style' => ['decorations' => $decorations, 'animation' => $animation],
        ]])->render();
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        $scene = $finder->query('//*[contains(@class,"reverie-opening-scene")]')->item(0);
        $this->assertNotNull($scene);
        $this->assertSame('true', $scene->getAttribute('aria-hidden'));
        $this->assertSame($decorations && $animation ? 'true' : 'false', $scene->getAttribute('data-animated'));
        foreach (['climbing-rose', 'hanging-blossom', 'delphinium'] as $botanical) {
            $this->assertSame(1, $finder->query('.//img[contains(@src,"jardin-'.$botanical.'-v3.webp")]', $scene)->length);
        }
        $this->assertSame(2, $finder->query('.//img[contains(@src,"jardin-peony-v3.webp")]', $scene)->length);
        $this->assertSame(1, $finder->query('.//img[contains(@src,"jardin-garden-depth-v4.webp")]', $scene)->length);
        $this->assertSame(2, $finder->query('.//img[contains(@src,"jardin-gate-left-v1.webp")]', $scene)->length);
        $this->assertSame(1, $finder->query('.//*[contains(@class,"reverie-opening-door-left")]', $scene)->length);
        $this->assertSame(1, $finder->query('.//*[contains(@class,"reverie-opening-door-right")]', $scene)->length);
        $this->assertSame(0, $finder->query('.//img[contains(@src,"jardin-arch")]', $scene)->length);
        $this->assertSame($decorations && $animation ? 2 : 0, $finder->query('.//img[contains(@src,"jardin-butterfly-gold-wing-v3.webp")]', $scene)->length);
        $this->assertSame($decorations && $animation ? 1 : 0, $finder->query('.//img[contains(@src,"jardin-butterfly-side-v3.webp")]', $scene)->length);
        $this->assertSame($decorations && $animation ? 1 : 0, $finder->query('//*[@data-opening-effects and @aria-label and @aria-pressed]')->length);
        $this->assertSame(0, $finder->query('.//img[@src=""] | .//*[@tabindex]', $scene)->length);
        $this->assertSame(1, $finder->query('//*[@data-opening-button]')->length);
        $this->assertSame(1, $finder->query('//h1')->length);
    }

    public function test_jardin_reverie_is_registered_as_a_floral_master_with_full_warisan_preview(): void
    {
        $theme = $this->theme();
        $this->assertSame('Floral', $theme->category);
        $this->assertStringContainsString('Taman floral', $theme->description());
        $this->get('/katalog?kategori=Floral')->assertOk()->assertSee('Jardin Reverie');
        $html = $this->get('/preview/jardin-reverie-scroll')->assertOk()->getContent();
        $settings = $this->bridge($html);
        $this->assertSame('warisan', $settings['config']['previewPackage']);
        $this->assertTrue($settings['config']['entitlements']['customStyle']);
        foreach (['cover', 'greeting', 'couple', 'lovestory', 'akad', 'resepsi', 'dresscode', 'gallery', 'video', 'rsvp', 'gift', 'rundown', 'turut', 'closing'] as $id) {
            $this->assertContains($id, $settings['config']['sections']['order']);
            $this->assertTrue($settings['config']['sections']['enabled'][$id]);
        }
        $this->assertStringContainsString('data-opening-style="elegant"', $html);
        $this->assertStringContainsString('data-elegant-variant="reverie"', $html);
        $this->assertStringContainsString('reverie-opening-scene', $html);
        $this->assertStringContainsString('jardin-reverie-scroll/opening.css', $html);
        $this->assertStringContainsString('data-preview-phone-screen', $html);
        $this->assertNull($settings['rsvpEndpoint']);
        $this->assertStringContainsString('/jardin-reverie-scroll/', $settings['videoUrl']);
        $this->get($settings['url'])->assertOk()->assertSee('/assets/renderers/jardin-reverie-scroll/renderer.js', false);
        foreach (['jardin-garden-v3.webp', 'jardin-climbing-rose-v3.webp', 'jardin-hanging-blossom-v3.webp', 'jardin-peony-v3.webp', 'jardin-delphinium-v3.webp', 'jardin-butterfly-gold-wing-v3.webp', 'jardin-butterfly-side-v3.webp'] as $asset) {
            $this->assertFileExists(public_path('assets/renderers/jardin-reverie-scroll/images/'.$asset));
        }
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
        $this->assertSame('jardin-reverie-scroll', $saved['config']['templateId']);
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
            $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Foto sampul')->assertSee('Foto poster video')
                ->assertSee('name="gift_address"', false)->assertSee('name="share_message"', false)->assertSee('name="rsvp_deadline"', false)
                ->assertSee('Aktifkan animasi lembut saat menggulir');
        }
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Jardin', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia.'])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Jardin']);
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

    public function test_location_photo_is_editable_private_replaceable_and_uses_the_package_quota(): void
    {
        Storage::fake('local');
        $theme = $this->theme();
        $invitation = Invitation::factory()->for($theme)->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['photos'] = 1;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user);
        $document = new \DOMDocument;
        $document->loadHTML($this->get(route('invitations.edit', $invitation))->assertOk()->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        $field = $finder->query('//*[@name="event_photo"]');
        $this->assertSame(1, $field->length);
        $this->assertSame('event', $finder->query('ancestor::*[@data-invitation-section]', $field->item(0))->item(0)->getAttribute('id'));
        $photo = fn (string $name): UploadedFile => UploadedFile::fake()->createWithContent($name, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='));
        $this->put(route('invitations.update', $invitation), $invitation->details + ['event_photo' => $photo('venue.png')])->assertSessionHasNoErrors();
        $saved = $invitation->fresh();
        $old = $saved->media[0]['path'];
        $config = app(InvitationThemeConfig::class)->forInvitation($saved);
        $this->assertSame([], $config['gallery']);
        $this->assertSame(route('invitations.media', [$invitation, 0]), $config['sectionPhotos']['event'][0]['src']);
        $this->get(route('invitations.media', [$invitation, 0]))->assertOk();
        $this->actingAs(User::factory()->create())->get(route('invitations.media', [$invitation, 0]))->assertNotFound();
        $this->actingAs($invitation->user);
        $this->put(route('invitations.update', $invitation), $saved->details + ['closing_photo' => $photo('extra.png')])->assertSessionHasErrors('closing_photo');
        $this->put(route('invitations.update', $invitation), $saved->details + ['event_photo' => $photo('new-venue.png')])->assertSessionHasNoErrors();
        Storage::disk('local')->assertMissing($old);
        $this->assertCount(1, $invitation->fresh()->media);
        $other = Invitation::factory()->create();
        $this->actingAs($other->user)->put(route('invitations.update', $other), $other->details + ['event_photo' => $photo('unsupported.png')])->assertSessionHasErrors('event_photo');
    }
}
