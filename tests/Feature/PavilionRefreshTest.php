<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PavilionRefreshTest extends TestCase
{
    use RefreshDatabase;

    public function test_pavilion_preview_has_its_own_two_painted_doors_and_individual_local_flowers(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['pavilion-romance']])->assertSuccessful();
        $html = $this->get('/preview/pavilion-romance')->assertOk()->getContent();
        $this->assertStringContainsString('pavilion-painted-gate', $html);
        $this->assertStringContainsString('/pavilion-romance/opening.css', $html);
        $this->assertSame(2, substr_count($html, 'data-door-leaf='));
        $this->assertSame(10, substr_count($html, 'data-flower='));
        $this->assertStringNotContainsString('floral-wedding-door.png', $html);
        $this->assertStringNotContainsString('SwayRoseCluster.webp', $html);
    }

    public function test_published_pavilion_preserves_customer_names_with_the_new_cover(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['pavilion-romance']])->assertSuccessful();
        $theme = Theme::where('slug', 'pavilion-romance')->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $invitation->update(['details' => array_replace($invitation->details, ['bride' => 'Nadia', 'groom' => 'Arif'])]);
        $this->get('/u/'.$invitation->slug)->assertOk()->assertSee('Nadia')->assertSee('Arif')->assertSee('pavilion-painted-leaf');
    }

    public function test_seven_generated_assets_have_integrity_and_all_flower_stems_have_transparency(): void
    {
        $root = resource_path('invitations/themes/floral/pavilion-romance/');
        $manifest = json_decode(file_get_contents($root.'assets.manifest.json'), true, flags: JSON_THROW_ON_ERROR);
        $this->assertCount(7, $manifest['assets']);
        foreach ($manifest['assets'] as $asset) {
            $this->assertSame($asset['sha256'], hash_file('sha256', $root.$asset['path']));
            $this->assertFileExists(public_path('assets/renderers/pavilion-romance/'.substr($asset['path'], 7)));
            if (! str_ends_with($asset['path'], '/gate.webp')) {
                $this->assertTrue($asset['transparent']);
            }
        }
    }
}
