<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class TwilightCastleIntegrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['rimba.bundled_renderers' => false]);
    }

    private function theme(): Theme
    {
        config(['rimba.react_renderers.twilight-castle' => 'http://127.0.0.1:3104']);
        $this->artisan('rimba:themes-sync')->assertSuccessful();

        return Theme::where('slug', 'twilight-castle')->firstOrFail();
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

    public function test_catalog_and_admin_share_the_versioned_master_without_demo_rsvp(): void
    {
        $theme = $this->theme();
        $catalog = $this->bridge($this->get('/preview/'.$theme->slug)->assertOk()->assertSee('http://127.0.0.1:3104/rimba')->getContent());
        $this->assertSame('1.0.0', $catalog['config']['templateVersion']);
        $this->assertSame('twilight-castle', $catalog['config']['templateId']);
        $this->assertSame('BANK DEMO', $catalog['config']['bankAccounts'][0]['bank']);
        $this->assertSame('warisan', $catalog['config']['previewPackage']);
        $this->assertNull($catalog['rsvpEndpoint']);
        $admin = User::factory()->create(['is_admin' => true]);
        $preview = $this->asAdmin($admin)->get('/admin/themes/'.$theme->id.'/preview')->assertOk();
        $this->assertSame($catalog['config'], $this->bridge($preview->getContent())['config']);
        $this->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertSee('Twilight Castle');
    }

    public function test_owner_can_edit_save_publish_and_receive_rsvp_using_the_same_master(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create();
        $snapshot = $invitation->order->plan_snapshot;
        foreach (['custom_style', 'rundown', 'inviting'] as $feature) {
            $snapshot['limits'][$feature] = true;
        }
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $input = array_replace($invitation->details, ['title' => 'Janji Selamanya', 'bride' => 'Nadia', 'groom' => 'Arif', 'bride_instagram' => '@nadia', 'greeting_heading' => 'Salam bahagia', 'greeting_text' => 'Mari merayakan bersama.', 'closing_text' => 'Terima kasih atas doa Anda.', 'rundown' => '09.00 Akad', 'inviting' => 'Keluarga Besar', 'theme_palette' => 'sage', 'font_style' => 'playfair-sc', 'animation' => '1']);
        $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/edit')->assertOk();
        $before = $this->bridge($this->post('/invitations/'.$invitation->id.'/preview', $input)->assertOk()->getContent());
        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $this->assertSame($before['config'], $saved['config']);
        $this->assertSame($before['style'], $saved['style']);
        $this->assertSame('Nadia', $saved['config']['couple']['bride']['name']);
        $this->assertSame('Salam bahagia', $saved['config']['greeting']['heading']);
        $this->assertTrue($saved['style']['animation']);
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertSame('public', $public['mode']);
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Twilight', 'attendance' => 'yes', 'guests' => 2])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Twilight']);
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    public function test_lower_package_does_not_receive_premium_content_or_style(): void
    {
        $invitation = Invitation::factory()->for($this->theme())->create(['published_at' => now()]);
        $invitation->update(['details' => array_replace($invitation->details, ['rundown' => 'Rahasia', 'inviting' => 'Keluarga', 'story' => 'Kisah lama', 'animation' => true, 'theme_palette' => 'rose'])]);
        $bridge = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->assertFalse($bridge['config']['sections']['enabled']['rundown']);
        $this->assertFalse($bridge['config']['sections']['enabled']['turut']);
        $this->assertFalse($bridge['config']['sections']['enabled']['lovestory']);
        $this->assertNull($bridge['style']['palette']);
        $this->assertNull($bridge['style']['animation']);
    }

    public function test_launcher_exports_twilight_with_its_own_health_marker(): void
    {
        config(['rimba.react_renderers' => ['twilight-castle' => 'http://127.0.0.1:3104']]);
        $this->assertSame(0, Artisan::call('rimba:runtime-config'));
        $profile = json_decode(Artisan::output(), true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame(['web', 'twilight-castle'], array_column($profile['services'], 'id'));
        $this->assertSame('data-rimba-renderer="twilight-castle"', $profile['services'][1]['health']['marker']);
        $this->assertSame('node', $profile['services'][1]['command']);
        $this->assertContains('start', $profile['services'][1]['args']);
        $this->assertContains('-Build', $profile['services'][1]['prepare']['args']);
        $this->assertContains('http://127.0.0.1:8000,http://localhost:8000', $profile['services'][1]['prepare']['args']);
    }
}
