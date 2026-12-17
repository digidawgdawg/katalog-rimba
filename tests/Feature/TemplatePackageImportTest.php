<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use ZipArchive;

class TemplatePackageImportTest extends TestCase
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
            'template.json' => json_encode(['format' => 'rimba-template', 'version' => 1, 'name' => 'Senja Bersama', 'slug' => 'senja-bersama', 'category' => 'Minimalis', 'design' => 'minimal', 'thumbnail' => 'assets/cover.png']),
            'cover.html' => '<section class="external-cover"><p>[[title]]</p><h1>[[bride]] &amp; [[groom]]</h1><p>[[date]]</p><strong>[[guest]]</strong><img src="[[asset:assets/cover.png]]" alt=""><a href="#invitation-content" data-open-invitation>[[open_label]]</a></section>',
            'style.css' => '.external-cover { padding: 40px; color: #23472b; } @media (max-width: 600px) { .external-cover { padding: 20px; } }',
            'assets/cover.png' => base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='),
        ], $changes);
        $path = tempnam(storage_path('framework/testing'), 'rimba-zip-');
        $this->archives[] = $path;
        $zip = new ZipArchive;
        $zip->open($path, ZipArchive::OVERWRITE);
        foreach ($files as $name => $contents) {
            $zip->addFromString($name, $contents);
        }
        $zip->close();

        return new UploadedFile($path, 'senja-bersama.zip', null, null, true);
    }

    private function admin(): User
    {
        return User::factory()->create(['is_admin' => true]);
    }

    public function test_admin_imports_a_hidden_design_and_can_preview_and_publish_it(): void
    {
        Storage::fake('local');
        $admin = $this->admin();
        $this->asAdmin($admin)->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertRedirect()->assertSessionHasNoErrors();
        $theme = Theme::firstOrFail();
        $this->assertSame('Senja Bersama', $theme->name);
        $this->assertFalse($theme->is_active);
        $this->assertTrue($theme->isImported());
        Storage::disk('local')->assertExists($theme->template_package['directory'].'/cover.html');
        $this->invitationDocument('/admin/themes/'.$theme->id.'/preview')->assertOk()->assertSee('external-cover')->assertDontSee('[[bride]]', false);
        $this->invitationDocument('/preview/'.$theme->slug)->assertNotFound();
        $this->put('/admin/themes/'.$theme->id, ['name' => $theme->name, 'slug' => $theme->slug, 'category' => $theme->category, 'design' => $theme->design, 'is_active' => 1])->assertRedirect();
        $this->invitationDocument('/preview/'.$theme->slug)->assertOk()->assertSee('external-cover')->assertSee(route('templates.asset', [$theme, 'style.css']));
        $this->get('/katalog')->assertOk()->assertSee(route('templates.asset', [$theme, 'assets/cover.png']));
    }

    public function test_the_downloadable_starter_is_a_compatible_editable_template(): void
    {
        Storage::fake('local');
        $this->asAdmin($this->admin())->get('/admin/themes/example')
            ->assertOk()->assertDownload('rimba-template-contoh.zip');
        $upload = new UploadedFile(resource_path('template-starter/example.zip'), 'example.zip', null, null, true);
        $this->post('/admin/themes/import', ['template_zip' => $upload])->assertRedirect()->assertSessionHasNoErrors();
        $theme = Theme::firstOrFail();
        $this->assertSame('Langkah Bersama', $theme->name);
        $this->invitationDocument('/admin/themes/'.$theme->id.'/preview')->assertOk()
            ->assertSee('external-cover-copy')->assertSee('Sari')->assertSee('Liber')->assertDontSee('[[guest]]', false)
            ->assertSee('src="'.route('templates.asset', [$theme, 'assets/couple.webp']).'"', false);
        $this->get(route('templates.asset', [$theme, 'style.css']))->assertOk()
            ->assertSee('.imported-template .external-cover', false)->assertSee('@media', false);
    }

    public function test_a_retired_wordpress_export_is_not_imported_or_offered_for_download(): void
    {
        Storage::fake('local');
        $this->asAdmin($this->admin())->getJson('/admin/themes/example?format=wordpress')
            ->assertUnprocessable()->assertJsonValidationErrors('format');
        $archive = $this->archive([
            'template.json' => json_encode([
                'format' => 'rimba-wordpress-export',
                'version' => 1,
                'name' => 'Senja Bersama',
                'slug' => 'senja-bersama',
                'category' => 'Minimalis',
                'design' => 'minimal',
                'entry' => 'cover.html',
                'styles' => ['style.css'],
                'thumbnail' => 'assets/cover.png',
            ]),
            'cover.html' => '<section><h1><span data-rimba-field="bride">Sari</span> &amp; <span data-rimba-field="groom">Liber</span></h1><p data-rimba-field="guest">Tamu</p><a data-rimba-open>Buka</a></section>',
        ]);

        $this->post('/admin/themes/import', ['template_zip' => $archive])
            ->assertSessionHasErrors('template_zip');
        $this->assertDatabaseCount('themes', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_duplicate_slugs_show_validation_and_can_be_overridden_before_import(): void
    {
        Storage::fake('local');
        Theme::factory()->create(['slug' => 'senja-bersama']);
        $this->asAdmin($this->admin())->post('/admin/themes/import', ['template_zip' => $this->archive()])
            ->assertSessionHasErrors('slug');
        $this->assertSame([], Storage::disk('local')->allFiles());
        $this->post('/admin/themes/import', [
            'template_zip' => $this->archive(), 'slug' => 'senja-bersama-baru', 'name' => 'Desain Baru',
            'category' => 'Floral', 'is_active' => 1, 'is_popular' => 1,
        ])->assertRedirect()->assertSessionHasNoErrors();
        $theme = Theme::where('slug', 'senja-bersama-baru')->firstOrFail();
        $this->assertSame('Desain Baru', $theme->name);
        $this->assertSame('Floral', $theme->category);
        $this->assertFalse($theme->is_active);
        $this->assertFalse($theme->is_popular);
    }

    public function test_archive_expansion_and_entry_limits_are_enforced_before_storage(): void
    {
        Storage::fake('local');
        $this->asAdmin($this->admin());
        $this->post('/admin/themes/import', ['template_zip' => $this->archive(['assets/large.png' => str_repeat('x', 2097153)])])
            ->assertSessionHasErrors('template_zip');
        $files = [];
        for ($index = 0; $index < 65; $index++) {
            $files['assets/file-'.$index.'.png'] = 'x';
        }
        $this->post('/admin/themes/import', ['template_zip' => $this->archive($files)])->assertSessionHasErrors('template_zip');
        $this->assertSame([], Storage::disk('local')->allFiles());
        $this->assertDatabaseCount('themes', 0);
    }

    public function test_imported_design_uses_customer_data_and_keeps_package_entitlements(): void
    {
        Storage::fake('local');
        $this->asAdmin($this->admin())->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertRedirect();
        $theme = Theme::firstOrFail();
        $theme->update(['is_active' => true]);
        $invitation = Invitation::factory()->create(['theme_id' => $theme->id]);
        $details = $invitation->details;
        $details['bride'] = '<script>alert(1)</script>';
        $invitation->update(['details' => $details, 'published_at' => now()]);
        $this->invitationDocument('/u/'.$invitation->slug.'?to=Nadia')->assertOk()->assertSee('external-cover')->assertSee('Nadia')->assertDontSee('<script>alert(1)</script>', false)->assertDontSee('[[bride]]', false);
        $theme->update(['is_active' => false]);
        $this->invitationDocument('/u/'.$invitation->slug)->assertOk();
        $this->get(route('templates.asset', [$theme, 'assets/cover.png']))->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->actingAs($invitation->user, 'web')->put('/invitations/'.$invitation->id, ['bride' => 'Nadia', 'groom' => 'Raka', 'title' => 'Hari Kami'])
            ->assertRedirect()->assertSessionHasNoErrors();
        $this->get('/dashboard')->assertOk()->assertSee(route('templates.asset', [$theme, 'assets/cover.png']));
        $this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->assertSee('Nadia')->assertSee('Raka')->assertSee('external-cover');
        $this->actingAs($invitation->user, 'web')->put('/invitations/'.$invitation->id, ['bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Hari Kami', 'story' => 'Not included'])->assertSessionHasErrors('story');
    }

    public function test_templates_never_expose_html_manifest_or_other_customer_files_as_assets(): void
    {
        Storage::fake('local');
        $this->asAdmin($this->admin())->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertRedirect();
        $theme = Theme::firstOrFail();
        $this->get(route('templates.asset', [$theme, 'cover.html']))->assertNotFound();
        $this->get(route('templates.asset', [$theme, 'template.json']))->assertNotFound();
        $this->get(route('templates.asset', [$theme, 'assets/not-in-package.png']))->assertNotFound();
        $css = $this->get(route('templates.asset', [$theme, 'style.css']))->assertOk()->assertHeader('Content-Type', 'text/css; charset=UTF-8');
        $css->assertSee('.imported-template .external-cover', false);
    }

    public function test_an_empty_guest_query_keeps_both_builtin_and_imported_previews_available(): void
    {
        Storage::fake('local');
        $builtin = Theme::factory()->create();
        $this->invitationDocument('/preview/'.$builtin->slug.'?to=')->assertOk();
        $this->asAdmin($this->admin())->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertRedirect();
        $theme = Theme::where('slug', 'senja-bersama')->firstOrFail();
        $theme->update(['is_active' => true]);
        $this->invitationDocument('/preview/'.$theme->slug.'?to=')->assertOk()->assertSee('Tamu Undangan');
        $invitation = Invitation::factory()->create(['theme_id' => $theme->id, 'published_at' => now()]);
        $this->invitationDocument('/u/'.$invitation->slug.'?to=')->assertOk()->assertSee('Tamu Undangan');
    }

    public function test_customers_and_guests_cannot_import_or_download_admin_examples(): void
    {
        Storage::fake('local');
        $this->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertRedirect('/admin/login');
        $this->actingAs(User::factory()->create(), 'web')->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertRedirect('/admin/login');
        $this->get('/admin/themes/example')->assertRedirect('/admin/login');
        $this->assertDatabaseCount('themes', 0);
    }

    public function test_unsafe_archive_paths_and_executable_files_are_rejected_without_writes(): void
    {
        Storage::fake('local');
        $this->asAdmin($this->admin());
        foreach (['../outside.php', '/absolute.php', 'assets/payload.php', 'assets/payload.js', 'assets/payload.svg', 'assets\\backslash.png'] as $path) {
            $this->post('/admin/themes/import', ['template_zip' => $this->archive([$path => '<?php echo 1;'])])->assertSessionHasErrors('template_zip');
        }
        $this->assertDatabaseCount('themes', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_scripts_events_external_assets_and_blade_are_rejected(): void
    {
        Storage::fake('local');
        $this->asAdmin($this->admin());
        $cover = '<h1>[[bride]] &amp; [[groom]]</h1><p>[[guest]]</p><a href="#invitation-content">Open</a>';
        foreach ([
            ['cover.html' => $cover.'<script>alert(1)</script>'],
            ['cover.html' => $cover.'<img src="[[asset:assets/cover.png]]" onerror="alert(1)">'],
            ['cover.html' => $cover.'{!! file_get_contents(".env") !!}'],
            ['cover.html' => $cover.'<iframe src="https://attacker.test"></iframe>'],
            ['style.css' => '@import "https://attacker.test/style.css";'],
            ['style.css' => '.x{background:url(https://attacker.test/image.png)}'],
            ['style.css' => '.x{background:u\\72l(https://attacker.test/image.png)}'],
        ] as $change) {
            $this->post('/admin/themes/import', ['template_zip' => $this->archive($change)])->assertSessionHasErrors('template_zip');
        }
        $this->assertDatabaseCount('themes', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_invalid_manifest_and_missing_customer_placeholders_are_rejected(): void
    {
        Storage::fake('local');
        $this->asAdmin($this->admin());
        foreach ([['template.json' => '{invalid'], ['template.json' => '{"format":"unknown","version":1}'], ['cover.html' => '<h1>Hardcoded couple</h1>']] as $change) {
            $this->post('/admin/themes/import', ['template_zip' => $this->archive($change)])->assertSessionHasErrors('template_zip');
        }
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_a_single_enclosing_folder_is_supported(): void
    {
        Storage::fake('local');
        $upload = $this->archive();
        $zip = new ZipArchive;
        $zip->open($upload->getPathname());
        for ($index = $zip->numFiles - 1; $index >= 0; $index--) {
            $zip->renameIndex($index, 'senja-bersama/'.$zip->getNameIndex($index));
        }
        $zip->close();
        $this->asAdmin($this->admin())->post('/admin/themes/import', ['template_zip' => $upload])
            ->assertRedirect()->assertSessionHasNoErrors();
        $theme = Theme::firstOrFail();
        Storage::disk('local')->assertExists($theme->template_package['directory'].'/cover.html');
        $this->invitationDocument('/admin/themes/'.$theme->id.'/preview')->assertOk()->assertSee('external-cover');
    }

    public function test_symbolic_link_entries_are_rejected(): void
    {
        Storage::fake('local');
        $upload = $this->archive();
        $zip = new ZipArchive;
        $zip->open($upload->getPathname());
        $zip->setExternalAttributesName('assets/cover.png', ZipArchive::OPSYS_UNIX, 0120777 << 16);
        $zip->close();
        $this->asAdmin($this->admin())->post('/admin/themes/import', ['template_zip' => $upload])
            ->assertSessionHasErrors('template_zip');
        $this->assertSame([], Storage::disk('local')->allFiles());
        $this->assertDatabaseCount('themes', 0);
    }

    public function test_import_errors_distinguish_missing_files_from_oversized_template_files(): void
    {
        Storage::fake('local');
        $upload = $this->archive();
        $zip = new ZipArchive;
        $zip->open($upload->getPathname());
        $zip->deleteName('cover.html');
        $zip->close();
        $this->asAdmin($this->admin())->post('/admin/themes/import', ['template_zip' => $upload])
            ->assertSessionHasErrors(['template_zip' => 'File wajib belum ditemukan: cover.html. Gunakan Contoh ZIP dan pertahankan struktur filenya.']);
        $this->post('/admin/themes/import', ['template_zip' => $this->archive(['style.css' => str_repeat(' ', 65537)])])
            ->assertSessionHasErrors(['template_zip' => 'style.css melebihi 64 KB. Kurangi ukuran file, lalu unggah kembali.']);
        $this->assertDatabaseCount('themes', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_a_database_failure_cleans_up_the_new_package(): void
    {
        Storage::fake('local');
        $this->asAdmin($this->admin());
        Theme::creating(function (): void {
            throw new \RuntimeException('Simulated theme save failure');
        });
        try {
            $this->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertServerError();
        } finally {
            Theme::flushEventListeners();
        }
        $this->assertSame([], Storage::disk('local')->allFiles());
    }
}
