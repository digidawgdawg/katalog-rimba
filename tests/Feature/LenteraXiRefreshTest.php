<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LenteraXiRefreshTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_lentera_xi_opening_uses_its_moon_gate_and_separate_lantern_artwork(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['lentera-xi-scroll']])->assertSuccessful();
        $response = $this->get('/preview/lentera-xi-scroll?'.http_build_query(['to' => 'Keluarga <Tercinta>']));
        $response->assertOk()->assertSee('lentera-xi-scroll/opening-refresh.css', false)
            ->assertSee('data-adat-cover="lentera-xi-scroll"', false)->assertSee('Keluarga &lt;Tercinta&gt;', false)
            ->assertSee('data-opening-button disabled', false)->assertDontSee('images/imperial-canopy.webp', false);
        foreach (['moon-gate', 'silk-lantern', 'peony-spray'] as $asset) {
            $file = 'assets/renderers/lentera-xi-scroll/images/refresh/xi-'.$asset.'-v2.webp';
            $response->assertSee($file, false);
            $this->assertFileExists(public_path($file));
        }
    }

    public function test_other_adat_openings_do_not_load_lentera_xi_refresh_assets(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['melayu']])->assertSuccessful();
        $this->get('/preview/melayu')->assertOk()->assertSee('data-adat-cover="melayu"', false)
            ->assertDontSee('xi-moon-gate-v2.webp', false)->assertDontSee('lentera-xi-scroll/opening-refresh.css', false);
    }
}
