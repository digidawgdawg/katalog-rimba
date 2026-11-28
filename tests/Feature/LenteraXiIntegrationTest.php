<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class LenteraXiIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(string $key): Theme
    {
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => [$key], '--restore' => true])->assertSuccessful();

        return Theme::where('slug', $key)->firstOrFail();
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

    #[TestWith(['lentera-xi-scroll'])]
    public function test_catalog_and_admin_use_the_same_editable_master(string $key): void
    {
        $theme = $this->theme($key);
        $this->get('/katalog')->assertOk()->assertSee($theme->name)->assertSee('/preview/'.$key, false);
        $catalog = $this->bridge($this->get('/preview/'.$key)->assertOk()->getContent());
        $this->assertSame($key, $catalog['config']['templateId']);
        $this->assertSame('1.0.0', $catalog['config']['templateVersion']);
        $this->assertStringContainsString('/renderers/'.$key.'?', $catalog['url']);
        $this->assertNull($catalog['rsvpEndpoint']);
        $this->assertTrue($catalog['config']['entitlements']['customStyle']);
        $this->assertTrue($catalog['config']['entitlements']['video']);
        $this->assertNull($catalog['config']['entitlements']['photos']);
        foreach (['lovestory', 'resepsi', 'dresscode', 'gift', 'extras'] as $id) {
            $this->assertTrue($catalog['config']['sections']['enabled'][$id]);
        }
        $this->assertNotEmpty($catalog['config']['giftShipping']['address']);
        $this->assertStringContainsString('DEMO', $catalog['config']['bankAccounts'][0]['name']);
        $this->assertStringStartsWith('/assets/renderers/lentera-xi-scroll/', $catalog['videoUrl']);
        $this->assertStringStartsWith('/assets/renderers/lentera-xi-scroll/', $catalog['config']['music']['src']);
        $this->get($catalog['url'])->assertOk()->assertSee('/assets/renderers/'.$key.'/renderer.js');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->get('/admin/themes')->assertOk()->assertSee($theme->name);
        $this->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertSee($theme->name);
        $admin = $this->bridge($this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->getContent());
        $this->assertSame($catalog['config'], $admin['config']);
    }

    #[TestWith(['lentera-xi-scroll', false, false])]
    #[TestWith(['lentera-xi-scroll', true, false])]
    #[TestWith(['lentera-xi-scroll', true, true])]
    public function test_customer_can_change_edit_save_publish_and_receive_rsvp_with_package_limits(string $key, bool $story, bool $customStyle): void
    {
        $theme = $this->theme($key);
        $invitation = Invitation::factory()->create();
        $order = $invitation->order;
        $snapshot = $order->plan_snapshot;
        $snapshot['limits'] = array_replace($snapshot['limits'], ['story' => $story, 'custom_style' => $customStyle]);
        $order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user);
        $this->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $theme->id])->assertRedirect()->assertSessionHasNoErrors();
        $this->get('/dashboard')->assertOk()->assertSee($theme->name);
        $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee($theme->name)
            ->assertSee('name="greeting_text"', false)->assertSee('name="closing_text"', false);
        $input = array_replace($invitation->fresh()->details, [
            'language' => 'en', 'title' => 'Hari Bahagia Nadia dan Arif', 'bride' => 'Nadia', 'groom' => 'Arif',
            'bride_full_name' => 'Nadia Putri', 'bride_instagram' => '@nadia.putri',
            'greeting_heading' => 'Salam Keluarga', 'greeting_text' => 'Mari rayakan hari kami.',
            'closing_heading' => 'Sampai Berjumpa', 'closing_text' => 'Kehadiran Anda sangat berarti.',
            'ceremony_label' => 'Pemberkatan & upacara keluarga',
        ]);
        if ($story) {
            $input += ['story' => 'Pertemuan pertama kami.', 'dresscode' => 'Warna bumi', 'reception_venue' => 'Taman Bahagia'];
            $input += ['reception_map_url' => 'https://www.google.com/maps/search/?api=1&query=Bandung'];
            $input += ['reception_label' => 'Jamuan pernikahan'];
        }
        if ($customStyle) {
            $input += ['gift_recipient' => 'Penerima Uji', 'gift_address' => 'Alamat Uji', 'gift_notes' => 'Hubungi penerima', 'rundown' => '09.00 Akad', 'inviting' => 'Keluarga Besar', 'theme_palette' => 'sage', 'font_style' => 'playfair-sc', 'animation' => '1'];
            $input += ['guest_transport' => 'Antar jemput dari stasiun', 'guest_accommodation' => 'Hubungi keluarga untuk penginapan', 'rsvp_deadline' => $input['date']];
            $input += ['guest_notes' => 'Gunakan alas kaki nyaman untuk taman.'];
            $input += ['share_message' => 'Mari rayakan hari bahagia bersama keluarga kami.'];
        }
        $before = $this->bridge($this->post('/invitations/'.$invitation->id.'/preview', $input)->assertOk()->getContent());
        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $this->assertSame($before['config'], $saved['config']);
        $this->assertSame('Nadia', $saved['config']['couple']['bride']['name']);
        $this->assertSame('https://www.instagram.com/nadia.putri/', $saved['config']['couple']['bride']['instagram']);
        $this->assertSame($input['title'], $saved['config']['coverTitle']);
        $this->assertSame($input['greeting_text'], $saved['config']['greeting']['text']);
        $this->assertSame($story, $saved['config']['sections']['enabled']['lovestory']);
        $this->assertSame($customStyle, $saved['config']['sections']['enabled']['extras']);
        $this->assertSame('en', $saved['config']['locale']);
        $this->assertSame($customStyle, $saved['config']['giftShipping'] !== null);
        $this->assertSame($customStyle, $saved['config']['entitlements']['customStyle']);
        $this->assertSame($customStyle ? $input['guest_transport'] : '', $saved['config']['guestInfo']['transport']);
        $this->assertSame($customStyle ? $input['guest_accommodation'] : '', $saved['config']['guestInfo']['accommodation']);
        $this->assertSame($customStyle ? $input['rsvp_deadline'] : '', $saved['config']['rsvpDeadline']);
        $this->assertSame($customStyle ? $input['guest_notes'] : '', $saved['config']['guestInfo']['note']);
        $this->assertSame($story ? $input['reception_map_url'] : '', $saved['config']['events']['resepsi']['mapsUrl']);
        $this->assertSame($input['ceremony_label'], $saved['config']['events']['akad']['title']);
        $this->assertSame($story ? $input['reception_label'] : 'Resepsi Keluarga', $saved['config']['events']['resepsi']['title']);
        $this->assertSame($customStyle ? $input['share_message'] : '', $saved['config']['shareMessage']);
        $this->assertSame(1, $saved['config']['schemaVersion']);
        $this->assertSame('', $saved['config']['music']['src']);
        $this->assertNull($saved['videoUrl']);
        $this->assertSame($customStyle, $saved['style']['palette'] !== null);
        $this->assertNull($saved['rsvpEndpoint']);
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertStringContainsString('/u/'.$invitation->slug, $public['config']['shareUrl']);
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Lentera', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat menempuh hidup bersama.'])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Lentera', 'message' => 'Selamat menempuh hidup bersama.']);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    #[TestWith([15, 15])]
    #[TestWith([25, 25])]
    #[TestWith([null, 35])]
    public function test_gallery_follows_the_order_snapshot_without_a_theme_truncation(?int $limit, int $expected): void
    {
        $theme = $this->theme('lentera-xi-scroll');
        $invitation = Invitation::factory()->for($theme)->create([
            'published_at' => now(),
            'media' => array_fill(0, 35, ['kind' => 'photo', 'path' => 'invitations/placeholder.webp']),
        ]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['photos'] = $limit;
        $invitation->order->update(['plan_snapshot' => $snapshot]);

        $config = $this->getJson('/api/v1/invitations/'.$invitation->slug)->assertOk()->json('content');

        $this->assertCount($expected, $config['gallery']);
        $this->assertSame('/invitations/'.$invitation->id.'/media/'.($expected - 1), parse_url($config['gallery'][$expected - 1]['src'], PHP_URL_PATH));
    }

    public function test_the_same_master_keeps_published_customer_data_separate_and_never_substitutes_demo_photos(): void
    {
        $theme = $this->theme('lentera-xi-scroll');
        $first = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $second = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $second->update(['details' => array_replace($second->details, ['bride' => 'Rani', 'groom' => 'Dimas'])]);

        $a = $this->getJson('/api/v1/invitations/'.$first->slug)->assertOk()->json('content');
        $b = $this->getJson('/api/v1/invitations/'.$second->slug)->assertOk()->json('content');

        $this->assertSame('Sari', $a['couple']['bride']['name']);
        $this->assertSame('Upacara Pernikahan', $a['events']['akad']['title']);
        $this->assertSame('Rani', $b['couple']['bride']['name']);
        $this->assertSame([], $a['gallery']);
        $this->assertSame('', $a['couple']['bride']['photo']);
        $this->assertSame([], $b['gallery']);
        $first->update(['expires_at' => now()->subMinute()]);
        $this->get('/u/'.$first->slug)->assertNotFound();
        $this->getJson('/api/v1/invitations/'.$first->slug)->assertNotFound()->assertJsonMissingPath('content');
    }

    public function test_lower_package_cannot_save_shipping_or_enable_premium_features_with_demo_flags(): void
    {
        $theme = $this->theme('lentera-xi-scroll');
        $invitation = Invitation::factory()->for($theme)->create();
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, $invitation->details + [
            'gift_address' => 'Alamat terlarang', 'gift_recipient' => 'Penerima',
            'dresscode_colors' => [['hex' => '#51142F', 'name' => 'Wine']], 'plan' => 'warisan',
            'guest_transport' => 'Layanan privat', 'guest_accommodation' => 'Hotel privat', 'rsvp_deadline' => $invitation->details['date'],
            'guest_notes' => 'Catatan privat', 'reception_map_url' => 'https://www.google.com/maps/',
            'reception_label' => 'Jamuan privat',
            'share_message' => 'Pesan premium',
        ])->assertSessionHasErrors(['gift_address', 'gift_recipient', 'dresscode_colors', 'guest_transport', 'guest_accommodation', 'rsvp_deadline', 'guest_notes', 'reception_map_url', 'reception_label', 'share_message']);
        $config = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview?plan=warisan&demo=1')->assertOk()->getContent());
        $this->assertFalse($config['config']['entitlements']['customStyle']);
        $this->assertNull($config['config']['giftShipping']);
        $this->assertArrayNotHasKey('gift_address', $invitation->fresh()->details);
    }

    public function test_malformed_dresscode_fields_leave_the_editor_usable_after_validation(): void
    {
        $invitation = Invitation::factory()->for($this->theme('lentera-xi-scroll'))->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['story'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $url = '/invitations/'.$invitation->id.'/edit';
        $this->actingAs($invitation->user)->from($url)->put('/invitations/'.$invitation->id, $invitation->details + [
            'dresscode_colors' => ['not-an-object'],
        ])->assertSessionHasErrors();
        $this->get($url)->assertOk()->assertSee('Warna busana tamu');
    }

    public function test_legacy_shipping_and_story_data_are_removed_when_the_order_does_not_allow_them(): void
    {
        $invitation = Invitation::factory()->for($this->theme('lentera-xi-scroll'))->create(['published_at' => now()]);
        $invitation->update(['details' => $invitation->details + [
            'gift_recipient' => 'Penerima privat', 'gift_address' => 'Alamat tidak diizinkan',
            'story' => 'Cerita premium lama', 'dresscode_colors' => [['name' => 'Wine', 'hex' => '#51142F']],
            'guest_transport' => 'Transport privat', 'guest_accommodation' => 'Hotel privat', 'rsvp_deadline' => '2027-01-01',
            'guest_notes' => 'Ketentuan privat', 'reception_map_url' => 'https://www.google.com/maps/',
            'share_message' => 'Pesan premium dari data lama',
        ]]);
        $this->getJson('/api/v1/invitations/'.$invitation->slug)->assertOk()
            ->assertJsonPath('content.giftShipping', null)->assertJsonPath('content.loveStory', [])
            ->assertJsonPath('content.dressCode.colors', [])->assertJsonPath('content.entitlements.customStyle', false)
            ->assertJsonPath('content.guestInfo.transport', '')->assertJsonPath('content.guestInfo.accommodation', '')->assertJsonPath('content.rsvpDeadline', '')
            ->assertJsonPath('content.guestInfo.note', '')->assertJsonPath('content.events.resepsi.mapsUrl', '')->assertJsonPath('content.shareMessage', '');
    }

    public function test_customer_can_publish_dresscode_swatches_without_an_optional_description(): void
    {
        $invitation = Invitation::factory()->for($this->theme('lentera-xi-scroll'))->create(['published_at' => now()]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['story'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $colors = [['hex' => '#C7BDAE', 'name' => 'Taupe']];
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, $invitation->details + [
            'dresscode' => '', 'dresscode_colors' => $colors,
        ])->assertRedirect()->assertSessionHasNoErrors();
        $this->getJson('/api/v1/invitations/'.$invitation->slug)->assertOk()
            ->assertJsonPath('content.sections.enabled.dresscode', true)->assertJsonPath('content.dressCode.colors', $colors);
    }

    #[TestWith(['rsvp_deadline', '2027-06-21'])]
    #[TestWith(['rsvp_deadline', 'tomorrow'])]
    #[TestWith(['guest_transport', ['invalid']])]
    #[TestWith(['guest_accommodation', ['invalid']])]
    #[TestWith(['guest_notes', ['invalid']])]
    public function test_invalid_guest_information_preserves_the_editor_and_saved_data(string $field, mixed $value): void
    {
        $invitation = Invitation::factory()->for($this->theme('lentera-xi-scroll'))->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $before = $invitation->details;
        $url = '/invitations/'.$invitation->id.'/edit';

        $this->actingAs($invitation->user)->from($url)->put('/invitations/'.$invitation->id, array_replace($before, [
            'date' => '2027-06-20', $field => $value,
        ]))->assertRedirect($url)->assertSessionHasErrors($field);

        $this->assertSame($before, $invitation->fresh()->details);
        $this->get($url)->assertOk()->assertSee('Informasi Tamu');
    }

    #[TestWith(['http://www.google.com/maps/'])]
    #[TestWith(['https://example.com/maps/'])]
    #[TestWith(['https://www.google.com.evil.test/maps/'])]
    public function test_reception_links_reject_untrusted_hosts_and_keep_saved_data(string $url): void
    {
        $invitation = Invitation::factory()->for($this->theme('lentera-xi-scroll'))->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['story'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $before = $invitation->details;
        $this->actingAs($invitation->user)->from('/invitations/'.$invitation->id.'/edit')->put('/invitations/'.$invitation->id, $before + ['reception_map_url' => $url])
            ->assertSessionHasErrors('reception_map_url');
        $this->assertSame($before, $invitation->fresh()->details);
        $this->assertTrue(session('errors')->has('reception_map_url'));
        $html = $this->withCookie(config('session.cookie'), session()->getId())->get('/invitations/'.$invitation->id.'/edit')->assertOk()->getContent();
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $this->assertTrue($document->getElementById('event')->hasAttribute('open'));
    }

    #[TestWith(['ceremony_label', ['invalid']])]
    #[TestWith(['reception_label', ['invalid']])]
    public function test_malformed_event_labels_keep_the_editor_open_and_preserve_saved_data(string $field, mixed $value): void
    {
        $invitation = Invitation::factory()->for($this->theme('lentera-xi-scroll'))->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['story'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $before = $invitation->details;
        $edit = '/invitations/'.$invitation->id.'/edit';
        $this->actingAs($invitation->user)->from($edit)->put('/invitations/'.$invitation->id, $before + [$field => $value])
            ->assertSessionHasErrors($field);
        $this->assertSame($before, $invitation->fresh()->details);
        $html = $this->withCookie(config('session.cookie'), session()->getId())->get($edit)->assertOk()->getContent();
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $this->assertTrue($document->getElementById('event')->hasAttribute('open'));
    }

    #[TestWith(['ceremony_label'])]
    #[TestWith(['reception_label'])]
    public function test_event_labels_are_limited_to_one_hundred_characters(string $field): void
    {
        $invitation = Invitation::factory()->for($this->theme('lentera-xi-scroll'))->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['story'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $before = $invitation->details;
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, $before + [$field => str_repeat('A', 101)])
            ->assertSessionHasErrors($field);
        $this->assertSame($before, $invitation->fresh()->details);
    }
}
