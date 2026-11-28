<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\MasterTemplatePackage;
use App\Services\TemplateDeletionRegistry;
use App\Services\TemplatePackage;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;
use ZipArchive;

class MasterTemplateImportTest extends TestCase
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

    /** @param array<string, string|null> $changes */
    private function archive(array $changes = []): UploadedFile
    {
        $path = app(MasterTemplatePackage::class)->example('minimalis-burgundy');
        $this->archives[] = $path;
        $zip = new ZipArchive;
        $zip->open($path);
        foreach ($changes as $name => $value) {
            if ($value === null) {
                $zip->deleteName($name);
            } else {
                $zip->addFromString($name, $value);
            }
        }
        $zip->close();

        return new UploadedFile($path, 'master-baru.zip', null, null, true);
    }

    public function test_admin_downloads_a_ready_master_example_and_imports_it_as_a_hidden_design(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $response = $this->get('/admin/themes/example?format=master&theme=minimalis-burgundy')->assertOk()->assertDownload('rimba-master-minimalis-burgundy.zip');
        $this->archives[] = $response->baseResponse->getFile()->getPathname();

        $this->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertRedirect()->assertSessionHasNoErrors();

        $theme = Theme::firstOrFail();
        $this->assertFalse($theme->is_active);
        $this->assertSame('master', $theme->template_package['source']);
        $this->assertSame('minimalis-burgundy', $theme->template_package['theme_id']);
        $this->assertTrue($theme->isWorkspace());
        $this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->assertSee('rimba-renderer-config');
        $this->get('/preview/'.$theme->slug)->assertNotFound();
        $this->get($theme->coverUrl())->assertOk();
    }

    public function test_customer_preview_uses_saved_details_and_purchased_limits_for_an_imported_master(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertRedirect()->assertSessionHasNoErrors();
        $theme = Theme::firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create();

        $response = $this->actingAs($invitation->user, 'web')->get('/invitations/'.$invitation->id.'/preview')->assertOk()->assertSee('rimba-renderer-config');

        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $settings = json_decode($document->getElementById('rimba-renderer-config')->textContent, true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame('Sari', $settings['config']['couple']['bride']['name']);
        $this->assertFalse($settings['config']['entitlements']['story']);
        $this->assertSame('private', $settings['mode']);
        $this->assertNull($settings['rsvpEndpoint']);
        $renderer = $this->get($settings['url'])->assertOk()->assertSee(route('templates.asset', [$theme, 'renderer.js']));
        $this->assertStringContainsString('https://fonts.googleapis.com', $renderer->headers->get('Content-Security-Policy'));
        $this->get(route('templates.asset', [$theme, 'renderer.js']))->assertOk()->assertHeader('Content-Type', 'text/javascript; charset=UTF-8');
        $this->get(route('templates.asset', [$theme, 'invitation.config.json']))->assertNotFound();
    }

    #[TestWith(['renderer.js'])]
    #[TestWith(['renderer.css'])]
    public function test_missing_build_files_receive_an_actionable_error_and_do_not_create_a_design(string $filename): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->post('/admin/themes/import', ['template_zip' => $this->archive([$filename => null])])
            ->assertSessionHasErrors('template_zip');

        $this->assertStringContainsString($filename, session('errors')->first('template_zip'));
        $this->assertDatabaseCount('themes', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    #[TestWith(['renderer.js', 'alert(document.cookie);'])]
    #[TestWith(['public/evil.php', '<?php echo "unsafe";'])]
    #[TestWith(['../outside.txt', 'unsafe'])]
    public function test_unapproved_executables_and_unsafe_archive_paths_are_rejected(string $filename, string $contents): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->post('/admin/themes/import', ['template_zip' => $this->archive([$filename => $contents])])->assertSessionHasErrors('template_zip');

        $this->assertDatabaseCount('themes', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_master_upload_page_uses_current_master_names_and_the_ready_zip_contract(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/themes/create?source=zip')->assertOk()
            ->assertSee('Upload Master ZIP')->assertSee('Minimalis Burgundy')->assertSee('template.manifest.json')->assertSee('renderer.js')->assertSee('invitation.config.json');
    }

    public function test_customer_sessions_cannot_download_master_packages(): void
    {
        $this->actingAs(User::factory()->create(), 'web')->get('/admin/themes/example?format=master&theme=minimalis-burgundy')->assertRedirect('/admin/login');
    }

    #[TestWith(['minimalis-burgundy'])]
    #[TestWith(['modern-editorial-slideshow'])]
    #[TestWith(['roseraie-scroll'])]
    #[TestWith(['lentera-xi-scroll'])]
    #[TestWith(['sage-amour-scroll'])]
    #[TestWith(['olive-vow-scroll'])]
    #[TestWith(['ivory-bloom-scroll'])]
    #[TestWith(['warm-narrative'])]
    #[TestWith(['soft-bloom'])]
    #[TestWith(['prada-melati'])]
    #[TestWith(['insang-kencana'])]
    #[TestWith(['noir-vow'])]
    #[TestWith(['pavilion-romance'])]
    #[TestWith(['twilight-castle'])]
    public function test_each_registered_master_exports_an_importable_package_with_local_assets(string $key): void
    {
        $path = app(MasterTemplatePackage::class)->example($key);
        $this->archives[] = $path;
        $this->assertLessThanOrEqual(10485760, filesize($path), 'Contoh harus memenuhi batas upload dashboard.');
        $prepared = app(TemplatePackage::class)->prepare(new UploadedFile($path, 'master.zip', null, null, true));
        $this->assertSame($key, $prepared['manifest']['theme_id']);
        $this->assertArrayHasKey('renderer.js', $prepared['files']);
        $this->assertArrayNotHasKey('package.json', $prepared['files']);
    }

    public function test_custom_configuration_and_assets_are_used_without_copying_demo_details_to_customers(): void
    {
        Storage::fake('local');
        $config = app(WorkspaceThemeCatalog::class)->definition('minimalis-burgundy')['sample'];
        $config['theme']['colors']['accent'] = '#123456';
        $config['greeting']['heading'] = 'Salam dari master baru';
        $config['couple']['bride']['name'] = 'Nama Contoh Master';
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/import', [
            'template_zip' => $this->archive(['invitation.config.json' => json_encode($config, JSON_THROW_ON_ERROR)]),
        ])->assertSessionHasNoErrors();
        $theme = Theme::firstOrFail();
        $definition = app(WorkspaceThemeCatalog::class)->presentation($theme);
        $this->assertStringStartsWith(route('templates.asset', [$theme, 'public/images']), $definition['sample']['couple']['bride']['photo']);
        $this->get(route('templates.asset', [$theme, 'renderer.css']))->assertOk()->assertSee('--accent:#123456', false);
        $this->get(route('templates.asset', [$theme, 'public/images/demo-couple.webp']))->assertOk()->assertHeader('Content-Type', 'image/webp');
        $invitation = Invitation::factory()->for($theme)->create();
        $this->actingAs($invitation->user, 'web')->get('/invitations/'.$invitation->id.'/preview')
            ->assertOk()->assertSee('Salam dari master baru')->assertDontSee('Nama Contoh Master');
    }

    public function test_missing_runtime_assets_are_reported_before_any_files_are_stored(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/import', [
            'template_zip' => $this->archive(['public/images/demo-couple.webp' => null]),
        ])->assertSessionHasErrors('template_zip');
        $this->assertStringContainsString('public/images/demo-couple.webp', session('errors')->first('template_zip'));
        $this->assertDatabaseCount('themes', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    #[TestWith(['null'])]
    #[TestWith(['{"theme":[]}'])]
    public function test_invalid_configuration_is_rejected_before_preview(string $json): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/import', [
            'template_zip' => $this->archive(['invitation.config.json' => $json]),
        ])->assertSessionHasErrors('template_zip');
        $this->assertDatabaseCount('themes', 0);
    }

    public function test_a_single_wrapper_folder_is_accepted(): void
    {
        $upload = $this->archive();
        $zip = new ZipArchive;
        $zip->open($upload->getRealPath());
        $names = [];
        for ($index = 0; $index < $zip->numFiles; $index++) {
            $names[] = $zip->getNameIndex($index);
        }
        foreach ($names as $name) {
            $zip->renameName($name, 'master-baru/'.$name);
        }
        $zip->close();
        $this->assertSame('master', app(TemplatePackage::class)->prepare($upload)['manifest']['source']);
    }

    public function test_deleting_an_imported_variant_does_not_remove_or_tombstone_the_native_master(): void
    {
        Storage::fake('local');
        $catalog = app(WorkspaceThemeCatalog::class);
        $catalog->synchronize(['minimalis-burgundy']);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/import', ['template_zip' => $this->archive()])->assertSessionHasNoErrors();
        $variant = Theme::where('slug', 'minimalis-burgundy-baru')->firstOrFail();
        $directory = $variant->template_package['directory'];
        $this->delete('/admin/themes/'.$variant->id)->assertSessionHasNoErrors();
        $catalog->synchronize(['minimalis-burgundy']);
        $this->assertModelMissing($variant);
        $this->assertDatabaseHas('themes', ['slug' => 'minimalis-burgundy']);
        Storage::disk('local')->assertDirectoryEmpty($directory);
        $this->assertArrayNotHasKey('workspace:minimalis-burgundy', app(TemplateDeletionRegistry::class)->all());
    }
}
