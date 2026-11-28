<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\BundledInvitationRenderer;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Mockery\MockInterface;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class WorkspaceThemeIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_bundled_masters_follow_the_workspace_registry_without_a_second_id_list(): void
    {
        Storage::fake('public');
        $key = 'future-master';
        $metadata = ['templateId' => $key, 'kind' => 'integrated'];
        $disk = Storage::disk('public');
        foreach ([$key, 'unregistered-master'] as $id) {
            $disk->put('assets/renderers/'.$id.'/renderer.json', json_encode($metadata, JSON_THROW_ON_ERROR));
            $disk->put('assets/renderers/'.$id.'/renderer.js', '/* renderer fixture */');
            $disk->put('assets/renderers/'.$id.'/renderer.css', '.fixture{}');
        }
        $this->mock(WorkspaceThemeCatalog::class, function (MockInterface $mock) use ($key): void {
            $mock->shouldReceive('contains')->with($key)->andReturnTrue();
            $mock->shouldReceive('contains')->with('unregistered-master')->andReturnFalse();
        });
        $originalPublic = public_path();
        app()->usePublicPath($disk->path(''));

        try {
            $renderer = app(BundledInvitationRenderer::class);
            $this->assertTrue($renderer->available($key));
            $this->assertSame($metadata, $renderer->metadata($key));
            $this->assertSame(realpath($disk->path('assets/renderers/'.$key.'/renderer.js')), $renderer->assetPath($key, 'renderer.js'));
            $this->assertNull($renderer->assetPath($key, '../renderer.js'));
            $this->assertFalse($renderer->available('unregistered-master'));
            $this->assertSame([], $renderer->metadata('unregistered-master'));
            $this->assertNull($renderer->assetPath('unregistered-master', 'renderer.js'));
        } finally {
            app()->usePublicPath($originalPublic);
        }
    }

    public function test_master_templates_and_assets_are_loaded_from_laravel_resources(): void
    {
        $catalog = app(WorkspaceThemeCatalog::class);
        foreach (['warm-narrative', 'prada-melati', 'insang-kencana', 'twilight-castle', 'noir-vow', 'soft-bloom', 'pavilion-romance', 'modern-editorial-slideshow', 'roseraie-scroll'] as $key) {
            $definition = $catalog->definition($key);
            $file = resource_path('invitations/themes/'.$definition['path'].'/invitation.config.json');
            $this->assertFileExists($file);
            $this->assertSame(json_decode(file_get_contents($file), true)['theme'], $definition['theme']);
        }
        $asset = $catalog->assetPath('soft-bloom', 'images/SudutBunga.webp');
        $this->assertStringStartsWith(realpath(resource_path('invitations')).DIRECTORY_SEPARATOR, $asset);
        $this->assertFileExists(resource_path('invitations/_shared/lib/useRimbaRenderer.ts'));
        $this->assertSame([], glob(base_path('digitalrimba/invitation/themes/*/*/*/invitation.config.json')));
    }

    public function test_admin_deletion_is_respected_by_later_dashboard_and_command_syncs(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $theme = Theme::where('slug', 'soft-bloom')->firstOrFail();
        $theme->update(['slug' => 'bunga-pilihan']);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->delete('/admin/themes/'.$theme->id)->assertRedirect('/admin/themes')->assertSessionHasNoErrors();

        $this->post('/admin/themes/workspace')->assertRedirect('/admin/themes')->assertSessionHasNoErrors();
        $this->artisan('rimba:themes-sync')->assertSuccessful();

        $this->assertDatabaseCount('themes', count(app(WorkspaceThemeCatalog::class)->choices()) - 1);
        $this->assertModelMissing($theme);
        $this->assertDatabaseMissing('themes', ['slug' => 'soft-bloom']);
        $this->get('/preview/soft-bloom')->assertNotFound();
        $this->get('/katalog')->assertOk()->assertDontSee('/preview/soft-bloom', false);
        $this->assertFileExists(resource_path('invitations/themes/floral/soft-bloom/invitation.config.json'));
    }

    public function test_a_scoped_sync_adds_only_the_requested_theme_and_rejects_unknown_ids(): void
    {
        $other = Theme::factory()->create();
        $this->artisan('rimba:themes-sync', ['--theme' => ['twilight-castle']])->assertSuccessful();
        $this->assertDatabaseCount('themes', 2);
        $this->assertModelExists($other);
        $this->assertDatabaseHas('themes', ['slug' => 'twilight-castle']);
        $this->assertDatabaseMissing('themes', ['slug' => 'soft-bloom']);
        $this->artisan('rimba:themes-sync', ['--theme' => ['twilight-castle']])
            ->expectsOutputToContain('1 desain sudah terhubung')->assertSuccessful();
        $this->artisan('rimba:themes-sync', ['--theme' => ['unknown']])->assertFailed();
        $this->assertDatabaseCount('themes', 2);
    }

    public function test_restoration_requires_an_explicit_selection_and_restores_only_that_theme(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        foreach (['soft-bloom', 'noir-vow'] as $slug) {
            $theme = Theme::where('slug', $slug)->firstOrFail();
            $this->delete('/admin/themes/'.$theme->id)->assertSessionHasNoErrors();
        }
        $this->artisan('rimba:themes-sync', ['--restore' => true])->assertFailed();
        $this->assertDatabaseCount('themes', count(app(WorkspaceThemeCatalog::class)->choices()) - 2);
        $this->artisan('rimba:themes-sync', ['--theme' => ['soft-bloom'], '--restore' => true])->assertSuccessful();
        $this->assertDatabaseCount('themes', count(app(WorkspaceThemeCatalog::class)->choices()) - 1);
        $this->assertDatabaseHas('themes', ['slug' => 'soft-bloom']);
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $this->assertDatabaseMissing('themes', ['slug' => 'noir-vow']);
    }

    public function test_sync_registers_the_source_catalog_once_and_preserves_admin_settings(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $this->assertDatabaseCount('themes', count(app(WorkspaceThemeCatalog::class)->choices()));
        $theme = Theme::where('slug', 'soft-bloom')->firstOrFail();
        $theme->update(['name' => 'Bunga Pilihan', 'slug' => 'bunga-pilihan', 'is_active' => false]);

        $this->artisan('rimba:themes-sync')->assertSuccessful();

        $this->assertDatabaseCount('themes', count(app(WorkspaceThemeCatalog::class)->choices()));
        $this->assertSame('Bunga Pilihan', $theme->fresh()->name);
        $this->assertFalse($theme->fresh()->is_active);
        $this->assertSame('bunga-pilihan', $theme->fresh()->slug);
    }

    public function test_sync_does_not_replace_an_unrelated_theme_with_the_same_slug(): void
    {
        $theme = Theme::factory()->create(['slug' => 'soft-bloom']);
        $original = $theme->fresh()->getAttributes();

        $this->artisan('rimba:themes-sync')->assertFailed();

        $this->assertSame($original, $theme->fresh()->getAttributes());
        $this->assertDatabaseCount('themes', 1);
    }

    #[TestWith(['warm-narrative'])]
    #[TestWith(['soft-bloom'])]
    #[TestWith(['prada-melati'])]
    #[TestWith(['insang-kencana'])]
    #[TestWith(['noir-vow'])]
    #[TestWith(['pavilion-romance'])]
    #[TestWith(['twilight-castle'])]
    public function test_each_theme_can_be_selected_edited_previewed_and_published(string $slug): void
    {
        config(['rimba.bundled_noir_vow' => false, 'rimba.bundled_renderers' => false]);
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $theme = Theme::where('slug', $slug)->firstOrFail();
        $invitation = Invitation::factory()->create();
        $this->invitationDocument('/preview/'.$slug)->assertOk()->assertSee('data-workspace-theme="'.$slug.'"', false);
        $this->get($theme->coverUrl())->assertOk()->assertHeader('Content-Type', 'image/svg+xml; charset=UTF-8');
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $theme->id])->assertRedirect();
        $input = array_replace($invitation->details, ['bride' => 'Nadia', 'groom' => 'Raka', 'venue' => 'Pendopo Bahagia']);

        $this->put('/invitations/'.$invitation->id, $input)->assertRedirect()->assertSessionHasNoErrors();
        $this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->assertSee('Nadia')->assertSee('Pendopo Bahagia');
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();
        $this->invitationDocument('/u/'.$invitation->slug.'?to=Budi')->assertOk()->assertSee('Budi')->assertSee('Nadia')->assertSee('data-workspace-theme="'.$slug.'"', false);

        $this->assertSame($theme->id, $invitation->fresh()->theme_id);
        $this->assertDatabaseHas('invitations', ['id' => $invitation->id, 'theme_id' => $theme->id]);
    }

    public function test_workspace_assets_are_public_images_only_and_cannot_escape_the_theme(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $this->get('/tema/soft-bloom/images/SudutBunga.webp')->assertOk()->assertHeader('Content-Type', 'image/webp');
        foreach (['invitation.config.json', 'src/app/page.tsx', '../package.json', 'images/../../package.json', 'music/theme.mp3'] as $filename) {
            $this->get('/tema/soft-bloom/'.$filename)->assertNotFound();
        }
        $this->get('/tema/unknown/images/SudutBunga.webp')->assertNotFound();
    }

    public function test_workspace_templates_keep_private_data_private_and_escape_customer_names(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $theme = Theme::where('slug', 'soft-bloom')->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create(['details' => ['bride' => '<script>alert(1)</script>', 'groom' => 'Raka', 'date' => '2027-06-20', 'venue' => 'Jakarta']]);
        $this->invitationDocument('/u/'.$invitation->slug)->assertNotFound();
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/preview')->assertNotFound();
        $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/preview')->assertOk()
            ->assertSee('&lt;script&gt;alert(1)&lt;/script&gt;', false)->assertDontSee('<script>alert(1)</script>', false);
    }

    public function test_only_admin_can_synchronize_themes_from_the_dashboard(): void
    {
        $this->post('/admin/themes/workspace')->assertRedirect('/admin/login');
        $this->actingAs(User::factory()->create(), 'web')->post('/admin/themes/workspace')->assertRedirect('/admin/login');
        $this->assertDatabaseCount('themes', 0);
        $admin = User::factory()->create(['is_admin' => true]);

        $this->asAdmin($admin)->post('/admin/themes/workspace')->assertRedirect('/admin/themes');

        $this->assertDatabaseCount('themes', count(app(WorkspaceThemeCatalog::class)->choices()));
    }
}
