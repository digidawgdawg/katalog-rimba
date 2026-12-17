<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\Theme;
use App\Models\User;
use App\Services\WorkspaceThemeCatalog;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use RefreshDatabase;

    private function assertPackageHasNoCollapsedBenefits(string $html): void
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(1, $xpath->query('//section[@id="package"]')->length);
        $this->assertSame(0, $xpath->query('//section[@id="package"]//details')->length, 'Package benefits must stay visible; the FAQ can use its own disclosures.');
    }

    public function test_workspace_catalog_uses_static_preview_images_without_loading_invitation_frames(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $themes = Theme::orderBy('id')->get();
        $pages = [];
        foreach ($themes->chunk(8) as $page => $chunk) {
            $response = $this->get('/katalog?page='.($page + 1))->assertOk();
            if ($page === 0) {
                $this->writeVisualFixture(storage_path('framework/testing/catalog-cards/catalog.html'), $response->getContent());
            }
            $response->assertDontSee('<iframe', false)->assertDontSee('catalog-covers.js')->assertDontSee('renderer.js');
            $document = new \DOMDocument;
            $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
            $pages[] = new \DOMXPath($document);
        }
        $this->assertCount(count(app(WorkspaceThemeCatalog::class)->choices()), $themes);
        foreach ($themes as $theme) {
            $key = $theme->template_package['theme_id'];
            $images = collect($pages)->flatMap(fn (\DOMXPath $xpath): array => iterator_to_array($xpath->query('//*[@id="cover-'.$theme->slug.'"]//img')))->all();
            $this->assertCount(1, $images);
            $this->assertSame($theme->catalogPreviewUrl(), $images[0]->getAttribute('src'));
            $this->assertSame('1080', $images[0]->getAttribute('width'));
            $this->assertSame('1350', $images[0]->getAttribute('height'));
            $this->assertSame('/preview/'.$theme->slug, parse_url($images[0]->parentNode->getAttribute('href'), PHP_URL_PATH));
            $this->assertStringContainsString('/assets/renderers/'.$key.'/catalog-thumbnail.jpg', $images[0]->getAttribute('src'));
            $dimensions = getimagesize(public_path('assets/renderers/'.$key.'/catalog-thumbnail.jpg'));
            $this->assertSame('image/jpeg', $dimensions['mime']);
            $this->assertSame(1080, $dimensions[0]);
            $this->assertSame(1350, $dimensions[1]);
        }
    }

    public function test_imported_templates_keep_their_uploaded_preview_and_other_designs_have_a_static_fallback(): void
    {
        $imported = Theme::factory()->create(['template_package' => [
            'source' => 'master', 'theme_id' => 'minimalis-burgundy',
            'directory' => 'templates/11111111-1111-4111-8111-111111111111', 'thumbnail' => 'thumbnail.webp',
        ]]);
        $builtin = Theme::factory()->create(['design' => 'floral']);

        $this->assertSame(route('templates.asset', [$imported, 'thumbnail.webp']), $imported->catalogPreviewUrl());
        $this->assertSame($builtin->coverUrl(), $builtin->catalogPreviewUrl());
        $this->get('/katalog')->assertOk()->assertSee($imported->catalogPreviewUrl())->assertSee($builtin->coverUrl())->assertDontSee('<iframe', false);
    }

    public function test_home_displays_current_active_plan_prices(): void
    {
        $this->seed(CatalogSeeder::class);
        Plan::where('slug', 'kenangan')->update(['price' => 175000]);

        $this->get('/')->assertOk()->assertSee('175.000')->assertSeeText('Undangan digital, sepenuh cerita.');
    }

    public function test_catalog_filters_categories_and_hides_inactive_themes(): void
    {
        Theme::factory()->create(['name' => 'Floral Senja', 'category' => 'Floral']);
        Theme::factory()->create(['name' => 'Minimal Pagi', 'category' => 'Minimalis']);
        Theme::factory()->create(['name' => 'Rahasia', 'category' => 'Floral', 'is_active' => false]);

        $this->get('/katalog?kategori=Floral')->assertOk()->assertSee('Floral Senja')->assertDontSee('Minimal Pagi')->assertDontSee('Rahasia');
    }

    public function test_catalog_opens_a_dedicated_preview_tab_and_keeps_category_and_page(): void
    {
        $themes = Theme::factory()->count(9)->create(['category' => 'Floral']);

        $response = $this->get('/katalog?kategori=Floral&page=2')->assertOk()
            ->assertSee('Katalog Undangan')->assertSee('Lihat Undangan')->assertDontSee('Gunakan Desain Ini')
            ->assertSee('kategori=Floral&amp;page=2', false);

        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $links = (new \DOMXPath($document))->query('//*[@data-catalog-preview]');
        $this->assertSame(2, $links->length);
        foreach ($links as $link) {
            $this->assertSame(route('preview', ['theme' => $themes->last()->slug, 'kategori' => 'Floral', 'page' => 2]), $link->getAttribute('href'));
            $this->assertSame('_blank', $link->getAttribute('target'));
            $this->assertContains('noopener', explode(' ', $link->getAttribute('rel')));
            $this->assertStringContainsString('Terbuka di tab baru', $link->getAttribute('aria-label'));
        }
    }

    #[TestWith([false])]
    #[TestWith([true])]
    public function test_customer_preview_focuses_on_the_invitation_without_a_navigation_bar(bool $react): void
    {
        if ($react) {
            config(['rimba.react_renderers' => []]);
            $this->artisan('rimba:themes-sync', ['--theme' => ['bleuet-jardin-scroll']])->assertSuccessful();
            $theme = Theme::where('slug', 'bleuet-jardin-scroll')->firstOrFail();
        } else {
            $theme = Theme::factory()->create(['slug' => 'bunga-sore']);
        }

        $response = $this->get('/preview/'.$theme->slug.'?kategori=Floral&page=2')->assertOk()
            ->assertSee('<title>Preview '.$theme->name.' — Rimba</title>', false)
            ->assertDontSee('Gunakan Desain Ini')->assertDontSee('id="main-nav"', false)
            ->assertDontSee('id="footer"', false)->assertDontSee('data-catalog-page', false)
            ->assertDontSee('data-customer-preview-nav', false);

        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(0, $xpath->query('//nav')->length);
        $this->assertSame(1, $xpath->query('//*[@data-preview-phone-screen]//iframe')->length);
    }

    public function test_customer_preview_shows_a_showroom_beside_the_phone_with_the_way_back_and_the_way_to_order(): void
    {
        $previous = Theme::factory()->create(['category' => 'Floral', 'name' => 'Floral Pagi']);
        Theme::factory()->create(['category' => 'Minimalis', 'name' => 'Minimal Sela']);
        $theme = Theme::factory()->create(['category' => 'Floral', 'name' => 'Floral Senja']);
        $next = Theme::factory()->create(['category' => 'Floral', 'name' => 'Floral Malam']);

        $response = $this->get('/preview/'.$theme->slug.'?kategori=Floral&page=2&to=Keluarga+Hadi')->assertOk();

        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $showroom = $xpath->query('//*[@data-preview-showroom]')->item(0);
        $this->assertNotNull($showroom);
        $this->assertSame('Floral Senja', trim($xpath->query('.//h2', $showroom)->item(0)->textContent));
        $this->assertSame(route('catalog', ['kategori' => 'Floral', 'page' => 2]).'#theme-'.$theme->slug, $xpath->query('.//a[contains(@class, "showroom-back")]', $showroom)->item(0)->getAttribute('href'));
        $this->assertSame(route('home', ['tema' => $theme->slug]).'#package', $xpath->query('.//*[@data-preview-choose]', $showroom)->item(0)->getAttribute('href'));
        $this->assertSame('Keluarga Hadi', $xpath->query('.//input[@name="to"]', $showroom)->item(0)->getAttribute('value'));
        $this->assertSame(route('preview', ['theme' => $previous->slug, 'kategori' => 'Floral', 'to' => 'Keluarga Hadi']), $xpath->query('.//a[@rel="prev"]', $showroom)->item(0)->getAttribute('href'));
        $this->assertSame(route('preview', ['theme' => $next->slug, 'kategori' => 'Floral', 'to' => 'Keluarga Hadi']), $xpath->query('.//a[@rel="next"]', $showroom)->item(0)->getAttribute('href'));
        $response->assertDontSee('Minimal Sela');
    }

    public function test_preview_rejects_invalid_catalog_return_parameters(): void
    {
        $theme = Theme::factory()->create();

        $this->getJson('/preview/'.$theme->slug.'?kategori=https://example.com&page=-1')
            ->assertUnprocessable()->assertJsonValidationErrors(['kategori', 'page']);
    }

    public function test_catalog_keeps_names_and_actions_without_short_descriptions_in_both_languages(): void
    {
        Theme::factory()->create(['name' => 'Kencana Senja', 'design' => 'traditional', 'category' => 'Adat']);

        $this->get('/katalog')->assertOk()->assertSee('Kencana Senja')->assertSee('Lihat Undangan')
            ->assertDontSee('Lihat contoh undangan, lalu tekan Pilih desain untuk melanjutkan ke pilihan paket.')
            ->assertDontSee('Pertama kali di Rimba? Lihat cara memesan')->assertSee('Terbuka di tab baru')
            ->assertDontSee('Hijau gelap dengan aksen keemasan.')->assertDontSee('class="theme-description"', false);
        $this->get('/katalog?lang=en')->assertOk()->assertSee('Invitation Collection')
            ->assertSee('Kencana Senja')->assertSee('View Invitation')->assertSee('Choose design')->assertDontSee('Use This Design')
            ->assertDontSee('View an example, then choose a design to continue to the packages.')
            ->assertDontSee('New to Rimba? See how it works')->assertSee('Opens in a new tab')
            ->assertDontSee('Dark green with golden accents.')->assertDontSee('class="theme-description"', false);
    }

    public function test_package_offers_show_admin_limits_and_complete_features_without_inactive_plans(): void
    {
        Plan::factory()->create([
            'name' => 'Pilihan Personal',
            'price' => 225000,
            'duration_years' => 12,
            'limits' => ['photos' => 37],
            'features' => ['Edit mandiri', 'RSVP acara', 'Peta lokasi', 'Musik pilihan', 'Cerita pasangan'],
        ]);
        Plan::factory()->create(['name' => 'Paket Tidak Tersedia', 'is_active' => false]);

        $this->get('/')->assertOk()->assertSee('Pilihan Personal')->assertSee('225.000')
            ->assertSee('12 tahun')->assertSee('37 foto')->assertSeeInOrder([
                'Edit mandiri', 'RSVP acara', 'Peta lokasi', 'Musik pilihan', 'Cerita pasangan', 'Pilih Pilihan Personal',
            ])
            ->assertDontSee('class="package-details"', false)->assertSee('Masa aktif dimulai saat undangan pertama kali dipublikasikan.')
            ->assertDontSee('Paket Tidak Tersedia')->assertDontSee('Desain pilihan Anda');
    }

    public function test_unlimited_package_is_explained_in_both_languages(): void
    {
        Plan::factory()->create(['duration_years' => null, 'limits' => ['photos' => null]]);

        $this->get('/')->assertOk()->assertSee('Selamanya')->assertSee('Tanpa batas');
        $this->get('/en')->assertOk()->assertSee('Lifetime')->assertSee('Unlimited')->assertSee('Gallery photos');
    }

    public function test_package_highlights_reflect_the_features_enabled_in_the_editor(): void
    {
        Plan::factory()->create([
            'limits' => ['photos' => 37, 'video' => true, 'story' => false, 'custom_music' => true, 'custom_style' => false],
            'features' => ['Unggah lagu sendiri', '1 video', 'Love story', 'Ganti warna & font', 'Catatan khusus dari admin'],
        ]);

        $this->get('/')->assertOk()->assertSee('37 foto')->assertSeeInOrder([
            'Unggah lagu sendiri', '1 video', 'Catatan khusus dari admin',
        ])->assertDontSee('Love story')->assertDontSee('Ganti warna & font')
            ->assertSee('Catatan khusus dari admin');
    }

    public function test_package_highlights_show_customisation_when_admin_enables_it(): void
    {
        Plan::factory()->create([
            'limits' => ['photos' => null, 'video' => false, 'story' => true, 'custom_music' => false, 'custom_style' => true],
            'features' => ['Ganti warna & font', 'Love story', 'Unggah lagu sendiri', '1 video'],
        ]);

        $this->get('/')->assertOk()->assertSeeInOrder([
            'Ganti warna & font', 'Love story',
        ])->assertDontSee('Unggah lagu sendiri')->assertDontSee('1 video');
    }

    public function test_each_default_package_highlights_its_own_main_advantages(): void
    {
        $this->seed(CatalogSeeder::class);

        $response = $this->get('/')->assertOk()->assertSee('Termasuk di semua paket')
            ->assertSee('Dashboard dan edit mandiri')->assertSee('RSVP serta ucapan tamu')
            ->assertSee('Love story, dresscode, dan loading personal')->assertSee('Warna, huruf, dan animasi')
            ->assertSee('Turut mengundang dan rundown acara')->assertDontSee('WhatsApp blast')->assertDontSee('RSVP reminder')
            ->assertDontSee('Semua fitur Kenangan')->assertDontSee('Semua fitur Kisah')
            ->assertDontSee('15 galeri foto')->assertDontSee('25 galeri foto');
        $this->assertPackageHasNoCollapsedBenefits($response->getContent());
    }

    public function test_shared_features_are_listed_once_and_each_package_keeps_its_own_benefits(): void
    {
        $first = Plan::factory()->create(['features' => ['RSVP kehadiran', 'Ucapan & doa', 'Fitur pertama']]);
        $second = Plan::factory()->create(['features' => ['RSVP kehadiran', 'Ucapan & doa', 'Fitur kedua']]);

        $response = $this->get('/')->assertOk()->assertSee('Fitur pertama')->assertSee('Fitur kedua')
            ->assertViewHas('packageFeatures', fn (array $features): bool => $features['shared'] === ['RSVP serta ucapan tamu']
                && $features['plans'][$first->id] === ['Fitur pertama'] && $features['plans'][$second->id] === ['Fitur kedua']);
        $this->assertSame(1, substr_count($response->getContent(), '>RSVP serta ucapan tamu<'));
    }

    public function test_shared_benefit_summary_never_invents_missing_package_features(): void
    {
        $first = Plan::factory()->create(['features' => ['RSVP kehadiran', 'Ucapan & doa']]);
        Plan::factory()->create(['features' => ['RSVP kehadiran', 'Ucapan & doa']]);
        $this->get('/')->assertOk()->assertSee('Konfirmasi kehadiran dan ucapan')
            ->assertViewHas('packageFeatures', fn (array $features): bool => $features['summaries'][$first->id] === ['Konfirmasi kehadiran dan ucapan'])
            ->assertDontSee('Edit undangan mandiri')->assertDontSee('Peta lokasi, countdown, dan kalender');
    }

    public function test_long_package_benefits_keep_every_authorized_feature_when_grouped(): void
    {
        $plan = Plan::factory()->create([
            'limits' => ['custom_style' => true, 'custom_music' => true, 'video' => true, 'story' => true],
            'features' => ['Ganti warna & font', 'Fitur animasi', 'Unggah lagu sendiri', '1 video', 'Akad & resepsi terpisah', 'Custom teks WhatsApp', 'Informasi rekening kado', 'Layanan khusus keluarga'],
        ]);
        $response = $this->get('/')->assertOk()->assertSee('Personalisasi')->assertSee('Media &amp; Acara', false)
            ->assertSee('Tamu &amp; Hadiah', false)->assertSee('Layanan khusus keluarga')
            ->assertViewHas('packageFeatures', fn (array $features): bool => count(array_merge(...array_values($features['groups'][$plan->id]))) === count($features['plans'][$plan->id])
                && $features['groups'][$plan->id]['Fitur lainnya'] === ['Layanan khusus keluarga']);
        $this->assertPackageHasNoCollapsedBenefits($response->getContent());
    }

    public function test_unavailable_automated_features_are_not_advertised_from_old_plan_data(): void
    {
        Plan::factory()->create(['features' => ['RSVP reminder', 'WhatsApp blast', 'Custom teks WhatsApp']]);
        $this->get('/')->assertOk()->assertDontSee('RSVP reminder')->assertDontSee('WhatsApp blast')->assertSee('Custom teks WhatsApp');
    }

    public function test_inherited_features_remain_available_when_the_parent_package_is_inactive(): void
    {
        Plan::factory()->create(['slug' => 'pondasi', 'name' => 'Paket internal', 'features' => ['Fitur fondasi'], 'is_active' => false]);
        Plan::factory()->create(['features' => ['Semua fitur Pondasi', 'Fitur pembeda']]);

        $this->get('/')->assertOk()->assertSee('Fitur fondasi')->assertSee('Fitur pembeda')
            ->assertDontSee('Paket internal')->assertDontSee('Semua fitur Pondasi');
    }

    public function test_circular_package_references_do_not_hide_real_features_or_break_the_page(): void
    {
        Plan::factory()->create(['slug' => 'pertama', 'features' => ['Semua fitur Kedua', 'Fitur pertama']]);
        Plan::factory()->create(['slug' => 'kedua', 'features' => ['Semua fitur Pertama', 'Fitur kedua']]);

        $this->get('/')->assertOk()->assertSee('Fitur pertama')->assertSee('Fitur kedua')
            ->assertDontSee('Semua fitur Pertama')->assertDontSee('Semua fitur Kedua');
    }

    public function test_popular_filter_and_pagination_are_preserved(): void
    {
        Theme::factory()->count(9)->create(['is_popular' => true]);
        Theme::factory()->create(['name' => 'Bukan populer', 'is_popular' => false]);

        $this->get('/katalog?kategori=Populer')->assertOk()->assertViewHas('themes', fn ($themes) => $themes->count() === 8 && $themes->total() === 9)->assertSee('kategori=Populer')->assertDontSee('Bukan populer');
    }

    public function test_phones_and_tablets_page_through_six_designs_while_desktops_page_through_eight(): void
    {
        Theme::factory()->count(14)->create();

        $this->get('/katalog')->assertOk()->assertViewHas('themes', fn ($themes) => $themes->count() === 8 && $themes->lastPage() === 2);
        $this->withUnencryptedCookie('rimba_catalog_density', 'regular')->get('/katalog')->assertOk()->assertViewHas('themes', fn ($themes) => $themes->count() === 8);
        $this->withUnencryptedCookie('rimba_catalog_density', 'compact')->get('/katalog?page=3')->assertOk()
            ->assertViewHas('themes', fn ($themes) => $themes->count() === 2 && $themes->lastPage() === 3)
            ->assertSee('data-per-page="6"', false);
    }

    public function test_catalog_numbered_pagination_keeps_the_category_and_disables_only_the_boundaries(): void
    {
        Theme::factory()->count(25)->create(['category' => 'Floral']);

        foreach ([1, 2, 4] as $page) {
            $html = $this->get('/katalog?kategori=Floral&page='.$page.'&lang=en')->assertOk()->getContent();
            $document = new \DOMDocument;
            $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
            $finder = new \DOMXPath($document);
            $pagination = $finder->query('//nav[@class="catalog-pagination"]')->item(0);
            $this->assertNotNull($pagination);
            $this->assertSame(1, $finder->query('.//span[@aria-current="page" and normalize-space(.)="'.$page.'"]', $pagination)->length);
            $this->assertSame(4, $finder->query('.//ol/li', $pagination)->length);
            $this->assertSame($page === 1 ? 0 : 1, $finder->query('.//a[@rel="prev"]', $pagination)->length);
            $this->assertSame($page === 4 ? 0 : 1, $finder->query('.//a[@rel="next"]', $pagination)->length);
            $this->assertSame(in_array($page, [1, 4]) ? 1 : 0, $finder->query('.//span[@aria-disabled="true"]', $pagination)->length);
            $this->assertSame(2, $finder->query('.//*[contains(@class,"catalog-page-step") and @aria-label and normalize-space(.)=""]', $pagination)->length);

            foreach ($finder->query('.//a', $pagination) as $link) {
                parse_str(parse_url($link->getAttribute('href'), PHP_URL_QUERY), $query);
                $this->assertSame('Floral', $query['kategori']);
                $this->assertSame('en', $query['lang']);
                $this->assertNotSame($page, (int) $query['page']);
                $this->assertContains((int) $query['page'], [1, 2, 3, 4]);
            }

            $filters = $finder->query('//nav[@aria-label="Design categories"]//a');
            $this->assertSame(5, $filters->length);
            $this->assertSame(0, $finder->query('//nav[@aria-label="Design categories"]//a[contains(@href,"Populer")]')->length);
            foreach ($filters as $link) {
                $this->assertNotSame('', trim($link->textContent));
                parse_str(parse_url($link->getAttribute('href'), PHP_URL_QUERY), $query);
                $this->assertArrayNotHasKey('page', $query, 'Changing category starts at its first page.');
                $this->assertSame($query['kategori'] === 'Floral', $link->hasAttribute('aria-current'));
            }
        }
    }

    public function test_catalog_pagination_handles_long_collections_and_stays_hidden_for_a_single_page(): void
    {
        Theme::factory()->create(['category' => 'Adat']);
        $this->get('/katalog?kategori=Adat')->assertOk()->assertDontSee('class="catalog-pagination"', false);
        $this->get('/katalog?kategori=Minimalis')->assertOk()->assertDontSee('class="catalog-pagination"', false);

        Theme::factory()->count(130)->create(['category' => 'Floral']);
        foreach ([1 => [1, 2, 3, 4, 5], 2 => [1, 2, 3, 4, 5], 8 => [6, 7, 8, 9, 10], 16 => [13, 14, 15, 16, 17], 17 => [13, 14, 15, 16, 17]] as $page => $expected) {
            $html = $this->get('/katalog?kategori=Floral&page='.$page)->assertOk()->getContent();
            $document = new \DOMDocument;
            $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
            $finder = new \DOMXPath($document);
            $this->assertSame(1, $finder->query('//ol[@class="catalog-page-numbers"]//span[@aria-current="page" and normalize-space(.)="'.$page.'"]')->length);
            $numbers = [];
            foreach ($finder->query('//ol[@class="catalog-page-numbers"]/li') as $number) {
                $numbers[] = (int) trim($number->textContent);
            }
            $this->assertSame($expected, $numbers);
            $this->assertSame(0, $finder->query('//span[@class="catalog-page-gap"]')->length);
        }
    }

    public function test_catalog_redirects_stale_page_to_last_page_with_category_and_language(): void
    {
        $themes = Theme::factory()->count(9)->create(['category' => 'Floral']);
        Theme::factory()->count(12)->create(['category' => 'Adat']);

        $lastPage = route('catalog', ['kategori' => 'Floral', 'lang' => 'en', 'page' => 2]);

        $this->get('/katalog?kategori=Floral&page=999&lang=en')->assertRedirect($lastPage);
        $this->get($lastPage)->assertOk()
            ->assertViewHas('themes', fn ($themes): bool => $themes->currentPage() === 2 && $themes->total() === 9)
            ->assertSee($themes->last()->name);
    }

    public function test_catalog_redirects_stale_page_in_empty_category_to_first_page(): void
    {
        Theme::factory()->create(['category' => 'Floral']);

        $firstPage = route('catalog', ['kategori' => 'Adat', 'page' => 1]);

        $this->get('/katalog?kategori=Adat&page=999')->assertRedirect($firstPage);
        $this->get($firstPage)->assertOk()
            ->assertSee('Tema sedang disiapkan.')
            ->assertDontSee('class="catalog-pagination"', false);
    }

    public function test_preview_is_an_invitation_and_escapes_the_guest_name(): void
    {
        $theme = Theme::factory()->create();

        $this->invitationDocument('/preview/'.$theme->slug.'?to='.urlencode('<script>alert(1)</script>'))
            ->assertOk()->assertSee('Buka Undangan')->assertSee('Hawa <span>&amp;</span> Adam', false)
            ->assertDontSee('<script>alert(1)</script>', false);
    }

    public function test_inactive_preview_is_not_public(): void
    {
        $theme = Theme::factory()->create(['is_active' => false]);

        $this->get('/preview/'.$theme->slug)->assertNotFound();
    }

    public function test_seeder_rerun_preserves_admin_price_changes(): void
    {
        $this->seed(CatalogSeeder::class);
        Plan::where('slug', 'kenangan')->update(['price' => 175000]);
        $this->seed(CatalogSeeder::class);

        $this->assertSame(175000, Plan::where('slug', 'kenangan')->first()->price);
        $this->assertDatabaseCount('plans', 3);
    }

    public function test_selected_theme_is_preserved_when_returning_to_packages(): void
    {
        $this->seed(CatalogSeeder::class);
        $this->get('/preview/senandung')->assertOk()->assertDontSee('data-customer-preview-nav', false);
        $this->get('/?tema=senandung')->assertOk()->assertSee('tema=senandung')
            ->assertSee('Desain pilihan Anda')->assertViewHas('selectedTheme', fn ($theme) => $theme->slug === 'senandung')
            ->assertDontSee('id="experience"', false)->assertDontSee('id="introduction"', false)
            ->assertSeeInOrder(['id="benefit"', 'id="process"', 'id="catalog"', 'id="package"', 'id="faq"'], false)
            ->assertDontSee('id="start"', false);
        $this->actingAs(User::factory()->create(), 'web')->get('/checkout?paket=kenangan&tema=senandung')
            ->assertOk()->assertSee('placeholder="Pernikahan Adam &amp; Hawa"', false)->assertSee('placeholder="adam-hawa"', false)
            ->assertViewHas('selectedTheme', fn ($theme) => $theme->slug === 'senandung');
    }

    public function test_inactive_theme_cannot_be_selected_from_home(): void
    {
        $theme = Theme::factory()->create(['is_active' => false]);
        $this->get('/?tema='.$theme->slug)->assertOk()->assertViewHas('selectedTheme', null)
            ->assertDontSee('Desain pilihan Anda');
    }

    public function test_english_selection_persists_and_can_be_switched_back(): void
    {
        $this->seed(CatalogSeeder::class);

        $this->get('/en')->assertOk()->assertSeeText('Digital invitations, made personal.')
            ->assertSee('Choose Kenangan')->assertSessionHas('site_locale', 'en');
        $this->get('/login')->assertOk()->assertSee('Sign in');
        $this->get('/?lang=id')->assertOk()->assertSeeText('Undangan digital, sepenuh cerita.')->assertSessionHas('site_locale', 'id');
        $this->get('/?lang=invalid')->assertOk()->assertSeeText('Undangan digital, sepenuh cerita.');
    }

    public function test_first_visit_uses_indonesian_without_overriding_an_explicit_saved_choice(): void
    {
        $this->withHeader('Accept-Language', 'en-US,en;q=0.9')->get('/')->assertOk()
            ->assertSeeText('Undangan digital, sepenuh cerita.');
        $this->get('/?lang=en')->assertOk()->assertSeeText('Digital invitations, made personal.');
        $this->get('/')->assertOk()->assertSeeText('Digital invitations, made personal.');
    }

    public function test_home_showcases_active_designs_and_links_to_the_full_catalog(): void
    {
        Theme::factory()->create(['name' => 'Bunga Kenanga', 'category' => 'Floral']);
        Theme::factory()->create(['name' => 'Tema tersembunyi', 'is_active' => false]);

        $this->get('/')->assertOk()->assertSee('Jelajahi Katalog')->assertSee(route('catalog'))
            ->assertSee('Bunga Kenanga')->assertDontSee('Tema tersembunyi')
            ->assertDontSee('data-home-grid', false)->assertDontSee('data-home-filter', false);
        $this->get('/katalog')->assertOk()->assertSee('Bunga Kenanga')->assertDontSee('Tema tersembunyi');
    }

    public function test_english_checkout_preserves_the_chosen_design_and_package(): void
    {
        $this->seed(CatalogSeeder::class);

        $this->actingAs(User::factory()->create(), 'web')->withSession(['site_locale' => 'en'])
            ->get('/checkout?paket=kisah&tema=puspa')->assertOk()
            ->assertSee('Event details')->assertSee('Chosen design')->assertSee('Invitation summary')
            ->assertSee('placeholder="Adam &amp; Hawa&#039;s wedding"', false)->assertSee('placeholder="adam-hawa"', false)
            ->assertViewHas('selectedTheme', fn ($theme) => $theme->slug === 'puspa')
            ->assertViewHas('selectedPlan', fn ($plan) => $plan->slug === 'kisah');
    }
}
