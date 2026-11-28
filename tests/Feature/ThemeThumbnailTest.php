<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\ThemeThumbnail;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class ThemeThumbnailTest extends TestCase
{
    use RefreshDatabase;

    private function image(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('preview.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='));
    }

    public function test_admin_can_switch_to_the_full_master_cover_and_back_without_losing_the_upload(): void
    {
        Storage::fake('local');
        Storage::fake('catalog_thumbnails');
        $theme = $this->theme();
        $service = app(ThemeThumbnail::class);
        $service->store($theme, $this->image());
        $theme->refresh();
        $path = $theme->thumbnail_path;
        $bytes = Storage::disk('local')->get($path);
        $upload = $theme->catalogPreviewUrl();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->patch(route('admin.themes.thumbnail.source', $theme), ['thumbnail_source' => 'master'])->assertRedirect()->assertSessionHasNoErrors();
        $theme->refresh();
        $this->assertSame($theme->masterCatalogPreviewUrl(), $theme->catalogPreviewUrl());
        $this->assertNull($service->publishedUrl($theme));
        $this->assertSame($bytes, Storage::disk('local')->get($path));
        $this->patch(route('admin.themes.thumbnail.source', $theme), ['thumbnail_source' => 'upload'])->assertSessionHasNoErrors();
        $this->assertSame($upload, $theme->fresh()->catalogPreviewUrl());
        $this->assertSame($path, $theme->fresh()->thumbnail_path);
        $this->assertCustomerThumbnail(Invitation::factory()->for($theme)->create(), $upload);
    }

    public function test_master_cover_selection_rejects_other_users_and_unavailable_or_invalid_sources(): void
    {
        $theme = $this->theme();
        $this->actingAs(User::factory()->create(), 'web')->patch(route('admin.themes.thumbnail.source', $theme), ['thumbnail_source' => 'master'])->assertRedirect(route('admin.login'));
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        foreach (['upload', 'https://other.test/image.jpg', ['master']] as $source) {
            $this->patch(route('admin.themes.thumbnail.source', $theme), ['thumbnail_source' => $source])->assertSessionHasErrors('thumbnail_source');
        }
        $this->assertArrayNotHasKey('catalog_image_source', $theme->fresh()->template_package);
    }

    public function test_bulk_master_selection_preserves_admin_choices_and_skips_hidden_or_removed_designs(): void
    {
        Storage::fake('local');
        Storage::fake('catalog_thumbnails');
        $active = $this->theme();
        $withoutUpload = $this->theme();
        $inactive = $this->theme();
        $inactive->update(['is_active' => false]);
        $removed = $this->theme();
        $removed->forceFill(['thumbnail_removed' => true])->save();
        $service = app(ThemeThumbnail::class);
        $service->store($active, $this->image());
        $service->store($inactive, $this->image());
        $path = $active->fresh()->thumbnail_path;
        $selectedUrl = $active->fresh()->catalogPreviewUrl();
        $original = Storage::disk('local')->get($path);

        $this->artisan('rimba:thumbnails-cache', ['--master-covers' => true])->assertSuccessful();

        $this->assertFalse($active->fresh()->usesMasterCatalogPreview());
        $this->assertSame($selectedUrl, $active->fresh()->catalogPreviewUrl());
        $this->assertSame('master', $withoutUpload->fresh()->template_package['catalog_image_source']);
        $this->assertFalse($inactive->fresh()->usesMasterCatalogPreview());
        $this->assertFalse($removed->fresh()->usesMasterCatalogPreview());
        $this->assertTrue($removed->fresh()->thumbnail_removed);
        $this->assertSame($original, Storage::disk('local')->get($path));
    }

    private function theme(): Theme
    {
        return Theme::factory()->create(['template_package' => ['source' => 'digitalrimba', 'theme_id' => 'minimalis-burgundy', 'version' => 1]]);
    }

    private function assertCustomerThumbnail(Invitation $invitation, ?string $expectedUrl): void
    {
        $this->actingAs($invitation->user, 'web');
        $pages = [
            '/dashboard' => '//img[contains(@class,"customer-invitation-cover")]',
            route('invitations.edit', $invitation) => '//*[@data-template-card and @data-template-id="'.$invitation->theme_id.'"]//img',
        ];
        foreach ($pages as $url => $query) {
            $document = new \DOMDocument;
            $document->loadHTML($this->get($url)->assertOk()->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
            $images = (new \DOMXPath($document))->query($query);
            $this->assertCount($expectedUrl === null ? 0 : 1, $images, $url);
            if ($expectedUrl !== null) {
                $this->assertSame($expectedUrl, $images->item(0)->getAttribute('src'), $url);
                $this->assertSame('1080', $images->item(0)->getAttribute('width'));
                $this->assertSame('1350', $images->item(0)->getAttribute('height'));
            } elseif ($url !== '/dashboard') {
                $this->assertCount(1, (new \DOMXPath($document))->query('//*[@data-template-card and @data-template-id="'.$invitation->theme_id.'"]//*[@data-template-image-fallback and not(@hidden)]'));
            }
        }
    }

    #[TestWith(['minimalis-burgundy'])]
    #[TestWith(['amour-lace-scroll'])]
    #[TestWith(['warm-narrative'])]
    public function test_customer_dashboard_and_template_picker_use_the_same_master_thumbnail_as_the_catalog(string $key): void
    {
        $definition = app(WorkspaceThemeCatalog::class)->definition($key);
        $theme = Theme::factory()->create([
            'slug' => $key, 'name' => $definition['name'], 'category' => $definition['category'], 'design' => $definition['design'],
            'template_package' => ['source' => 'digitalrimba', 'theme_id' => $key, 'version' => 1],
        ]);
        $invitation = Invitation::factory()->for($theme)->create();
        $expectedUrl = $theme->catalogPreviewUrl();
        $this->assertNotNull($expectedUrl);
        $this->get('/katalog')->assertOk()->assertSee($expectedUrl);
        $this->assertCustomerThumbnail($invitation, $expectedUrl);
    }

    public function test_customer_thumbnails_follow_admin_replacement_removal_and_restore_without_changing_the_invitation(): void
    {
        Storage::fake('local');
        $theme = $this->theme();
        $invitation = Invitation::factory()->for($theme)->create();
        $originalDetails = $invitation->details;
        $originalUrl = $theme->catalogPreviewUrl();
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertSessionHasNoErrors();
        $firstUrl = $theme->fresh()->catalogPreviewUrl();
        $this->assertCustomerThumbnail($invitation, $firstUrl);

        $this->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertSessionHasNoErrors();
        $secondUrl = $theme->fresh()->catalogPreviewUrl();
        $this->assertNotSame($firstUrl, $secondUrl);
        $this->assertCustomerThumbnail($invitation, $secondUrl);
        $this->get($firstUrl)->assertNotFound();

        $this->delete('/admin/themes/'.$theme->id.'/thumbnail')->assertSessionHasNoErrors();
        $this->assertCustomerThumbnail($invitation, null);
        $this->patch('/admin/themes/'.$theme->id.'/thumbnail')->assertSessionHasNoErrors();
        $this->assertCustomerThumbnail($invitation, $originalUrl);
        $this->assertSame($originalDetails, $invitation->fresh()->details);
        $this->assertSame($theme->id, $invitation->fresh()->theme_id);
    }

    public function test_admin_can_upload_replace_remove_and_restore_a_master_thumbnail(): void
    {
        Storage::fake('local');
        $theme = $this->theme();
        $originalUrl = $theme->catalogPreviewUrl();
        $masterFile = public_path('assets/renderers/minimalis-burgundy/catalog-preview.jpg');
        $masterHash = hash_file('sha256', $masterFile);
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertSee('Thumbnail katalog')->assertSee('name="thumbnail"', false)->assertSee('enctype="multipart/form-data"', false)->assertSee('1080 × 1350')->assertSee('rasio lain dipotong dari tengah');

        $this->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertRedirect('/admin/themes/'.$theme->id.'/edit')->assertSessionHasNoErrors();
        $theme->refresh();
        $oldPath = $theme->thumbnail_path;
        $oldUrl = $theme->catalogPreviewUrl();
        Storage::disk('local')->assertExists($oldPath);
        $this->get('/katalog')->assertOk()->assertSee($oldUrl);
        $this->get('/admin/themes')->assertOk()->assertSee($oldUrl)->assertSee('width="1080" height="1350"', false);
        $this->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertSee('Ganti thumbnail')->assertSee('Hapus Thumbnail')
            ->assertSee('name="thumbnail_source"', false)->assertSee('Cover asli template')->assertSee('Gambar unggahan admin')
            ->assertDontSee('Pulihkan Bawaan')->assertSee('width="1080" height="1350"', false);
        $this->get($oldUrl)->assertOk()->assertHeader('Content-Type', 'image/png')->assertHeader('X-Content-Type-Options', 'nosniff');

        $this->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertSessionHasNoErrors();
        $theme->refresh();
        $this->assertNotSame($oldPath, $theme->thumbnail_path);
        Storage::disk('local')->assertMissing($oldPath);
        $this->get($oldUrl)->assertNotFound();
        $newPath = $theme->thumbnail_path;

        $this->delete('/admin/themes/'.$theme->id.'/thumbnail')->assertRedirect('/admin/themes/'.$theme->id.'/edit')->assertSessionHasNoErrors();
        $theme->refresh();
        $this->assertNull($theme->catalogPreviewUrl());
        $this->assertNull($theme->thumbnail_path);
        $this->assertTrue($theme->thumbnail_removed);
        Storage::disk('local')->assertMissing($newPath);
        $this->get('/katalog')->assertOk()->assertSee('Gambar preview belum tersedia')->assertDontSee($originalUrl);
        $this->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertSee('Tambah thumbnail')
            ->assertSee('name="thumbnail_source"', false)->assertSee('Cover asli template')
            ->assertDontSee('Gambar unggahan admin')->assertDontSee('Hapus Thumbnail');

        $this->patch('/admin/themes/'.$theme->id.'/thumbnail')->assertSessionHasNoErrors();
        $this->assertSame($originalUrl, $theme->fresh()->catalogPreviewUrl());
        $this->assertSame($masterHash, hash_file('sha256', $masterFile));
    }

    public function test_removing_the_builtin_preview_keeps_it_hidden_after_catalog_synchronization(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['minimalis-burgundy']])->assertSuccessful();
        $theme = Theme::firstOrFail();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->delete('/admin/themes/'.$theme->id.'/thumbnail')->assertSessionHasNoErrors();
        $this->artisan('rimba:themes-sync', ['--theme' => ['minimalis-burgundy']])->assertSuccessful();
        $this->assertNull($theme->fresh()->catalogPreviewUrl());
    }

    #[TestWith(['unsafe.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'])]
    #[TestWith(['preview.png', '<?php echo "unsafe";'])]
    public function test_invalid_uploads_preserve_the_previous_thumbnail(string $name, string $contents): void
    {
        Storage::fake('local');
        $theme = $this->theme();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertSessionHasNoErrors();
        $path = $theme->fresh()->thumbnail_path;
        $this->from('/admin/themes/'.$theme->id.'/edit')->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => UploadedFile::fake()->createWithContent($name, $contents)])
            ->assertRedirect('/admin/themes/'.$theme->id.'/edit')->assertSessionHasErrors('thumbnail');
        $this->assertSame($path, $theme->fresh()->thumbnail_path);
        Storage::disk('local')->assertExists($path);
        $this->assertCount(1, Storage::disk('local')->allFiles());
    }

    #[TestWith(['post', 'web', false])]
    #[TestWith(['delete', 'web', false])]
    #[TestWith(['patch', 'web', false])]
    #[TestWith(['post', 'web', true])]
    #[TestWith(['delete', 'web', true])]
    #[TestWith(['patch', 'web', true])]
    #[TestWith(['post', 'admin', false])]
    #[TestWith(['delete', 'admin', false])]
    #[TestWith(['patch', 'admin', false])]
    public function test_thumbnail_changes_require_an_admin_session(string $method, string $guard, bool $admin): void
    {
        Storage::fake('local');
        $theme = $this->theme();
        $this->actingAs(User::factory()->create(['is_admin' => $admin]), $guard)->{$method}('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertRedirect('/admin/login');
        $this->assertNull($theme->fresh()->thumbnail_path);
        $this->assertFalse($theme->fresh()->thumbnail_removed);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_deleting_an_unused_template_cleans_up_its_thumbnail_but_used_templates_keep_their_image(): void
    {
        Storage::fake('local');
        $theme = $this->theme();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertSessionHasNoErrors();
        $path = $theme->fresh()->thumbnail_path;
        $invitation = Invitation::factory()->for($theme)->create();
        $this->delete('/admin/themes/'.$theme->id)->assertSessionHasErrors('theme');
        Storage::disk('local')->assertExists($path);
        $invitation->delete();
        $this->delete('/admin/themes/'.$theme->id)->assertSessionHasNoErrors();
        Storage::disk('local')->assertMissing($path);
    }

    public function test_thumbnail_cleanup_cannot_delete_files_outside_its_owned_directory(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('invitations/keep.png', 'keep');
        $theme = $this->theme();
        $theme->forceFill(['thumbnail_path' => 'invitations/keep.png'])->save();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->delete('/admin/themes/'.$theme->id.'/thumbnail')->assertSessionHasNoErrors();
        Storage::disk('local')->assertExists('invitations/keep.png');
    }

    #[TestWith([null])]
    #[TestWith([['source' => 'master', 'theme_id' => 'minimalis-burgundy', 'directory' => 'templates/11111111-1111-4111-8111-111111111111', 'thumbnail' => 'thumbnail.webp']])]
    public function test_builtin_and_imported_designs_can_have_an_independent_thumbnail(?array $package): void
    {
        Storage::fake('local');
        $theme = Theme::factory()->create(['template_package' => $package]);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertSessionHasNoErrors();
        $theme->refresh();
        $this->assertSame($package, $theme->template_package);
        $this->get('/katalog')->assertOk()->assertSee($theme->catalogPreviewUrl());
        $this->get($theme->catalogPreviewUrl())->assertOk();
    }

    public function test_oversized_uploads_preserve_the_current_image(): void
    {
        Storage::fake('local');
        $theme = $this->theme();
        $originalUrl = $theme->catalogPreviewUrl();
        $image = $this->image();
        $image->size(2049);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $image])
            ->assertSessionHasErrors(['thumbnail' => 'Thumbnail maksimal 2 MB.']);
        $this->assertSame($originalUrl, $theme->fresh()->catalogPreviewUrl());
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_saving_design_identity_does_not_clear_its_thumbnail(): void
    {
        Storage::fake('local');
        $theme = $this->theme();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertSessionHasNoErrors();
        $path = $theme->fresh()->thumbnail_path;
        $this->put('/admin/themes/'.$theme->id, ['name' => 'Nama master baru', 'slug' => $theme->slug, 'category' => $theme->category, 'design' => $theme->design, 'is_active' => 1])->assertSessionHasNoErrors();
        $this->assertSame($path, $theme->fresh()->thumbnail_path);
        Storage::disk('local')->assertExists($path);
    }

    public function test_the_public_image_route_cannot_read_another_templates_file(): void
    {
        Storage::fake('local');
        $theme = $this->theme();
        $other = $this->theme();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertSessionHasNoErrors();
        $filename = basename($theme->fresh()->thumbnail_path);
        $this->get(route('templates.thumbnail', [$other, $filename]))->assertNotFound();
        $this->get(route('templates.thumbnail', [$theme, 'invitation.config.json']))->assertNotFound();
    }

    public function test_a_failed_database_update_discards_the_new_upload(): void
    {
        Storage::fake('local');
        $theme = $this->theme();
        $theme->delete();
        try {
            app(ThemeThumbnail::class)->store($theme, $this->image());
            $this->fail('Penyimpanan untuk master yang dihapus harus ditolak.');
        } catch (ModelNotFoundException) {
            $this->assertSame([], Storage::disk('local')->allFiles());
        }
    }

    public function test_guests_cannot_change_thumbnails(): void
    {
        $theme = $this->theme();
        $this->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $this->image()])->assertRedirect('/admin/login');
        $this->delete('/admin/themes/'.$theme->id.'/thumbnail')->assertRedirect('/admin/login');
        $this->patch('/admin/themes/'.$theme->id.'/thumbnail')->assertRedirect('/admin/login');
    }
}
