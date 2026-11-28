<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Plan;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdministrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_cannot_access_admin_or_change_prices(): void
    {
        $plan = Plan::factory()->create();
        $this->actingAs(User::factory()->create())->get('/admin')->assertRedirect('/admin/login');
        $this->put('/admin/plans/'.$plan->id, ['price' => 1])->assertRedirect('/admin/login');
        $this->assertSame(150000, $plan->fresh()->price);
    }

    public function test_admin_changes_future_pricing_without_rewriting_orders(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $order = Order::factory()->create();
        $this->asAdmin($admin)->put('/admin/plans/'.$order->plan_id, ['name' => 'Kenangan Baru', 'price' => 200000, 'duration_years' => 2, 'features_text' => "RSVP\nGaleri foto", 'photos' => 20, 'is_active' => '1'])->assertRedirect();
        $this->assertSame(200000, $order->plan->fresh()->price);
        $this->assertSame(150000, $order->fresh()->total);
        $this->assertSame('Kenangan', $order->plan_snapshot['name']);
    }

    public function test_admin_can_change_homepage_copy(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $copy = config('rimba.copy');
        $copy['hero_title'] = 'Kisah baru Rimba';
        $this->asAdmin($admin)->put('/admin/content', ['content' => $copy])->assertRedirect();
        $this->get('/')->assertOk()->assertSee('Kisah baru Rimba');
    }

    public function test_admin_cannot_reintroduce_unavailable_automated_features(): void
    {
        $plan = Plan::factory()->create();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/plans/'.$plan->id, [
            'name' => $plan->name, 'price' => $plan->price, 'duration_years' => 1,
            'features_text' => "RSVP kehadiran\n whatsapp BLAST \nRSVP reminder\nCustom teks WhatsApp", 'is_active' => '1',
        ])->assertRedirect()->assertSessionHas('status', fn ($status) => str_contains($status, 'belum tersedia'));
        $this->assertSame(['RSVP kehadiran', 'Custom teks WhatsApp'], $plan->fresh()->features);
    }

    public function test_plan_cleanup_preserves_other_features_prices_and_previous_order_snapshots(): void
    {
        $plan = Plan::factory()->create(['features' => ['RSVP reminder', 'RSVP kehadiran', 'WhatsApp blast', 'Custom teks WhatsApp']]);
        $order = Order::factory()->for($plan)->create(['plan_snapshot' => ['name' => $plan->name, 'features' => $plan->features]]);
        $snapshot = $order->plan_snapshot;
        $migration = require database_path('migrations/2026_11_28_093616_remove_unavailable_automation_from_plan_features.php');

        $migration->up();
        $migration->up();

        $this->assertSame(['RSVP kehadiran', 'Custom teks WhatsApp'], $plan->fresh()->features);
        $this->assertSame(150000, $plan->fresh()->price);
        $this->assertSame($snapshot, $order->fresh()->plan_snapshot);
    }

    public function test_admin_cannot_manually_create_homepage_reviews(): void
    {
        $copy = config('rimba.copy');
        $copy['reviews'] = [['name' => 'Sari', 'text' => 'Sangat membantu', 'rating' => 4], ['name' => 'Budi', 'text' => 'Terima kasih']];
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->put('/admin/content', ['content' => $copy])->assertSessionHasErrors('content.reviews');
        $this->get('/')->assertOk()->assertDontSee('Sangat membantu')->assertDontSee('Terima kasih');
        $this->get('/admin/content?bagian=reviews')->assertRedirect('/admin/reviews');
    }

    public function test_invalid_review_rating_is_rejected(): void
    {
        $copy = config('rimba.copy');
        $copy['reviews'] = [['name' => 'Sari', 'text' => 'Ulasan', 'rating' => 6]];
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->put('/admin/content', ['content' => $copy])->assertSessionHasErrors('content.reviews');
    }

    public function test_admin_dashboard_renders_all_management_forms(): void
    {
        $this->seed(CatalogSeeder::class);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/plans')->assertOk()->assertSee('Pengaturan paket');
        $this->get('/admin/content')->assertOk()->assertSee('Konten Beranda')->assertSee('name="content[hero_title]"', false);
    }
}
