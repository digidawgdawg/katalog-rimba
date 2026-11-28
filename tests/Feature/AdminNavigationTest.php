<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\Theme;
use App\Models\User;
use App\Services\WorkspaceThemeCatalog;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Vite;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class AdminNavigationTest extends TestCase
{
    use RefreshDatabase;

    public function test_overview_does_not_stack_management_forms(): void
    {
        $this->seed(CatalogSeeder::class);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin')
            ->assertOk()->assertSee('Ringkasan')->assertDontSee('name="price"', false)->assertDontSee('content[hero_title]', false);
    }

    public function test_each_menu_renders_only_its_own_section(): void
    {
        $this->seed(CatalogSeeder::class);
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $sections = ['orders', 'plans', 'themes', 'music', 'content', 'contacts', 'customers'];
        foreach ($sections as $section) {
            $response = $this->get('/admin/'.$section)->assertOk()->assertSee('id="'.$section.'"', false);
            foreach (array_diff($sections, [$section]) as $other) {
                $response->assertDontSee('id="'.$other.'"', false);
            }
        }
    }

    public function test_unknown_admin_section_returns_not_found_and_customers_cannot_access_pages(): void
    {
        $this->get('/admin/not-a-section')->assertNotFound();
        $this->actingAs(User::factory()->create(), 'web')->get('/admin/plans')->assertRedirect('/admin/login');
    }

    public function test_theme_pagination_stays_on_theme_management(): void
    {
        Theme::factory()->count(9)->create();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->get('/admin/themes')->assertOk()->assertSee('/admin/themes?page=2', false);
        $this->get('/admin/themes?page=2')->assertOk()->assertViewHas('themes', fn ($themes) => $themes->count() === 1);
    }

    public function test_leaving_a_design_editor_returns_to_its_original_page_and_filters_even_after_saving(): void
    {
        if (getenv('RIMBA_ADMIN_RETURN_FIXTURES') === '1') {
            Vite::useHotFile(storage_path('framework/testing/admin-return-no-dev.hot'));
        }
        Storage::fake('local');
        $designs = Theme::factory()->count(25)->create(['name' => 'Senja Floral', 'category' => 'Floral', 'is_active' => false]);
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $listPath = '/admin/themes?q=Senja&category=Floral&visibility=hidden&page=3';
        $listing = $this->get($listPath)->assertOk()->assertDontSee('aria-label="Halaman pertama"', false)->assertDontSee('aria-label="Halaman terakhir"', false);
        $document = new \DOMDocument;
        $document->loadHTML($listing->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $editUrl = (new \DOMXPath($document))->query('//article//h2/a')->item(0)->getAttribute('href');
        $theme = $designs[16];
        $this->assertSame(route('admin.themes.edit', ['theme' => $theme, 'return_to' => $listPath]), $editUrl);
        $editor = $this->get($editUrl)->assertOk()->assertViewHas('themeReturnUrl', $listPath);
        $assertExitLinks = function (string $html) use ($listPath): void {
            $document = new \DOMDocument;
            $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
            $xpath = new \DOMXPath($document);
            foreach (['//a[contains(@class,"theme-back-link")]', '//div[contains(@class,"theme-form-actions")]/a', '//nav[@aria-label="Navigasi admin"]//a[normalize-space()="Desain undangan"]'] as $query) {
                $this->assertSame($listPath, $xpath->query($query)->item(0)->getAttribute('href'));
            }
            foreach ($xpath->query('//div[contains(@class,"admin-workspace")]//form[@method="POST"]') as $form) {
                $this->assertSame($listPath, $xpath->query('.//input[@name="return_to"]', $form)->item(0)?->getAttribute('value'));
            }
        };
        $assertExitLinks($editor->getContent());
        $this->get(route('admin.themes.edit', ['theme' => $theme, 'return_to' => '/admin/themes?page=2']))->assertOk()->assertViewHas('themeReturnUrl', '/admin/themes?page=2');
        $this->get($editUrl)->assertOk()->assertViewHas('themeReturnUrl', $listPath);
        $data = ['name' => 'Senja Floral Disimpan', 'slug' => $theme->slug, 'category' => $theme->category, 'design' => $theme->design, 'return_to' => $listPath];
        $this->put('/admin/themes/'.$theme->id, $data)->assertRedirect($editUrl)->assertSessionHasNoErrors();
        $saved = $this->get($editUrl)->assertOk()->assertViewHas('themeReturnUrl', $listPath);
        $assertExitLinks($saved->getContent());
        $thumbnail = UploadedFile::fake()->createWithContent('preview.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='));
        $this->post('/admin/themes/'.$theme->id.'/thumbnail', ['thumbnail' => $thumbnail, 'return_to' => $listPath])->assertRedirect($editUrl)->assertSessionHasNoErrors();
        $this->from($editUrl)->put('/admin/themes/'.$theme->id, array_replace($data, ['slug' => 'Slug Salah']))->assertRedirect($editUrl)->assertSessionHasErrors('slug');
        $this->delete('/admin/themes/'.$theme->id.'/thumbnail', ['return_to' => $listPath])->assertRedirect($editUrl);
        $this->patch('/admin/themes/'.$theme->id.'/thumbnail', ['return_to' => $listPath])->assertRedirect($editUrl);
        if (getenv('RIMBA_ADMIN_RETURN_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('framework/testing/admin-return'));
            File::put(storage_path('framework/testing/admin-return/pages.json'), json_encode([
                'listPath' => $listPath, 'listing' => $listing->getContent(), 'editUrl' => $editUrl, 'editor' => $editor->getContent(), 'saved' => $saved->getContent(),
            ], JSON_THROW_ON_ERROR));
        }
        $this->delete('/admin/themes/'.$theme->id, ['return_to' => $listPath])->assertRedirect($listPath);
        $this->get($listPath)->assertOk()->assertViewHas('themes', fn ($themes): bool => $themes->currentPage() === 3);
    }

    #[TestWith(['https://example.test/admin/themes?page=3'])]
    #[TestWith(['//example.test/admin/themes?page=3'])]
    #[TestWith(['/admin/orders?page=3'])]
    #[TestWith(['/admin/themes?category[]=Floral&visibility=invalid&page=-2&q[]=x&extra=1'])]
    #[TestWith([['unexpected' => 'value']])]
    public function test_editor_return_targets_are_limited_to_valid_design_list_locations(mixed $target): void
    {
        $theme = Theme::factory()->create();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->get(route('admin.themes.edit', ['theme' => $theme, 'return_to' => $target]))->assertOk()
            ->assertViewHas('themeReturnUrl', '/admin/themes');
    }

    #[TestWith([null])]
    #[TestWith(['roseraie-scroll'])]
    public function test_admin_preview_keeps_the_same_return_context_when_entering_the_editor(?string $key): void
    {
        $attributes = [];
        if ($key) {
            $definition = app(WorkspaceThemeCatalog::class)->definition($key);
            $attributes = ['name' => $definition['name'], 'slug' => $key, 'category' => $definition['category'], 'design' => $definition['design'], 'template_package' => ['source' => 'digitalrimba', 'theme_id' => $key, 'version' => 1]];
        }
        $theme = Theme::factory()->create($attributes);
        $returnUrl = '/admin/themes?page=3';
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        foreach ([[], ['_rimba_reader' => 1]] as $reader) {
            $response = $this->get(route('admin.themes.preview', ['theme' => $theme, 'return_to' => $returnUrl, ...$reader]))->assertOk();
            $document = new \DOMDocument;
            $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
            $links = (new \DOMXPath($document))->query('//nav[@aria-label="Navigasi preview"]/a');
            if (! $key && $reader !== []) {
                $this->assertCount(0, $links, 'The embedded reader keeps navigation on its parent frame.');

                continue;
            }
            $this->assertSame($returnUrl, $links->item(0)?->getAttribute('href'));
            $this->assertSame(route('admin.themes.edit', ['theme' => $theme, 'return_to' => $returnUrl]), $links->item(1)?->getAttribute('href'));
        }
    }

    public function test_customers_are_paginated_and_do_not_include_admin_accounts(): void
    {
        User::factory()->count(21)->create();
        $admin = User::factory()->create(['is_admin' => true, 'name' => 'Pemilik Rimba']);
        $this->asAdmin($admin)->get('/admin/customers?page=2')->assertOk()
            ->assertViewHas('customers', fn ($customers) => $customers->total() === 21 && $customers->count() === 1);
    }

    public function test_saving_plan_returns_to_its_management_page(): void
    {
        $plan = Plan::factory()->create();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->from('/admin/plans')->put('/admin/plans/'.$plan->id, ['name' => 'Kenangan', 'price' => 175000, 'duration_years' => 1, 'features_text' => 'RSVP', 'photos' => 15, 'is_active' => '1'])->assertRedirect('/admin/plans');
        $this->assertSame(175000, $plan->fresh()->price);
    }

    public function test_invalid_content_opens_the_relevant_section_and_preserves_edits(): void
    {
        $copy = config('rimba.copy');
        $copy['benefits'][0]['text'] = 'Perubahan yang belum disimpan';
        $copy['benefit_title'] = '';
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->from('/admin/content?bagian=benefits')->put('/admin/content', ['_content_section' => 'benefits', 'content' => $copy])->assertRedirect('/admin/content?bagian=benefits')->assertSessionHasErrors('content.benefit_title');
        $response = $this->withCookie(config('session.cookie'), session()->getId())
            ->get('/admin/content?bagian=benefits')->assertOk()->assertSee('Perubahan yang belum disimpan')->assertSee('Periksa kembali isian Anda.')
            ->assertViewHas('contentSection', 'benefits')->assertDontSee('name="content[hero_title]"', false);
        $document = new \DOMDocument;
        $this->assertTrue($document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING));
        $xpath = new \DOMXPath($document);
        $this->assertSame(1, $xpath->query('//nav[@aria-label="Bagian beranda"]/a[@aria-current="page" and normalize-space()="Manfaat"]')->length);
    }
}
