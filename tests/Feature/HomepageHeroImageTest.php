<?php

namespace Tests\Feature;

use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class HomepageHeroImageTest extends TestCase
{
    use RefreshDatabase;

    private function image(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('hero.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='));
    }

    private function existingImage(): string
    {
        $path = $this->image()->store('homepage/hero', 'local');
        SiteSetting::create(['key' => 'homepage_hero', 'value' => ['path' => $path]]);

        return $path;
    }

    public function test_the_opening_editor_offers_an_upload_and_current_image_preview(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/content')->assertOk()
            ->assertSee('enctype="multipart/form-data"', false)->assertSee('name="hero_image"', false)
            ->assertSee('Gambar pembuka saat ini')->assertSee(asset('assets/hero-couple.webp'));
        $this->get('/admin/content?bagian=faq')->assertOk()->assertDontSee('name="hero_image"', false);
    }

    public function test_an_uploaded_image_is_saved_and_used_for_both_homepage_languages_and_mobile(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/content', [
            '_content_section' => 'hero', 'content' => ['hero_title' => 'Pembuka baru'], 'hero_image' => $this->image(),
        ])->assertRedirect('/admin/content?bagian=hero')->assertSessionHasNoErrors();

        $path = SiteSetting::getValue('homepage_hero')['path'];
        Storage::disk('local')->assertExists($path);
        $url = route('home.hero-image', basename($path));
        $this->get('/')->assertOk()->assertSee($url)->assertDontSee('hero-couple-small.webp');
        $this->get('/en')->assertOk()->assertSee($url);
        $this->get('/admin/content')->assertOk()->assertSee($url);
        $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/png')->assertHeader('X-Content-Type-Options', 'nosniff');
    }

    public function test_replacement_removes_the_old_reference_and_file_after_the_new_image_is_saved(): void
    {
        Storage::fake('local');
        $oldPath = $this->existingImage();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/content', [
            '_content_section' => 'hero', 'content' => ['hero_title' => 'Pembuka baru'], 'hero_image' => $this->image(),
        ])->assertRedirect()->assertSessionHasNoErrors();

        $newPath = SiteSetting::getValue('homepage_hero')['path'];
        $this->assertNotSame($oldPath, $newPath);
        $this->assertDatabaseCount('site_settings', 2);
        Storage::disk('local')->assertMissing($oldPath);
        Storage::disk('local')->assertExists($newPath);
        $this->get(route('home.hero-image', basename($oldPath)))->assertNotFound();
        $this->get(route('home.hero-image', basename($newPath)))->assertOk();
    }

    public function test_saving_text_or_another_section_does_not_remove_the_current_image(): void
    {
        Storage::fake('local');
        $path = $this->existingImage();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/content', [
            '_content_section' => 'hero', 'content' => ['hero_title' => 'Hanya ubah judul'],
        ])->assertRedirect()->assertSessionHasNoErrors();
        $this->put('/admin/content', ['_content_section' => 'footer', 'content' => ['footer_description' => 'Penutup baru']])
            ->assertRedirect()->assertSessionHasNoErrors();

        $this->assertSame($path, SiteSetting::getValue('homepage_hero')['path']);
        Storage::disk('local')->assertExists($path);
    }

    public function test_invalid_uploads_leave_the_current_image_untouched(): void
    {
        Storage::fake('local');
        $path = $this->existingImage();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->from('/admin/content?bagian=hero')->put('/admin/content', [
            '_content_section' => 'hero', 'content' => ['hero_title' => 'Judul belum disimpan'],
            'hero_image' => UploadedFile::fake()->createWithContent('unsafe.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
        ])->assertRedirect('/admin/content?bagian=hero')->assertSessionHasErrors('hero_image');

        $this->withCookie(config('session.cookie'), session()->getId())->get('/admin/content?bagian=hero')->assertOk()
            ->assertSee('Judul belum disimpan')->assertSee('id="hero-image-error"', false);
        $this->assertSame($path, SiteSetting::getValue('homepage_hero')['path']);
        $this->assertDatabaseMissing('site_settings', ['key' => 'homepage']);
        Storage::disk('local')->assertExists($path);
        $this->assertCount(1, Storage::disk('local')->allFiles());
    }

    public function test_oversized_images_and_uploads_from_other_sections_are_rejected(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/content', [
            '_content_section' => 'hero', 'content' => ['hero_title' => 'Pembuka'], 'hero_image' => $this->image()->size(2049),
        ])->assertSessionHasErrors('hero_image');
        $this->put('/admin/content', [
            '_content_section' => 'footer', 'content' => ['footer_description' => 'Penutup'], 'hero_image' => $this->image(),
        ])->assertSessionHasErrors('hero_image');

        $this->assertDatabaseCount('site_settings', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_an_invalid_title_does_not_save_the_upload_or_remove_the_current_image(): void
    {
        Storage::fake('local');
        $path = $this->existingImage();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/content', [
            '_content_section' => 'hero', 'content' => ['hero_title' => ''], 'hero_image' => $this->image(),
        ])->assertSessionHasErrors('content.hero_title');

        $this->assertSame($path, SiteSetting::getValue('homepage_hero')['path']);
        $this->assertDatabaseMissing('site_settings', ['key' => 'homepage']);
        Storage::disk('local')->assertExists($path);
        $this->assertCount(1, Storage::disk('local')->allFiles());
    }

    public function test_customer_and_guest_accounts_cannot_replace_the_hero_image(): void
    {
        Storage::fake('local');
        $this->put('/admin/content', ['_content_section' => 'hero', 'content' => ['hero_title' => 'Tidak boleh'], 'hero_image' => $this->image()])
            ->assertRedirect('/admin/login');
        $this->actingAs(User::factory()->create(), 'web')->put('/admin/content', [
            '_content_section' => 'hero', 'content' => ['hero_title' => 'Tidak boleh'], 'hero_image' => $this->image(),
        ])->assertRedirect('/admin/login');

        $this->assertDatabaseCount('site_settings', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_a_database_failure_keeps_the_previous_image_and_removes_the_failed_upload(): void
    {
        Storage::fake('local');
        $path = $this->existingImage();
        SiteSetting::updating(function (SiteSetting $setting): void {
            if ($setting->key === 'homepage_hero') {
                throw new \RuntimeException('Simulated settings write failure');
            }
        });

        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/content', [
            '_content_section' => 'hero', 'content' => ['hero_title' => 'Gagal disimpan'], 'hero_image' => $this->image(),
        ])->assertServerError();

        $this->assertSame($path, SiteSetting::getValue('homepage_hero')['path']);
        $this->assertDatabaseMissing('site_settings', ['key' => 'homepage']);
        Storage::disk('local')->assertExists($path);
        $this->assertCount(1, Storage::disk('local')->allFiles());
    }

    public function test_an_unrelated_storage_path_is_never_served_or_deleted_as_a_hero_image(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('invitations/private.png', 'Private customer file');
        SiteSetting::create(['key' => 'homepage_hero', 'value' => ['path' => 'invitations/private.png']]);
        $this->get('/')->assertOk()->assertSee('hero-couple-small.webp');
        $this->get('/beranda/gambar/private.png')->assertNotFound();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/content', [
            '_content_section' => 'hero', 'content' => ['hero_title' => 'Pembuka baru'], 'hero_image' => $this->image(),
        ])->assertRedirect()->assertSessionHasNoErrors();

        Storage::disk('local')->assertExists('invitations/private.png');
    }
}
