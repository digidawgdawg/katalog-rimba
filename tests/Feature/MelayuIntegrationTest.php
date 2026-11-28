<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\InvitationTemplateContent;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class MelayuIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => ['melayu']])->assertSuccessful();

        return Theme::where('slug', 'melayu')->firstOrFail();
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

    public function test_catalog_and_admin_share_a_local_warisan_master_with_all_sections(): void
    {
        $theme = $this->theme();
        $this->assertSame('Adat', $theme->category);
        $this->assertStringContainsString('songket', $theme->description());
        $this->assertDatabaseCount('themes', 1);
        $this->get('/katalog')->assertOk()->assertSee('Melayu')->assertSee('/preview/melayu', false);
        $html = $this->get('/preview/melayu?to=Keluarga+%3CTercinta%3E')->assertOk()->getContent();
        $catalog = $this->bridge($html);
        $this->assertStringContainsString('data-opening-style="melayu"', $html);
        $this->assertStringContainsString('data-desktop-style="melayu"', $html);
        $this->assertStringContainsString('Keluarga &lt;Tercinta&gt;', $html);
        $this->assertSame('catalog', $catalog['mode']);
        $this->assertNull($catalog['rsvpEndpoint']);
        $this->assertTrue($catalog['config']['entitlements']['video']);
        $this->assertTrue($catalog['config']['entitlements']['shipping']);
        $this->assertSame('closing', array_last($catalog['config']['sections']['order']));
        $this->assertCount(14, $catalog['config']['sections']['order']);
        foreach ($catalog['config']['sections']['order'] as $id) {
            $this->assertTrue($catalog['config']['sections']['enabled'][$id], $id);
        }
        foreach ([$catalog['config']['music']['src'], $catalog['videoUrl'], ...array_column($catalog['config']['gallery'], 'src')] as $url) {
            $this->assertStringStartsWith('/assets/renderers/melayu/', $url);
            $this->assertFileExists(public_path(ltrim($url, '/')));
        }
        $this->get($catalog['url'])->assertOk()->assertSee('/assets/renderers/melayu/renderer.js');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->get('/admin/themes')->assertOk()->assertSee('Melayu');
        $this->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertSee('Melayu');
        $admin = $this->bridge($this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->getContent());
        $this->assertSame($catalog['config'], $admin['config']);
        $this->get('/tema/melayu/images/crest-main.webp')->assertOk()->assertHeader('Content-Type', 'image/webp');
        $this->get('/tema/melayu/../invitation.config.json')->assertNotFound();
        $dimensions = getimagesize(public_path('assets/renderers/melayu/catalog-thumbnail.jpg'));
        $this->assertSame([1080, 1350], array_slice($dimensions, 0, 2));
    }

    #[TestWith([false, false])]
    #[TestWith([true, false])]
    #[TestWith([true, true])]
    public function test_customer_can_edit_save_and_publish_with_the_purchased_package(bool $story, bool $premium): void
    {
        $theme = $this->theme();
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = array_replace($snapshot['limits'], ['story' => $story, 'custom_style' => $premium, 'video' => $premium]);
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $theme->id])->assertRedirect()->assertSessionHasNoErrors();
        $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Melayu')->assertSee('name="closing_text"', false);
        $schema = app(InvitationTemplateContent::class)->schema($theme);
        $this->assertFalse($schema['profileEmbedded']);
        $this->assertFalse($schema['extras']);
        $photoFields = app(InvitationTemplateContent::class)->photos($theme, $snapshot['limits']);
        $this->assertSame('closing', $photoFields['closing_photo']['slot']);
        $this->assertSame($premium, isset($photoFields['video_photo']));
        $this->assertSame($story, isset($photoFields['story_photo_2']));
        $input = array_replace($invitation->fresh()->details, [
            'bride' => 'Nadia', 'groom' => 'Arif', 'bride_instagram' => '@nadia.putri',
            'greeting_text' => 'Mari rayakan bersama keluarga kami.', 'closing_text' => 'Doa Anda melengkapi hari kami.',
        ]);
        if ($story) {
            $input += ['story' => 'Kisah yang kami tulis sendiri.', 'reception_venue' => 'Balai Keluarga', 'dresscode' => 'Busana hijau zamrud'];
        }
        if ($premium) {
            $input += ['gift_recipient' => 'Nadia', 'gift_address' => 'Alamat keluarga', 'rundown' => '09.00 Akad', 'inviting' => 'Keluarga Besar'];
        }
        $before = $this->bridge($this->post('/invitations/'.$invitation->id.'/preview', $input)->assertOk()->getContent());
        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $this->assertSame($before['config'], $saved['config']);
        $config = $saved['config'];
        $this->assertSame('Nadia', $config['couple']['bride']['name']);
        $this->assertSame('https://www.instagram.com/nadia.putri/', $config['couple']['bride']['instagram']);
        $this->assertSame($input['greeting_text'], $config['greeting']['text']);
        $this->assertSame($input['closing_text'], $config['closing']['text']);
        $this->assertSame($story, $config['sections']['enabled']['lovestory']);
        $this->assertSame($premium, $config['sections']['enabled']['rundown']);
        $this->assertSame($premium, $config['sections']['enabled']['turut']);
        $this->assertSame($premium, $config['entitlements']['video']);
        $this->assertSame($premium, $config['giftShipping'] !== null);
        $this->assertSame([], $config['gallery']);
        $this->assertSame('', $config['music']['src']);
        $this->assertNull($saved['videoUrl']);
        $this->assertNull($saved['rsvpEndpoint']);
        $this->assertStringNotContainsString('/images/demo-', json_encode($config));
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertSame($config['closing'], $public['config']['closing']);
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Melayu', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat berbahagia.'])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Melayu']);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    public function test_lower_package_cannot_unlock_features_and_video_uses_customer_media_only(): void
    {
        $theme = $this->theme();
        $invitation = Invitation::factory()->for($theme)->create(['published_at' => now(), 'media' => [['kind' => 'video', 'path' => 'invitations/example.webm']]]);
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, $invitation->details + ['gift_address' => 'Terlarang', 'gift_recipient' => 'Tamu', 'plan' => 'warisan'])->assertSessionHasErrors(['gift_address', 'gift_recipient']);
        $config = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview?plan=warisan&demo=1')->assertOk()->getContent());
        $this->assertFalse($config['config']['entitlements']['video']);
        $this->assertFalse($config['config']['sections']['enabled']['video']);
        $this->assertNull($config['videoUrl']);
        $this->assertNull($config['config']['giftShipping']);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['video'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $video = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $this->assertTrue($video['config']['sections']['enabled']['video']);
        $this->assertStringContainsString('/invitations/'.$invitation->id.'/media/0', $video['videoUrl']);
    }

    public function test_supplied_artwork_is_preserved_and_only_local_optimized_assets_are_delivered(): void
    {
        $definition = app(WorkspaceThemeCatalog::class)->definition('melayu');
        $source = resource_path('invitations/themes/'.$definition['path']);
        $manifest = json_decode(file_get_contents($source.'/assets.manifest.json'), true, flags: JSON_THROW_ON_ERROR);
        foreach ($manifest['assets'] as $asset) {
            $this->assertSame($asset['sha256'], hash_file('sha256', $source.'/'.$asset['path']));
            if (isset($asset['original'])) {
                $this->assertSame($asset['originalSha256'], hash_file('sha256', $source.'/'.$asset['original']));
            }
        }
        $cover = file_get_contents(public_path('assets/renderers/melayu/catalog-cover.html'));
        $this->assertStringContainsString('/assets/renderers/melayu/images/melayu-garden-v3.webp', $cover);
        $this->assertStringNotContainsString('<script', $cover);
        $this->assertStringNotContainsString('fonts.googleapis', $cover);
        $this->assertFileExists($source.'/assets/source/Elegant Malay Green-Gold Invitation Elements.png');
    }

    public function test_opening_ink_stays_readable_on_the_garden_cover_when_the_customer_chooses_a_dark_palette(): void
    {
        $sample = app(WorkspaceThemeCatalog::class)->definition('melayu')['sample'];
        $html = view('components.invitation-opening', ['settings' => [
            'config' => $sample, 'mode' => 'public',
            'style' => ['palette' => ['bg' => '#111111', 'text' => '#FFFFFF', 'accent' => '#EEEEEE'], 'animation' => false],
        ]])->render();
        $this->assertStringContainsString('--opening-bg:#F7F1E3', $html);
        $this->assertStringContainsString('--opening-ink:#183E33', $html);
        $this->assertStringContainsString('data-opening-motion="reduced"', $html);
        $this->assertStringContainsString('/images/melayu-garden-v3.webp', $html);
    }
}
