<?php

namespace Tests\Feature;

use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WarmNarrativeRefreshTest extends TestCase
{
    use RefreshDatabase;

    public function test_warm_narrative_uses_its_local_contemporary_courtyard_and_preserves_the_opening_contract(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['warm-narrative']])->assertSuccessful();
        $response = $this->get('/preview/warm-narrative?'.http_build_query(['to' => 'Keluarga <Tercinta>']));
        $response->assertOk()->assertSee('data-adat-cover="warm-narrative"', false)
            ->assertSee('warm-refresh.css', false)->assertSee('refresh/warm-portal-v2.webp', false)
            ->assertSee('refresh/warm-sakura-v2.webp', false)->assertSee('Keluarga &lt;Tercinta&gt;', false)
            ->assertSee('data-opening-button disabled', false)->assertDontSee('data-opening-effects', false);
        foreach (['images/refresh/warm-portal-v2.webp', 'images/refresh/warm-sakura-v2.webp', 'warm-refresh.css'] as $file) {
            $this->assertFileExists(public_path('assets/renderers/warm-narrative/'.$file));
        }
    }

    public function test_melayu_keeps_its_existing_cover_assets(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['melayu']])->assertSuccessful();
        $this->get('/preview/melayu')->assertOk()->assertSee('data-adat-cover="melayu"', false)
            ->assertSee('melayu-gallery-garland-v5.webp', false)->assertDontSee('warm-refresh.css', false)
            ->assertDontSee('warm-portal-v2.webp', false);
    }

    public function test_existing_warm_records_also_replace_the_ornate_floral_door(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['warm-narrative']])->assertSuccessful();
        Theme::where('slug', 'warm-narrative')->firstOrFail()->update(['category' => 'Minimalis']);
        $this->get('/preview/warm-narrative')->assertOk()->assertSee('data-opening-style="garden"', false)
            ->assertSee('warm-opening-door-left', false)->assertSee('warm-portal-v2.webp', false)
            ->assertDontSee('floral-wedding-door.png', false)->assertDontSee('/warm-narrative/CoverBg.webp', false);
    }
}
