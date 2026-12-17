<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class BundledInvitationIntegrationTest extends TestCase
{
    use RefreshDatabase;

    /** @return array<string, mixed> */
    private function bridge(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $script = $document->getElementById('rimba-renderer-config');
        $this->assertNotNull($script);

        return json_decode($script->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    #[TestWith(['warm-narrative'])]
    #[TestWith(['prada-melati'])]
    #[TestWith(['insang-kencana'])]
    #[TestWith(['twilight-castle'])]
    #[TestWith(['noir-vow'])]
    public function test_catalog_admin_and_customer_use_the_same_template_without_node(string $key): void
    {
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => [$key]])->assertSuccessful();
        $theme = Theme::where('slug', $key)->firstOrFail();
        $catalog = $this->bridge($this->get('/preview/'.$key)->assertOk()->getContent());
        $this->assertSame('http://localhost:8000', $catalog['origin']);
        $this->assertStringContainsString('/renderers/'.$key.'?', $catalog['url']);
        $this->assertSame($key, $catalog['config']['templateId']);
        $this->assertNull($catalog['rsvpEndpoint']);
        $this->get($catalog['url'])->assertOk()->assertSee('/assets/renderers/'.$key.'/renderer.js')
            ->assertDontSee('href="https://fonts.googleapis.com', false);
        $admin = User::factory()->create(['is_admin' => true]);
        $preview = $this->asAdmin($admin)->get('/admin/themes/'.$theme->id.'/preview')->assertOk();
        $this->assertSame($catalog['config'], $this->bridge($preview->getContent())['config']);

        $invitation = Invitation::factory()->for($theme)->create();
        $input = array_replace($invitation->details, ['bride' => 'Nadia', 'groom' => 'Arif', 'title' => 'Kisah Bahagia']);
        $this->actingAs($invitation->user, 'web')->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $this->assertSame('Nadia', $saved['config']['couple']['bride']['name']);
        $this->assertSame($key, $saved['config']['templateId']);
        $this->assertSame('private', $saved['mode']);
        $this->assertNull($saved['rsvpEndpoint']);
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $this->postJson($public['rsvpEndpoint'], ['name' => 'Tamu Rimba', 'attendance' => 'yes', 'guests' => 2])->assertCreated();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu Rimba']);
        $this->actingAs(User::factory()->create(), 'web')->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
    }

    public function test_all_bundled_templates_do_not_schedule_node_processes(): void
    {
        $this->assertSame(0, Artisan::call('rimba:runtime-config'));
        $profile = json_decode(Artisan::output(), true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame(['web'], array_column($profile['services'], 'id'));
    }

    #[TestWith(['emerald-bloom-scroll'])]
    #[TestWith(['bleu-vow-scroll'])]
    #[TestWith(['aurea-vow-scroll'])]
    #[TestWith(['vellum-vow-scroll'])]
    #[TestWith(['jardin-soleil'])]
    #[TestWith(['fleur-de-givre'])]
    public function test_invitation_cover_and_renderer_use_local_font_stylesheet(string $key): void
    {
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => [$key]])->assertSuccessful();

        $cover = $this->get('/preview/'.$key)->assertOk()
            ->assertSee('/assets/fonts/invitation-fonts.css?v=', false)
            ->assertDontSee('href="https://fonts.googleapis.com', false);

        $this->get($this->bridge($cover->getContent())['url'])->assertOk()
            ->assertSee('/assets/fonts/invitation-fonts.css?v=', false)
            ->assertDontSee('href="https://fonts.googleapis.com', false);
    }
}
