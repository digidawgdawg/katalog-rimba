<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class ModernEditorialIntegrationTest extends TestCase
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

    #[TestWith(['modern-editorial-slideshow'])]
    public function test_catalog_and_admin_use_the_same_editable_master(string $key): void
    {
        $theme = $this->theme($key);
        $this->get('/katalog')->assertOk()->assertSee($theme->name)->assertSee('/preview/'.$key, false);
        $catalog = $this->bridge($this->get('/preview/'.$key)->assertOk()->getContent());
        $this->assertSame($key, $catalog['config']['templateId']);
        $this->assertSame('1.0.0', $catalog['config']['templateVersion']);
        $this->assertStringContainsString('/renderers/'.$key.'?', $catalog['url']);
        $this->assertNull($catalog['rsvpEndpoint']);
        $this->assertSame('BANK DEMO', $catalog['config']['bankAccounts'][0]['bank']);
        $this->assertSame('warisan', $catalog['config']['previewPackage']);
        $this->get($catalog['url'])->assertOk()->assertSee('/assets/renderers/'.$key.'/renderer.js');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->get('/admin/themes')->assertOk()->assertSee($theme->name);
        $this->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertSee($theme->name);
        $admin = $this->bridge($this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->getContent());
        $this->assertSame($catalog['config'], $admin['config']);
    }

    #[TestWith(['modern-editorial-slideshow', false, false])]
    #[TestWith(['modern-editorial-slideshow', true, false])]
    #[TestWith(['modern-editorial-slideshow', true, true])]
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
        ]);
        if ($story) {
            $input += ['story' => 'Pertemuan pertama kami.', 'dresscode' => 'Warna bumi', 'reception_venue' => 'Taman Bahagia'];
        }
        if ($customStyle) {
            $input += ['rundown' => '09.00 Akad', 'inviting' => 'Keluarga Besar', 'theme_palette' => 'sage', 'font_style' => 'playfair-sc', 'animation' => '1'];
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
        $this->assertSame(1, $saved['config']['schemaVersion']);
        $this->assertSame($customStyle, $saved['style']['palette'] !== null);
        $this->assertNull($saved['rsvpEndpoint']);
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Editorial', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat menempuh hidup bersama.'])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Editorial', 'message' => 'Selamat menempuh hidup bersama.']);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    #[TestWith([15, 15])]
    #[TestWith([25, 25])]
    #[TestWith([null, 35])]
    public function test_gallery_follows_the_order_snapshot_without_a_theme_truncation(?int $limit, int $expected): void
    {
        $theme = $this->theme('modern-editorial-slideshow');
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
        $theme = $this->theme('modern-editorial-slideshow');
        $first = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $second = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $second->update(['details' => array_replace($second->details, ['bride' => 'Rani', 'groom' => 'Dimas'])]);

        $a = $this->getJson('/api/v1/invitations/'.$first->slug)->assertOk()->json('content');
        $b = $this->getJson('/api/v1/invitations/'.$second->slug)->assertOk()->json('content');

        $this->assertSame('Sari', $a['couple']['bride']['name']);
        $this->assertSame('Rani', $b['couple']['bride']['name']);
        $this->assertSame([], $a['gallery']);
        $this->assertSame('', $a['couple']['bride']['photo']);
        $this->assertSame([], $b['gallery']);
        $first->update(['expires_at' => now()->subMinute()]);
        $this->get('/u/'.$first->slug)->assertNotFound();
        $this->getJson('/api/v1/invitations/'.$first->slug)->assertNotFound()->assertJsonMissingPath('content');
    }
}
