<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SoftBloomRefreshTest extends TestCase
{
    use RefreshDatabase;

    public function test_soft_bloom_uses_its_own_split_door_and_independent_botanical_assets(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['soft-bloom']])->assertSuccessful();
        $response = $this->get('/preview/soft-bloom?'.http_build_query(['to' => 'Keluarga <Tercinta>']));
        $response->assertOk()->assertSee('opening-refresh.css', false)
            ->assertSee('data-soft-door-leaf="left"', false)->assertSee('data-soft-door-leaf="right"', false)
            ->assertSee('Keluarga &lt;Tercinta&gt;', false)->assertSee('data-opening-button disabled', false)
            ->assertDontSee('floral-wedding-door.png', false);
        foreach (['door', 'delphinium', 'cosmos', 'sweetpea', 'ranunculus'] as $asset) {
            $file = 'assets/renderers/soft-bloom/images/refresh/soft-'.$asset.'-v2.webp';
            $response->assertSee($file, false);
            $this->assertFileExists(public_path($file));
        }
    }

    public function test_pavilion_romance_retains_its_own_opening_scene(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['pavilion-romance']])->assertSuccessful();
        $this->get('/preview/pavilion-romance')->assertOk()->assertSee('data-cover="pavilion-romance"', false)
            ->assertDontSee('soft-door-v2.webp', false)->assertDontSee('soft-bloom/opening-refresh.css', false);
    }
}
