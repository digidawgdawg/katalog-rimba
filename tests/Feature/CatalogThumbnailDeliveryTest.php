<?php

namespace Tests\Feature;

use App\Models\Theme;
use App\Models\User;
use App\Services\ThemeThumbnail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CatalogThumbnailDeliveryTest extends TestCase
{
    use RefreshDatabase;

    private function image(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('cover.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='));
    }

    public function test_an_uploaded_thumbnail_is_published_byte_for_byte_and_used_without_a_php_image_request(): void
    {
        Storage::fake('local');
        Storage::fake('catalog_thumbnails');
        $theme = Theme::factory()->create(['is_active' => true]);
        $this->asAdmin(User::factory()->create(['is_admin' => true]));

        $this->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertSessionHasNoErrors();

        $theme->refresh();
        $fast = app(ThemeThumbnail::class)->publishedUrl($theme);
        $this->assertNotNull($fast);
        $filename = basename(parse_url($fast, PHP_URL_PATH));
        Storage::disk('catalog_thumbnails')->assertExists($filename);
        $this->assertSame('public', Storage::disk('catalog_thumbnails')->getVisibility($filename));
        $this->assertSame(Storage::disk('local')->get($theme->thumbnail_path), Storage::disk('catalog_thumbnails')->get($filename));
        $this->get('/katalog')->assertOk()->assertSee('srcset="'.$fast.'"', false)->assertSee($theme->catalogPreviewUrl());
    }

    public function test_replacement_and_removal_invalidate_only_the_owned_published_files(): void
    {
        Storage::fake('local');
        Storage::fake('catalog_thumbnails');
        $theme = Theme::factory()->create(['is_active' => true]);
        $thumbnails = app(ThemeThumbnail::class);
        $thumbnails->store($theme, $this->image());
        $old = basename($thumbnails->publishedUrl($theme->fresh()));
        Storage::disk('catalog_thumbnails')->put('keep.txt', 'keep');

        $thumbnails->store($theme, $this->image());

        $new = basename($thumbnails->publishedUrl($theme->fresh()));
        $this->assertNotSame($old, $new);
        Storage::disk('catalog_thumbnails')->assertMissing($old);
        Storage::disk('catalog_thumbnails')->assertExists($new);
        $thumbnails->remove($theme);
        $this->assertNull($thumbnails->publishedUrl($theme->fresh()));
        Storage::disk('catalog_thumbnails')->assertMissing($new);
        $this->assertSame('keep', Storage::disk('catalog_thumbnails')->get('keep.txt'));
    }

    public function test_a_legacy_thumbnail_is_warmed_by_the_command_and_never_generated_during_a_catalog_read(): void
    {
        Storage::fake('local');
        Storage::fake('catalog_thumbnails');
        $theme = Theme::factory()->create(['is_active' => true]);
        $path = $this->image()->store('theme-thumbnails/'.$theme->id, 'local');
        $theme->forceFill(['thumbnail_path' => $path])->save();

        $this->get('/katalog')->assertOk();

        $this->assertSame([], Storage::disk('catalog_thumbnails')->allFiles());
        $this->assertNull(app(ThemeThumbnail::class)->publishedUrl($theme));
        $this->artisan('rimba:thumbnails-cache', ['--theme' => [$theme->slug]])->assertSuccessful();
        $this->assertNotNull(app(ThemeThumbnail::class)->publishedUrl($theme));
        $this->assertSame($path, $theme->fresh()->thumbnail_path);
        $this->assertSame(1, Theme::count());
    }

    public function test_inactive_or_unowned_images_are_not_published(): void
    {
        Storage::fake('local');
        Storage::fake('catalog_thumbnails');
        $theme = Theme::factory()->create(['is_active' => false]);
        $thumbnails = app(ThemeThumbnail::class);
        $thumbnails->store($theme, $this->image());
        $this->assertNull($thumbnails->publishedUrl($theme->fresh()));
        $this->assertSame([], Storage::disk('catalog_thumbnails')->allFiles());

        Storage::disk('local')->put('invitations/keep.png', $this->image()->getContent());
        $theme->forceFill(['is_active' => true, 'thumbnail_path' => 'invitations/keep.png'])->save();
        $this->assertFalse($thumbnails->publish($theme));
        $this->assertSame([], Storage::disk('catalog_thumbnails')->allFiles());
        Storage::disk('local')->assertExists('invitations/keep.png');
    }

    public function test_imported_raster_thumbnails_are_cached_and_hiding_a_design_removes_the_cache(): void
    {
        Storage::fake('local');
        Storage::fake('catalog_thumbnails');
        $directory = 'templates/11111111-1111-4111-8111-111111111111';
        Storage::disk('local')->put($directory.'/thumbnail.png', $this->image()->getContent());
        $theme = Theme::factory()->create(['is_active' => true, 'template_package' => ['directory' => $directory, 'thumbnail' => 'thumbnail.png', 'files' => ['thumbnail.png']]]);
        $thumbnails = app(ThemeThumbnail::class);

        $this->assertTrue($thumbnails->publish($theme));

        $fast = $thumbnails->publishedUrl($theme);
        $filename = basename($fast);
        Storage::disk('catalog_thumbnails')->assertExists($filename);
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->put('/admin/themes/'.$theme->id, ['name' => $theme->name, 'slug' => $theme->slug, 'design' => 'minimal', 'category' => 'Minimalis', 'is_active' => '0'])->assertSessionHasNoErrors();
        Storage::disk('catalog_thumbnails')->assertMissing($filename);
        Storage::disk('local')->assertExists($directory.'/thumbnail.png');
        $this->assertFalse($thumbnails->publish($theme), 'A stale model must not republish a hidden design.');
        Storage::disk('catalog_thumbnails')->assertMissing($filename);
        $this->assertNull($thumbnails->publishedUrl($theme->fresh()));
        $this->put('/admin/themes/'.$theme->id, ['name' => $theme->name, 'slug' => $theme->slug, 'design' => 'minimal', 'category' => 'Minimalis', 'is_active' => '1'])->assertSessionHasNoErrors();
        $this->assertNotNull($thumbnails->publishedUrl($theme->fresh()));
        Storage::disk('catalog_thumbnails')->assertExists($filename);
    }

    public function test_cache_failure_keeps_the_upload_and_original_catalog_image_available(): void
    {
        Storage::fake('local');
        config(['filesystems.disks.catalog_thumbnails.driver' => 'unavailable-driver']);
        $theme = Theme::factory()->create(['is_active' => true]);
        $this->asAdmin(User::factory()->create(['is_admin' => true]));

        $this->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertSessionHasNoErrors();

        $theme->refresh();
        Storage::disk('local')->assertExists($theme->thumbnail_path);
        $this->assertNull(app(ThemeThumbnail::class)->publishedUrl($theme));
        $this->get('/katalog')->assertOk()->assertSee($theme->catalogPreviewUrl());
    }

    public function test_a_stale_cache_warmer_cannot_remove_the_current_imported_thumbnail(): void
    {
        Storage::fake('local');
        Storage::fake('catalog_thumbnails');
        $first = 'templates/11111111-1111-4111-8111-111111111111';
        $second = 'templates/22222222-2222-4222-8222-222222222222';
        foreach ([$first, $second] as $directory) {
            Storage::disk('local')->put($directory.'/thumbnail.png', $this->image()->getContent());
        }
        $theme = Theme::factory()->create(['is_active' => true, 'template_package' => ['directory' => $first, 'thumbnail' => 'thumbnail.png', 'files' => ['thumbnail.png']]]);
        $thumbnails = app(ThemeThumbnail::class);
        $thumbnails->refreshPublished($theme);
        $stale = $theme->fresh();
        $theme->update(['template_package' => ['directory' => $second, 'thumbnail' => 'thumbnail.png', 'files' => ['thumbnail.png']]]);
        $thumbnails->refreshPublished($theme);
        $current = $thumbnails->publishedUrl($theme);

        $this->assertFalse($thumbnails->refreshPublished($stale));

        $this->assertSame($current, $thumbnails->publishedUrl($theme->fresh()));
        Storage::disk('catalog_thumbnails')->assertExists(basename($current));
        $this->assertCount(1, Storage::disk('catalog_thumbnails')->allFiles());
    }
}
