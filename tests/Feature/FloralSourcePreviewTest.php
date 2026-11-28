<?php

namespace Tests\Feature;

use App\Services\BundledInvitationRenderer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class FloralSourcePreviewTest extends TestCase
{
    use RefreshDatabase;

    #[TestWith(['soft-bloom', 'Soft Bloom'])]
    #[TestWith(['pavilion-romance', 'Pavilion Romance'])]
    public function test_source_preview_is_independent_of_the_catalog_and_does_not_restore_deleted_templates(string $key, string $name): void
    {
        $this->get('/preview-asli/'.$key.'?to=Nama+Tamu')->assertOk()->assertSee($name)
            ->assertSee('/assets/renderers/'.$key.'/source/renderer.js');
        $this->get('/preview/'.$key)->assertNotFound();
        $this->get('/renderers/'.$key)->assertOk();
        $this->assertTrue(app(BundledInvitationRenderer::class)->available($key));
        $this->get('/katalog')->assertOk()->assertDontSee('/preview/'.$key, false);
        $this->assertDatabaseCount('themes', 0);
        $this->assertDatabaseCount('invitations', 0);
    }

    public function test_source_preview_route_does_not_expose_arbitrary_files_or_other_themes(): void
    {
        $this->get('/preview-asli/unknown')->assertNotFound();
        $this->get('/preview-asli/noir-vow')->assertNotFound();
        $this->get('/preview-asli/../.env')->assertNotFound();
    }

    public function test_source_demo_pages_are_not_published_in_production(): void
    {
        $this->app->detectEnvironment(fn (): string => 'production');
        $this->get('/preview-asli/soft-bloom')->assertNotFound();
        $this->get('/preview-asli/pavilion-romance')->assertNotFound();
    }
}
