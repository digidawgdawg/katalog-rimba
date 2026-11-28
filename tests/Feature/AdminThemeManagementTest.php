<?php

namespace Tests\Feature;

use App\Models\Theme;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Vite;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class AdminThemeManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        if (getenv('RIMBA_ADMIN_THEME_FIXTURES') === '1') {
            Vite::useHotFile(storage_path('framework/testing/admin-visual-no-dev.hot'));
        }
    }

    public function test_the_design_library_lists_the_saved_designs_for_admins(): void
    {
        $this->seed(CatalogSeeder::class);
        $response = $this->asAdmin(User::factory()->create(['is_admin' => true, 'name' => 'Admin Rimba']))
            ->get('/admin/themes')->assertOk()->assertSee(Theme::first()->name);
        $this->saveVisualFixture('library', $response);
        if (getenv('RIMBA_ADMIN_THEME_FIXTURES') === '1') {
            $this->saveVisualFixture('empty', $this->get('/admin/themes?q=Tidak%20ditemukan')->assertOk());
        }
    }

    public function test_design_search_and_filters_work_together_and_keep_hidden_designs_manageable(): void
    {
        $match = Theme::factory()->create(['name' => 'Senja Floral', 'category' => 'Floral', 'is_active' => false]);
        Theme::factory()->create(['name' => 'Senja Minimal', 'category' => 'Minimalis', 'is_active' => false]);
        Theme::factory()->create(['name' => 'Senja Aktif', 'category' => 'Floral', 'is_active' => true]);
        $response = $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->get('/admin/themes?q=Senja&category=Floral&visibility=hidden')->assertOk()
            ->assertViewHas('themes', fn ($themes): bool => $themes->total() === 1 && $themes->first()->id === $match->id)
            ->assertSee('Senja Floral')->assertDontSee('Senja Minimal')->assertDontSee('Senja Aktif');
        $this->saveVisualFixture('filtered', $response);
    }

    public function test_add_and_edit_have_focused_pages_and_inline_validation(): void
    {
        $theme = Theme::factory()->create(['name' => 'Desain Sari']);
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $response = $this->get('/admin/themes/create')->assertOk()->assertSee('Tambah Desain')
            ->assertSee('Upload ZIP')->assertSee('name="name"', false);
        $this->saveVisualFixture('create', $response);
        $response = $this->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertSee('Edit Desain')
            ->assertSee('value="Desain Sari"', false)->assertSee('Pratinjau');
        $this->saveVisualFixture('edit', $response);
        $response = $this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->assertSee('Kembali ke desain')->assertDontSee('Gunakan Desain Ini');
        $response = $this->get('/admin/themes/'.$theme->id.'/preview?embedded=1')->assertOk()->assertDontSee('aria-label="Navigasi preview"', false);
        $this->saveVisualFixture('preview', $response);
        $response = $this->get('/admin/themes/create?source=zip')->assertOk()
            ->assertSee('name="template_zip"', false)->assertSee('Unduh Contoh ZIP');
        $this->saveVisualFixture('import', $response);
    }

    public function test_only_admins_can_open_design_editors_and_preview_hidden_designs(): void
    {
        $theme = Theme::factory()->create(['is_active' => false]);
        $this->get('/admin/themes/create')->assertRedirect('/admin/login');
        $this->actingAs(User::factory()->create(), 'web')->get('/admin/themes/'.$theme->id.'/edit')->assertRedirect('/admin/login');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/themes/'.$theme->id.'/preview')->assertOk();
        $this->get('/preview/'.$theme->slug)->assertNotFound();
    }

    public function test_saving_a_design_returns_to_its_editor_and_retains_validation_input(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes', [
            'name' => 'Cerita Kita', 'slug' => 'cerita-kita', 'category' => 'Minimalis', 'design' => 'minimal',
        ])->assertRedirect('/admin/themes/1/edit')->assertSessionHasNoErrors();
        $theme = Theme::firstOrFail();
        $this->assertFalse($theme->is_active);
        $this->from('/admin/themes/'.$theme->id.'/edit')->put('/admin/themes/'.$theme->id, [
            '_editing_theme' => $theme->id, 'name' => 'Nama Baru', 'slug' => 'Invalid Slug', 'category' => 'Minimalis', 'design' => 'minimal',
        ])->assertRedirect('/admin/themes/'.$theme->id.'/edit')->assertSessionHasErrors('slug');
        $this->withCookie(config('session.cookie'), session()->getId())->get('/admin/themes/'.$theme->id.'/edit')
            ->assertOk()->assertSee('value="Nama Baru"', false)->assertSee('aria-invalid="true"', false);
        $this->assertSame('Cerita Kita', $theme->fresh()->name);
    }

    public function test_import_errors_stay_beside_the_file_field_without_displacing_admin_navigation(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->from('/admin/themes/create?source=zip')
            ->post('/admin/themes/import', ['name' => 'Kisah Kami', 'slug' => 'kisah-kami'])->assertSessionHasErrors(['template_zip' => 'Pilih file ZIP yang ingin diimpor.']);
        $message = session('errors')->first('template_zip');
        $response = $this->withCookie(config('session.cookie'), session()->getId())
            ->get('/admin/themes/create?source=zip')->assertOk()
            ->assertDontSee('notification-stack', false)->assertSee('value="Kisah Kami"', false)
            ->assertSee('template.json')->assertSee('Pilih File ZIP')->assertSee('Pilih kembali file');
        $this->assertSame(1, substr_count($response->getContent(), $message));
        $this->saveVisualFixture('import-error', $response);
    }

    public function test_editor_success_feedback_is_displayed_inside_its_working_area(): void
    {
        $theme = Theme::factory()->create();
        $message = 'Desain berhasil disimpan.';
        $response = $this->asAdmin(User::factory()->create(['is_admin' => true]))->withSession(['status' => $message])
            ->get('/admin/themes/'.$theme->id.'/edit')->assertOk()->assertDontSee('notification-stack', false);
        $this->assertSame(1, substr_count($response->getContent(), $message));
    }

    private function saveVisualFixture(string $name, TestResponse $response): void
    {
        if (getenv('RIMBA_ADMIN_THEME_FIXTURES') !== '1') {
            return;
        }
        $stage = getenv('RIMBA_ADMIN_THEME_STAGE') === 'before' ? 'before' : 'after';
        $this->writeVisualFixture(storage_path('screenshots/taste-admin-themes/'.$stage.'/'.$name.'.html'), $response->getContent());
    }
}
