<?php

namespace Tests\Feature;

use App\Models\CustomerReview;
use App\Models\Invitation;
use App\Models\Order;
use App\Models\PaymentConfirmation;
use App\Models\Plan;
use App\Models\Theme;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Vite;
use Tests\TestCase;

class AdminUsabilityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            Vite::useHotFile(storage_path('framework/testing/admin-visual-no-dev.hot'));
        }
    }

    public function test_overview_uses_real_totals_and_only_the_five_latest_orders(): void
    {
        $oldest = Order::factory()->for(User::factory()->state(['name' => 'Pelanggan paling lama']))->create();
        $orders = Order::factory()->count(5)->create();
        Invitation::factory()->for($oldest)->create();
        Invitation::factory()->for($orders->last())->create(['published_at' => now()]);

        $response = $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin')->assertOk()
            ->assertViewHas('stats', fn (array $stats): bool => $stats['orders'] === 6 && $stats['customers'] === 6
                && $stats['invitations'] === 2 && $stats['drafts'] === 1 && $stats['published'] === 1)
            ->assertViewHas('recentOrders', fn ($recent): bool => $recent->count() === 5 && ! $recent->contains('id', $oldest->id))
            ->assertSee('Pesanan terbaru')->assertSee('Belum diterbitkan')->assertDontSee('Pelanggan paling lama');
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('screenshots/admin-library-populated-fixture.html'), $response->getContent());
        }
    }

    public function test_admin_search_uses_the_order_filter_and_keeps_its_query_escaped(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $query = '"><script>alert(1)</script>';
        $response = $this->asAdmin($admin)->get('/admin/orders?'.http_build_query(['q' => $query]))->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $form = $xpath->query('//form[@aria-label="Pencarian pesanan"]')->item(0);
        $this->assertNotNull($form);
        $this->assertSame('GET', $form->getAttribute('method'));
        $this->assertSame(route('admin.section', 'orders'), $form->getAttribute('action'));
        $this->assertSame($query, $xpath->query('.//input[@name="q"]', $form)->item(0)->getAttribute('value'));
        $this->assertSame(0, $xpath->query('//script[not(@src) and contains(text(), "alert(1)")]')->length);
        $this->assertSame(1, $xpath->query('//*[@data-admin-shell and @data-text-morph-ignore]')->length);
        $this->assertSame(2, $xpath->query('//*[@data-admin-shell]/*')->length, 'The shell contains its sidebar and main workspace.');
    }

    public function test_order_search_and_publication_filter_are_combined_without_leaking_other_results(): void
    {
        $draft = Order::factory()->for(User::factory()->state(['name' => 'Sari Belum Terbit']))->create();
        Invitation::factory()->for($draft)->create();
        $published = Order::factory()->for(User::factory()->state(['name' => 'Sari Sudah Terbit']))->create();
        Invitation::factory()->for($published)->create(['published_at' => now()]);
        Order::factory()->for(User::factory()->state(['name' => 'Budi Lain']))->create();

        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/orders?q=Sari&publication=draft')->assertOk()
            ->assertViewHas('orders', fn ($orders): bool => $orders->total() === 1 && $orders->first()->id === $draft->id)
            ->assertSee('Sari Belum Terbit')->assertDontSee('Sari Sudah Terbit')->assertDontSee('Budi Lain');
    }

    public function test_customer_search_keeps_admin_accounts_out_and_preserves_search_in_pagination(): void
    {
        User::factory()->count(21)->create(['name' => 'Pelanggan Dicari']);
        User::factory()->create(['name' => 'Nama lain']);
        $admin = User::factory()->create(['is_admin' => true, 'name' => 'Pelanggan Dicari Admin']);

        $this->asAdmin($admin)->get('/admin/customers?q=Dicari')->assertOk()
            ->assertViewHas('customers', fn ($customers): bool => $customers->total() === 21)
            ->assertSee('q=Dicari&amp;page=2', false);
        $this->get('/admin/customers?q=Dicari&page=2')->assertOk()
            ->assertViewHas('customers', fn ($customers): bool => $customers->count() === 1);
    }

    public function test_management_search_parameters_are_validated(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->getJson('/admin/orders?q[]=invalid&publication=unknown')->assertUnprocessable()->assertJsonValidationErrors(['q', 'publication']);
    }

    public function test_invalid_plan_edits_are_preserved_only_in_the_edited_plan(): void
    {
        $plan = Plan::factory()->create(['name' => 'Paket Pertama']);
        Plan::factory()->create(['name' => 'Paket Kedua']);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->from('/admin/plans')
            ->put('/admin/plans/'.$plan->id, ['_editing_plan' => $plan->id, 'name' => 'Nama belum disimpan', 'price' => 0, 'features_text' => 'Manfaat yang diketik'])
            ->assertRedirect('/admin/plans')->assertSessionHasErrors('price');

        $response = $this->withCookie(config('session.cookie'), session()->getId())->get('/admin/plans')->assertOk()
            ->assertSee('value="0"', false)->assertSee('Manfaat yang diketik')->assertSee('Paket Kedua');
        $this->assertSame(1, substr_count($response->getContent(), 'value="Nama belum disimpan"'));
        $this->assertSame('Paket Pertama', $plan->fresh()->name);
    }

    public function test_invalid_theme_edits_keep_their_input_and_leave_other_themes_unchanged(): void
    {
        $theme = Theme::factory()->create(['name' => 'Desain Pertama']);
        Theme::factory()->create(['name' => 'Desain Kedua']);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->from('/admin/themes')
            ->put('/admin/themes/'.$theme->id, ['_editing_theme' => $theme->id, 'name' => 'Desain belum disimpan', 'slug' => 'Slug Salah', 'category' => 'Floral', 'design' => 'floral'])
            ->assertRedirect('/admin/themes')->assertSessionHasErrors('slug');

        $response = $this->withCookie(config('session.cookie'), session()->getId())->get('/admin/themes')->assertOk()
            ->assertSee('value="Slug Salah"', false)->assertSee('Desain Kedua');
        $this->assertSame(1, substr_count($response->getContent(), 'value="Desain belum disimpan"'));
        $this->assertSame('Desain Pertama', $theme->fresh()->name);
    }

    public function test_order_management_explains_direct_access_and_requires_an_explicit_hide_confirmation(): void
    {
        config(['rimba.payments_enabled' => false]);
        $order = Order::factory()->create(['status' => 'preview']);
        $invitation = Invitation::factory()->for($order)->create(['published_at' => now()]);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/orders')->assertOk()
            ->assertSee('Akses langsung')->assertSee('Terbit')->assertSee('Ya, sembunyikan')
            ->assertSee(route('invitations.show', $invitation->slug));

        $this->from('/admin/orders?q=contoh')->delete('/admin/invitations/'.$invitation->id.'/publication')
            ->assertRedirect('/admin/orders?q=contoh');
        $this->assertNull($invitation->fresh()->published_at);
    }

    public function test_expired_invitations_are_identified_without_offering_a_broken_public_link(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now()->subDays(2), 'expires_at' => now()->subDay()]);

        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/orders')->assertOk()
            ->assertSee('Masa aktif berakhir')->assertDontSee('href="'.route('invitations.show', $invitation->slug).'"', false);
    }

    public function test_overview_prioritizes_real_pending_work_with_direct_links_to_the_matching_lists(): void
    {
        $order = Order::factory()->create(['status' => 'awaiting_confirmation', 'payment_type' => 'manual_transfer']);
        PaymentConfirmation::factory()->for($order)->create();
        Invitation::factory()->for($order)->create();
        Order::factory()->create(['status' => 'payment_rejected']);
        CustomerReview::factory()->create(['status' => 'pending']);
        CustomerReview::factory()->create(['status' => 'approved']);
        User::factory()->unverified()->create();
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        $response = $this->get('/admin')->assertOk()->assertViewHas('attention', ['payments' => 1, 'reviews' => 1, 'customers' => 1])
            ->assertSee('Perlu ditangani')->assertSee(route('admin.section', ['section' => 'orders', 'payment' => 'awaiting_confirmation']))
            ->assertSee(route('admin.section', ['section' => 'customers', 'verification' => 'pending']));
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('screenshots/admin-attention-fixture.html'), $response->getContent());
            $this->writeVisualFixture(storage_path('screenshots/admin-queue-fixture.html'), $this->get('/admin/orders?payment=awaiting_confirmation')->assertOk()->getContent());
            $this->writeVisualFixture(storage_path('screenshots/admin-moderation-fixture.html'), $this->get('/admin/reviews')->assertOk()->getContent());
        }
    }

    public function test_customer_verification_filter_combines_with_search_and_excludes_admin_accounts(): void
    {
        $pending = User::factory()->unverified()->create(['name' => 'Sari Menunggu']);
        User::factory()->create(['name' => 'Sari Terverifikasi']);
        $admin = User::factory()->create(['is_admin' => true, 'name' => 'Sari Admin']);
        $response = $this->asAdmin($admin)->get('/admin/customers?q=Sari&verification=pending')->assertOk()
            ->assertViewHas('customers', fn ($customers): bool => $customers->total() === 1 && $customers->first()->id === $pending->id);
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('screenshots/admin-verification-fixture.html'), $response->getContent());
        }
        $this->get('/admin/customers?verification=verified')->assertOk()
            ->assertViewHas('customers', fn ($customers): bool => $customers->total() === 1);
        $this->getJson('/admin/customers?verification=invalid')->assertUnprocessable()->assertJsonValidationErrors('verification');
    }

    public function test_empty_overview_keeps_counts_honest_and_explains_the_empty_order_list(): void
    {
        $response = $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin')->assertOk()
            ->assertViewHas('attention', ['payments' => 0, 'reviews' => 0, 'customers' => 0])
            ->assertSee('Tidak ada antrean yang perlu diperiksa.')->assertSee('Belum ada pesanan.');
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('screenshots/admin-empty-fixture.html'), $response->getContent());
        }
    }

    public function test_each_workspace_has_one_clear_title_and_navigation_accessible_without_javascript(): void
    {
        $this->seed(CatalogSeeder::class);
        $order = Order::factory()->for(User::factory()->state(['name' => 'Sari dan Liber', 'email' => 'sari@pelanggan.test']))->create();
        Invitation::factory()->for($order)->create(['published_at' => now()]);
        Order::factory()->for(User::factory()->state(['name' => 'Rani dan Dimas', 'email' => 'rani@pelanggan.test']))->create();
        $this->asAdmin(User::factory()->create(['is_admin' => true, 'name' => 'Pengelola Rimba']));

        foreach (['overview', ...array_keys(config('rimba.admin_sections'))] as $section) {
            $response = $this->get($section === 'overview' ? '/admin' : '/admin/'.$section)->assertOk();
            $document = new \DOMDocument;
            $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
            $xpath = new \DOMXPath($document);
            $this->assertSame(1, $xpath->query('//h1')->length);
            $this->assertSame(1, $xpath->query('//nav[@aria-label="Navigasi admin"]//a[@aria-current="page"]')->length);
            $this->assertSame(1, $xpath->query('//button[@data-admin-menu-toggle and @hidden]')->length);
            $this->assertSame(1, $xpath->query('//*[@data-admin-navigation and not(@hidden)]')->length);
            foreach ($xpath->query('//form[@data-submit-once]') as $form) {
                $this->assertSame(1, $xpath->query('.//button[@type="submit"]//*[@data-submit-label]', $form)->length, 'A pending save needs its visible button label: '.$section);
            }
            if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
                $this->writeVisualFixture(storage_path('screenshots/admin-'.$section.'-fixture.html'), $response->getContent());
            }
        }
    }
}
