<?php

namespace Tests\Feature;

use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EternalHarmonyIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function theme(): Theme
    {
        config(['rimba.react_renderers' => []]);
        $this->artisan('rimba:themes-sync', ['--theme' => ['eternal-harmony'], '--restore' => true])->assertSuccessful();

        return Theme::where('slug', 'eternal-harmony')->firstOrFail();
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

    public function test_catalog_preview_uses_the_bundled_master_with_demo_data(): void
    {
        $theme = $this->theme();
        $this->assertSame('Adat', $theme->category);
        $this->get('/katalog')->assertOk()->assertSee('Eternal Harmony')->assertSee('/preview/eternal-harmony', false);

        $catalog = $this->bridge($this->get('/preview/eternal-harmony')->assertOk()->getContent());
        $this->assertSame('eternal-harmony', $catalog['config']['templateId']);
        $this->assertSame('adat', $catalog['coverMode']);
        $this->assertNull($catalog['rsvpEndpoint']);
        $this->assertStringContainsString('DEMO', $catalog['config']['bankAccounts'][0]['name']);
        $this->assertStringStartsWith('/assets/renderers/eternal-harmony/', $catalog['videoUrl']);
        $this->assertStringStartsWith('/assets/renderers/eternal-harmony/', $catalog['config']['music']['src']);
        $this->get($catalog['url'])->assertOk()->assertSee('/assets/renderers/eternal-harmony/renderer.js');

        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $admin = $this->bridge($this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->getContent());
        $this->assertSame($catalog['config'], $admin['config']);
    }

    public function test_gate_cover_escapes_the_guest_name_and_loads_its_own_doors(): void
    {
        $this->theme();
        $this->get('/preview/eternal-harmony?'.http_build_query(['to' => 'Keluarga <Wijaya>']))
            ->assertOk()
            ->assertSee('data-adat-cover="eternal-harmony"', false)
            ->assertSee('/assets/renderers/eternal-harmony/opening.css', false)
            ->assertSee('/assets/renderers/eternal-harmony/images/gate-left.webp', false)
            ->assertSee('/assets/renderers/eternal-harmony/images/gate-right.webp', false)
            ->assertSee('Kepada Yth.')
            ->assertSee('Keluarga &lt;Wijaya&gt;', false)
            ->assertDontSee('Keluarga <Wijaya>', false);
    }

    public function test_renderer_assets_are_published(): void
    {
        foreach (['renderer.js', 'renderer.css', 'opening.css', 'icon.png', 'images/gate-left.webp', 'images/moon-frame.webp', 'images/hongbao.webp'] as $file) {
            $this->assertFileExists(public_path('assets/renderers/eternal-harmony/'.$file));
        }
    }
}
