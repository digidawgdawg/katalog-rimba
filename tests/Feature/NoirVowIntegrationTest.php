<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class NoirVowIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        config(['rimba.react_renderers.noir-vow' => 'http://127.0.0.1:3105']);
        $this->artisan('rimba:themes-sync', ['--theme' => ['noir-vow']])->assertSuccessful();

        return Theme::where('slug', 'noir-vow')->firstOrFail();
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

    public function test_catalog_and_admin_use_the_same_versioned_master(): void
    {
        $theme = $this->theme();
        $this->get('/katalog')->assertOk()->assertSee('Noir Vow');
        $catalog = $this->bridge($this->get('/preview/'.$theme->slug)->assertOk()->getContent());
        $this->assertSame('1.0.0', $catalog['config']['templateVersion']);
        $this->assertSame('noir-vow', $catalog['config']['templateId']);
        $this->assertNull($catalog['rsvpEndpoint']);
        $this->assertSame('BANK DEMO', $catalog['config']['bankAccounts'][0]['bank']);
        $this->assertSame('warisan', $catalog['config']['previewPackage']);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertSee('Noir Vow');
        $preview = $this->get('/admin/themes/'.$theme->id.'/preview')->assertOk();
        $this->assertSame($catalog['config'], $this->bridge($preview->getContent())['config']);
    }

    public function test_customer_can_select_edit_publish_and_receive_rsvp(): void
    {
        $theme = $this->theme();
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $theme->id])->assertRedirect()->assertSessionHasNoErrors();
        $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Noir Vow');
        $input = array_replace($invitation->details, ['title' => 'Hari Bahagia Kami', 'bride' => 'Nadia', 'groom' => 'Arif', 'bride_instagram' => '@nadia', 'greeting_text' => 'Mari rayakan bersama.']);
        $before = $this->bridge($this->post('/invitations/'.$invitation->id.'/preview', $input)->assertOk()->getContent());
        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $this->assertSame($before['config'], $saved['config']);
        $this->assertSame('Nadia', $saved['config']['couple']['bride']['name']);
        $this->assertSame('Mari rayakan bersama.', $saved['config']['greeting']['text']);
        $this->assertNull($saved['rsvpEndpoint']);
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Janji', 'attendance' => 'yes', 'guests' => 2])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Janji']);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    public function test_basic_package_excludes_premium_sections_and_style(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create(['published_at' => now()]);
        $invitation->update(['details' => array_replace($invitation->details, ['rundown' => 'Acara privat', 'inviting' => 'Keluarga', 'story' => 'Kisah privat', 'theme_palette' => 'sage'])]);
        $bridge = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        foreach (['rundown', 'turut', 'lovestory'] as $section) {
            $this->assertFalse($bridge['config']['sections']['enabled'][$section]);
        }
        $this->assertNull($bridge['style']['palette']);
    }

    public function test_runtime_profile_does_not_require_node_for_a_bundled_renderer(): void
    {
        config(['rimba.react_renderers' => ['noir-vow' => 'http://127.0.0.1:3105']]);
        $this->assertSame(0, Artisan::call('rimba:runtime-config'));
        $profile = json_decode(Artisan::output(), true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame(['web'], array_column($profile['services'], 'id'));
    }

    public function test_preview_works_through_laravel_without_the_node_renderer(): void
    {
        $theme = $this->theme();
        $bridge = $this->bridge($this->get('/preview/'.$theme->slug)->assertOk()->getContent());
        $this->assertSame('http://localhost:8000', $bridge['origin']);
        $this->assertStringContainsString('/renderers/noir-vow?', $bridge['url']);
        $this->assertStringNotContainsString(':3105', $bridge['url']);
        $response = $this->get($bridge['url'])->assertOk()->assertSee('id="rimba-renderer-root"', false)
            ->assertSee('/assets/renderers/noir-vow/renderer.js')->assertDontSee('Raka Adi Pratama')
            ->assertDontSee('href="https://fonts.googleapis.com', false);
        $this->assertStringNotContainsString("script-src 'self' 'unsafe-eval'", $response->headers->get('Content-Security-Policy'));
        $this->assertStringContainsString("frame-ancestors 'self'", $response->headers->get('Content-Security-Policy'));
        $this->get('/renderers/unknown')->assertNotFound();
        $this->get('/renderers/../.env')->assertNotFound();
    }

    public function test_external_renderer_remains_available_when_bundled_mode_is_explicitly_disabled(): void
    {
        config(['rimba.bundled_noir_vow' => false]);
        $theme = $this->theme();
        $bridge = $this->bridge($this->get('/preview/'.$theme->slug)->assertOk()->getContent());
        $this->assertSame('http://127.0.0.1:3105', $bridge['origin']);
        $this->get('/renderers/noir-vow')->assertNotFound();
    }
}
