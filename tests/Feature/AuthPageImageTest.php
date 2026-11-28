<?php

namespace Tests\Feature;

use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AuthPageImageTest extends TestCase
{
    use RefreshDatabase;

    private function image(string $name = 'photo.png'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='));
    }

    private function oversizedDimensions(): UploadedFile
    {
        $chunk = fn (string $type, string $bytes): string => pack('N', strlen($bytes)).$type.$bytes.pack('N', crc32($type.$bytes));
        $png = "\x89PNG\r\n\x1a\n".$chunk('IHDR', pack('NN', 6001, 1)."\x08\x02\0\0\0")
            .$chunk('IDAT', gzcompress(str_repeat("\0", 1 + 6001 * 3))).$chunk('IEND', '');

        return UploadedFile::fake()->createWithContent('wide.png', $png);
    }

    public function test_admin_can_find_both_photo_controls_and_the_public_preview_links(): void
    {
        $response = $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/auth-pages')->assertOk()
            ->assertSee('Foto halaman login')->assertSee('Foto halaman daftar')->assertSee('enctype="multipart/form-data"', false)
            ->assertSee(route('admin.auth-photos.update', 'login'))->assertSee(route('admin.auth-photos.update', 'register'))
            ->assertSee('href="'.route('login').'"', false)->assertSee('href="'.route('register').'"', false);
        $this->writeVisualFixture(storage_path('framework/testing/auth-page-photos/admin.html'), $response->getContent());
        file_put_contents(storage_path('framework/testing/auth-page-photos/headers.json'), json_encode(['csp' => $response->headers->get('Content-Security-Policy')], JSON_THROW_ON_ERROR));
        foreach (['login', 'register'] as $page) {
            $response = $this->get('/'.$page)->assertOk();
            $this->writeVisualFixture(storage_path('framework/testing/auth-page-photos/'.$page.'.html'), $response->getContent());
        }
    }

    public function test_each_page_uses_its_own_uploaded_photo_in_both_languages(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->post('/admin/auth-photos/login', ['photo' => $this->image()])->assertRedirect('/admin/auth-pages')->assertSessionHasNoErrors();
        $loginPath = SiteSetting::getValue('auth_photo_login')['path'];
        Storage::disk('local')->assertExists($loginPath);
        $loginUrl = route('auth.photo', ['page' => 'login', 'filename' => basename($loginPath)]);
        $this->get('/login')->assertOk()->assertSee($loginUrl);
        $this->get('/login?lang=en')->assertOk()->assertSee($loginUrl);
        $this->get('/register')->assertOk()->assertDontSee($loginUrl)->assertSee(asset('assets/hero-couple.webp'));
        $this->post('/admin/auth-photos/register', ['photo' => $this->image('register.jpg')])->assertRedirect()->assertSessionHasNoErrors();
        $registerPath = SiteSetting::getValue('auth_photo_register')['path'];
        $registerUrl = route('auth.photo', ['page' => 'register', 'filename' => basename($registerPath)]);
        $this->get('/register?lang=en')->assertOk()->assertSee($registerUrl)->assertDontSee($loginUrl);
        $this->get('/login')->assertOk()->assertSee($loginUrl)->assertDontSee($registerUrl);
        $this->get($loginUrl)->assertOk()->assertHeader('Content-Type', 'image/png')->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->get('/akun/foto/register/'.basename($loginPath))->assertNotFound();
        $this->assertDatabaseMissing('site_settings', ['key' => 'homepage_hero']);
    }

    public function test_replacement_and_reset_remove_only_the_replaced_pages_photo(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        foreach (['login', 'register'] as $page) {
            $this->post('/admin/auth-photos/'.$page, ['photo' => $this->image()])->assertRedirect();
        }
        $old = SiteSetting::getValue('auth_photo_login')['path'];
        $register = SiteSetting::getValue('auth_photo_register')['path'];
        $this->post('/admin/auth-photos/login', ['photo' => $this->image()])->assertRedirect();
        $new = SiteSetting::getValue('auth_photo_login')['path'];
        $this->assertNotSame($old, $new);
        Storage::disk('local')->assertMissing($old);
        $this->get(route('auth.photo', ['page' => 'login', 'filename' => basename($old)]))->assertNotFound();
        $this->delete('/admin/auth-photos/login')->assertRedirect('/admin/auth-pages');
        $this->assertSame([], SiteSetting::getValue('auth_photo_login'));
        Storage::disk('local')->assertMissing($new);
        Storage::disk('local')->assertExists($register);
        $this->get('/login')->assertOk()->assertSee(asset('assets/hero-couple.webp'));
        $this->delete('/admin/auth-photos/login')->assertRedirect();
        Storage::disk('local')->assertExists($register);
    }

    public function test_invalid_uploads_leave_the_existing_photo_untouched(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->post('/admin/auth-photos/login', ['photo' => $this->image()])->assertRedirect();
        $path = SiteSetting::getValue('auth_photo_login')['path'];
        foreach ([
            UploadedFile::fake()->createWithContent('unsafe.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
            UploadedFile::fake()->createWithContent('fake.jpg', '<?php echo "unsafe";'),
            $this->image()->size(2049),
            $this->oversizedDimensions(),
            null,
        ] as $image) {
            $this->from('/admin/auth-pages')->post('/admin/auth-photos/login', ['photo' => $image])
                ->assertRedirect('/admin/auth-pages')->assertSessionHasErrorsIn('login', 'photo');
            $this->assertSame($path, SiteSetting::getValue('auth_photo_login')['path']);
            Storage::disk('local')->assertExists($path);
            $this->assertCount(1, Storage::disk('local')->allFiles());
        }
        $this->withCookie(config('session.cookie'), session()->getId())->get('/admin/auth-pages')->assertOk()
            ->assertSee('id="login-photo-error"', false)->assertDontSee('id="register-photo-error"', false);
    }

    public function test_guests_customers_and_unverified_admins_cannot_change_photos(): void
    {
        Storage::fake('local');
        foreach (['guest', 'customer', 'unverified-admin'] as $identity) {
            if ($identity === 'customer') {
                $this->actingAs(User::factory()->create(), 'web');
            } elseif ($identity === 'unverified-admin') {
                Auth::guard('admin')->login(User::factory()->unverified()->create(['is_admin' => true]));
            }
            $this->post('/admin/auth-photos/login', ['photo' => $this->image()])->assertRedirect('/admin/login');
            $this->delete('/admin/auth-photos/register')->assertRedirect('/admin/login');
        }
        $this->assertDatabaseCount('site_settings', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_private_paths_and_unsupported_pages_are_never_served_or_deleted(): void
    {
        Storage::fake('local');
        $private = 'invitations/'.str_repeat('a', 40).'.png';
        Storage::disk('local')->put($private, 'Private customer photo');
        SiteSetting::create(['key' => 'auth_photo_login', 'value' => ['path' => $private]]);
        $this->get('/login')->assertOk()->assertSee(asset('assets/hero-couple.webp'));
        $this->get('/akun/foto/login/'.basename($private))->assertNotFound();
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->delete('/admin/auth-photos/login')->assertRedirect();
        $this->post('/admin/auth-photos/admin', ['photo' => $this->image()])->assertNotFound();
        Storage::disk('local')->assertExists($private);
        $this->assertDatabaseMissing('site_settings', ['key' => 'auth_photo_admin']);
    }

    public function test_failed_database_updates_keep_the_old_photo_and_remove_the_new_upload(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->post('/admin/auth-photos/login', ['photo' => $this->image()])->assertRedirect();
        $old = SiteSetting::getValue('auth_photo_login')['path'];
        SiteSetting::updating(function (SiteSetting $setting): void {
            if ($setting->key === 'auth_photo_login') {
                throw new \RuntimeException('Simulated settings failure');
            }
        });
        $this->post('/admin/auth-photos/login', ['photo' => $this->image()])->assertServerError();
        $this->assertSame($old, SiteSetting::getValue('auth_photo_login')['path']);
        Storage::disk('local')->assertExists($old);
        $this->assertCount(1, Storage::disk('local')->allFiles());
        $this->delete('/admin/auth-photos/login')->assertServerError();
        Storage::disk('local')->assertExists($old);
    }

    public function test_the_public_photo_never_contains_trailing_private_metadata(): void
    {
        Storage::fake('local');
        $image = $this->image();
        $upload = UploadedFile::fake()->createWithContent('photo.png', $image->getContent().'PRIVATE-PHOTO-METADATA');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/auth-photos/login', ['photo' => $upload])->assertRedirect();
        $path = SiteSetting::getValue('auth_photo_login')['path'];
        $this->assertStringNotContainsString('PRIVATE-PHOTO-METADATA', Storage::disk('local')->get($path));
        $this->get(route('auth.photo', ['page' => 'login', 'filename' => basename($path)]))->assertOk()->assertDontSee('PRIVATE-PHOTO-METADATA');
    }

    public function test_missing_files_fall_back_without_exposing_an_old_public_url(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->post('/admin/auth-photos/register', ['photo' => $this->image()])->assertRedirect();
        $path = SiteSetting::getValue('auth_photo_register')['path'];
        Storage::disk('local')->delete($path);
        $this->get('/register')->assertOk()->assertSee(asset('assets/hero-couple.webp'));
        $this->get(route('auth.photo', ['page' => 'register', 'filename' => basename($path)]))->assertNotFound();
    }

    public function test_upload_and_reset_require_csrf_even_for_an_admin(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->app->instance('env', 'local');
        try {
            $this->post('/admin/auth-photos/login', ['photo' => $this->image()])->assertStatus(419);
            $this->delete('/admin/auth-photos/register')->assertStatus(419);
        } finally {
            $this->app->instance('env', 'testing');
        }
        $this->assertDatabaseCount('site_settings', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_a_truncated_photo_returns_a_field_error_without_replacing_the_current_photo(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $this->post('/admin/auth-photos/login', ['photo' => $this->image()])->assertRedirect();
        $old = SiteSetting::getValue('auth_photo_login')['path'];
        $broken = UploadedFile::fake()->createWithContent('broken.png', substr($this->image()->getContent(), 0, -12));
        $this->from('/admin/auth-pages')->post('/admin/auth-photos/login', ['photo' => $broken])
            ->assertRedirect('/admin/auth-pages')->assertSessionHasErrorsIn('login', 'photo');
        $this->assertSame($old, SiteSetting::getValue('auth_photo_login')['path']);
        Storage::disk('local')->assertExists($old);
        $this->assertCount(1, Storage::disk('local')->allFiles());
    }
}
