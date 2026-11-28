<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use ZipArchive;

class WordPressTemplateImportTest extends TestCase
{
    use RefreshDatabase;

    /** @var list<string> */
    private array $archives = [];

    protected function tearDown(): void
    {
        foreach ($this->archives as $path) {
            File::delete($path);
        }
        parent::tearDown();
    }

    /** @param array<string, string> $changes */
    private function archive(array $changes = []): UploadedFile
    {
        $files = array_replace([
            'template.json' => json_encode(['format' => 'rimba-wordpress-export', 'version' => 1, 'name' => 'Kisah WordPress', 'slug' => 'kisah-wordpress', 'category' => 'Minimalis', 'design' => 'minimal', 'entry' => 'index.html', 'styles' => ['wp-content/themes/kisah/style.css'], 'thumbnail' => 'wp-content/uploads/cover.png']),
            'index.html' => '<!DOCTYPE html><html><head><link rel="stylesheet" href="wp-content/themes/kisah/style.css"></head><body class="wp-site"><main class="wp-block-group"><h1><span data-rimba-field="bride">Nama Wanita</span> &amp; <span data-rimba-field="groom">Nama Pria</span></h1><p data-rimba-field="guest">Nama Tamu</p><img src="https://source.test/wp-content/uploads/cover.png?ver=1" alt="Sampul" decoding="async" srcset="unused.png 400w"><a data-rimba-open href="#old">Buka Undangan</a></main></body></html>',
            'wp-content/themes/kisah/style.css' => 'body.wp-site { color: #23472b; } .wp-block-group {background-image: url("../../uploads/cover.png"); padding: 24px;} @media (max-width:600px){.wp-block-group{padding:16px;}}',
            'wp-content/uploads/cover.png' => base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='),
        ], $changes);
        $path = tempnam(storage_path('framework/testing'), 'rimba-wp-');
        $this->archives[] = $path;
        $zip = new ZipArchive;
        $zip->open($path, ZipArchive::OVERWRITE);
        foreach ($files as $name => $bytes) {
            $zip->addFromString($name, $bytes);
        }
        $zip->close();

        return new UploadedFile($path, 'wordpress-export.zip', null, null, true);
    }

    public function test_admin_imports_a_static_wordpress_export_with_local_assets_and_customer_bindings(): void
    {
        Storage::fake('local');
        Http::preventStrayRequests();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertRedirect()->assertSessionHasNoErrors();
        $theme = Theme::firstOrFail();
        $this->assertFalse($theme->is_active);
        $this->assertSame('wordpress', $theme->template_package['source']);
        $this->get($theme->coverUrl())->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->invitationDocument('/admin/themes/'.$theme->id.'/preview')->assertOk()->assertSee('Sari')->assertSee('Liber')
            ->assertSee('wordpress-cover')->assertDontSee('data-rimba-field', false)->assertDontSee('https://source.test', false);
        $this->get(route('templates.asset', [$theme, 'style.css']))->assertOk()
            ->assertSee('.imported-template .wordpress-cover.wp-site', false)->assertDontSee('../../uploads', false);
        Http::assertNothingSent();
        $theme->update(['is_active' => true]);
        $invitation = Invitation::factory()->create(['theme_id' => $theme->id, 'published_at' => now()]);
        $this->actingAs($invitation->user, 'web')->put('/invitations/'.$invitation->id, ['bride' => 'Nadia', 'groom' => 'Raka', 'title' => 'Hari Kami'])
            ->assertRedirect()->assertSessionHasNoErrors();
        $this->invitationDocument('/u/'.$invitation->slug.'?to=Amel')->assertOk()->assertSee('Nadia')->assertSee('Raka')->assertSee('Amel');
        $details = $invitation->fresh()->details;
        $details['bride'] = '<script>alert(1)</script>';
        $invitation->update(['details' => $details]);
        $this->invitationDocument('/u/'.$invitation->slug)->assertOk()->assertDontSee('<script>alert(1)</script>', false)->assertSee('&lt;script&gt;', false);
        $this->assertSame('Kenangan', $invitation->order->plan_snapshot['name']);
    }

    public function test_executable_or_remote_dependencies_and_missing_bindings_are_rejected_without_storage(): void
    {
        Storage::fake('local');
        Http::preventStrayRequests();
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        foreach ([
            ['wp-content/themes/kisah/functions.php' => '<?php file_put_contents("pwned.txt", "bad");'],
            ['index.html' => '<html><body><script>alert(1)</script></body></html>'],
            ['index.html' => '<html><body><h1>Nama Tetap</h1></body></html>'],
            ['wp-content/themes/kisah/style.css' => '.x{background:url(http://127.0.0.1/private.png)}'],
            ['index.html' => '<html><body><img src="/wp-content/uploads/missing.png"></body></html>'],
            ['wp-content/uploads/cover.png' => '<?php echo "bad";'],
            ['index.html' => '<html><body><h1>[[bride]] [[groom]]</h1><p>[[guest]]</p><img src="wp-content/uploads/cover.png" onerror="alert(1)"><a data-rimba-open href="#old">Open</a></body></html>'],
        ] as $changes) {
            $this->post('/admin/themes/import', ['template_zip' => $this->archive($changes)])->assertSessionHasErrors('template_zip');
        }
        $this->assertSame([], Storage::disk('local')->allFiles());
        $this->assertDatabaseCount('themes', 0);
        Http::assertNothingSent();
    }

    public function test_inline_styles_are_moved_to_validated_css_and_wordpress_body_rules_keep_their_scope(): void
    {
        Storage::fake('local');
        $html = '<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body class="wp-site"><main style="color:#23472b"><h1>[[bride]] &amp; [[groom]]</h1><p>[[guest]]</p><a data-rimba-open href="#old">Buka Undangan</a></main></body></html>';
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->post('/admin/themes/import', ['template_zip' => $this->archive(['index.html' => $html, 'wp-content/themes/kisah/style.css' => "/* Theme Name: Kisah */\n  body.wp-site {color:#23472b;}"])])
            ->assertRedirect()->assertSessionHasNoErrors();
        $theme = Theme::firstOrFail();
        $this->invitationDocument('/admin/themes/'.$theme->id.'/preview')->assertOk()->assertDontSee('style="color:', false);
        $this->get(route('templates.asset', [$theme, 'style.css']))->assertOk()
            ->assertSee('.imported-template .wordpress-cover.wp-site', false)->assertSee('.imported-template .rimba-wp-inline-', false);
    }

    public function test_wordpress_exports_accept_one_enclosing_folder_and_utf8_bom_files(): void
    {
        Storage::fake('local');
        $upload = $this->archive();
        $zip = new ZipArchive;
        $zip->open($upload->getPathname());
        $zip->addFromString('template.json', "\xEF\xBB\xBF".$zip->getFromName('template.json'));
        $zip->addFromString('index.html', "\xEF\xBB\xBF".$zip->getFromName('index.html'));
        for ($index = $zip->numFiles - 1; $index >= 0; $index--) {
            $zip->renameIndex($index, 'ekspor/'.$zip->getNameIndex($index));
        }
        $zip->close();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->post('/admin/themes/import', ['template_zip' => $upload])->assertRedirect()->assertSessionHasNoErrors();
        $theme = Theme::firstOrFail();
        $this->invitationDocument('/admin/themes/'.$theme->id.'/preview')->assertOk()->assertSee('Sari');
    }

    public function test_raw_wordpress_sources_get_conversion_instructions_without_being_stored(): void
    {
        Storage::fake('local');
        $upload = $this->archive(['wp-content/themes/kisah/functions.php' => '<?php echo "not executed";']);
        $zip = new ZipArchive;
        $zip->open($upload->getPathname());
        $zip->deleteName('template.json');
        $zip->close();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->post('/admin/themes/import', ['template_zip' => $upload])->assertSessionHasErrors([
                'template_zip' => 'ZIP masih berupa sumber WordPress. Siapkan ekspor HTML statis beserta template.json sesuai Contoh WordPress sebelum mengimpor.',
            ]);
        $this->assertSame([], Storage::disk('local')->allFiles());
        $this->assertDatabaseCount('themes', 0);
    }

    public function test_only_admins_can_import_and_download_the_wordpress_starter(): void
    {
        $this->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertRedirect('/admin/login');
        $this->actingAs(User::factory()->create(), 'web')->get('/admin/themes/example?format=wordpress')->assertRedirect('/admin/login');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/themes/example?format=wordpress')
            ->assertOk()->assertDownload('rimba-wordpress-contoh.zip');
        $this->getJson('/admin/themes/example?format=../../.env')->assertUnprocessable()->assertJsonValidationErrors('format');
        $this->post('/admin/themes/import', ['template_zip' => new UploadedFile(resource_path('template-starter/wordpress-example.zip'), 'wordpress-example.zip', null, null, true)])
            ->assertRedirect()->assertSessionHasNoErrors();
    }
}
