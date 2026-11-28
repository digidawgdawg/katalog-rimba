<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PackagePricingGuideTest extends TestCase
{
    use RefreshDatabase;

    public function test_home_shows_original_price_above_the_actual_sale_price_and_links_to_the_guide(): void
    {
        Plan::factory()->create(['name' => 'Kenangan', 'price' => 149000, 'original_price' => 300000]);
        $this->get('/')->assertOk()->assertSeeInOrder(['Baca panduan pemesanan', 'Kenangan', '300.000', '149.000'])
            ->assertSee('<del>', false)->assertSee(route('ordering-guide'), false);
    }

    public function test_prices_without_a_genuine_discount_are_not_crossed_out(): void
    {
        foreach ([null, 149000, 100000] as $originalPrice) {
            Plan::query()->delete();
            Plan::factory()->create(['price' => 149000, 'original_price' => $originalPrice]);
            $this->get('/')->assertOk()->assertDontSee('<del>', false);
        }
    }

    public function test_admin_can_save_and_remove_original_price_without_rewriting_existing_orders(): void
    {
        $order = Order::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->asAdmin($admin)->put('/admin/plans/'.$order->plan_id, $this->planInput(['original_price' => 300000]))
            ->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame(300000, $order->plan->fresh()->original_price);
        $this->assertSame(149000, $order->plan->fresh()->price);
        $this->assertSame(150000, $order->fresh()->total);
        $this->put('/admin/plans/'.$order->plan_id, $this->planInput(['original_price' => '']))->assertSessionHasNoErrors();
        $this->assertNull($order->plan->fresh()->original_price);
    }

    public function test_admin_cannot_save_an_original_price_at_or_below_the_sale_price(): void
    {
        $plan = Plan::factory()->create();
        $this->asAdmin(User::factory()->create(['is_admin' => true]));
        foreach ([149000, 100000, -1, 100000001] as $price) {
            $this->put('/admin/plans/'.$plan->id, $this->planInput(['original_price' => $price]))
                ->assertSessionHasErrors('original_price');
        }
        $this->assertSame(150000, $plan->fresh()->price);
    }

    public function test_checkout_uses_the_sale_price_even_when_a_customer_submits_other_prices(): void
    {
        $plan = Plan::factory()->create(['price' => 149000, 'original_price' => 300000]);
        $theme = Theme::factory()->create();
        $this->actingAs(User::factory()->create())->post('/checkout', [
            'plan_id' => $plan->id, 'theme_id' => $theme->id, 'bride' => 'Sari', 'groom' => 'Liber',
            'title' => 'Hari Bahagia', 'slug' => 'sari-liber-guide', 'date_undetermined' => '1',
            'whatsapp' => '6281234567890', 'price' => 1, 'original_price' => 1, 'total' => 1,
        ])->assertRedirect()->assertSessionHasNoErrors();
        $order = Order::firstOrFail();
        $this->assertSame(149000, $order->total);
        $this->assertSame(149000, $order->plan_snapshot['price']);
    }

    public function test_guide_is_public_printable_and_can_be_updated_by_an_admin_with_safe_text(): void
    {
        Plan::factory()->create();
        $this->get('/panduan-pemesanan')->assertOk()->assertSee('data-print', false)->assertSee('Panduan memesan & membuat undangan');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/plans')->assertOk()
            ->assertSee('name="original_price"', false)->assertSee('name="steps_text"', false);
        $this->put('/admin/ordering-guide', [
            'title' => 'Cara Memesan Rimba', 'introduction' => 'Panduan terbaru kami.',
            'steps_text' => "Pilih desain favorit.\n<script>alert(1)</script>\nTerbitkan undangan.",
        ])->assertRedirect()->assertSessionHasNoErrors();
        $this->get('/panduan-pemesanan')->assertOk()->assertSee('Cara Memesan Rimba')->assertSee('Panduan terbaru kami.')
            ->assertSee('&lt;script&gt;alert(1)&lt;/script&gt;', false)->assertDontSee('<script>alert(1)</script>', false);
        $this->assertSame('Cara Memesan Rimba', SiteSetting::getValue('ordering_guide')['title']);
    }

    public function test_customers_cannot_change_guide_or_original_prices(): void
    {
        $plan = Plan::factory()->create();
        $this->actingAs(User::factory()->create())->put('/admin/ordering-guide', ['title' => 'Injected'])->assertRedirect('/admin/login');
        $this->put('/admin/plans/'.$plan->id, $this->planInput(['original_price' => 300000]))->assertRedirect('/admin/login');
        $this->assertNull($plan->fresh()->original_price);
        $this->assertSame([], SiteSetting::getValue('ordering_guide'));
    }

    public function test_guide_access_instructions_follow_the_enabled_payment_mode(): void
    {
        foreach ([
            [false, false, 'tanpa pembayaran'],
            [true, true, 'tanpa uang sungguhan'],
            [true, false, 'Virtual Account'],
        ] as [$enabled, $demo, $expected]) {
            config(['rimba.payments_enabled' => $enabled, 'rimba.payments_demo' => $demo, 'rimba.payment_method' => 'midtrans']);
            $this->get('/panduan-pemesanan')->assertOk()->assertSee($expected);
        }
    }

    public function test_invalid_guide_changes_do_not_overwrite_saved_instructions(): void
    {
        SiteSetting::create(['key' => 'ordering_guide', 'value' => config('rimba.ordering_guide')]);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->from('/admin/plans')->put('/admin/ordering-guide', ['title' => '', 'introduction' => 'Pengantar', 'steps_text' => ['invalid']])
            ->assertRedirect('/admin/plans')->assertSessionHasErrors(['title', 'steps_text']);
        $this->assertSame(config('rimba.ordering_guide'), SiteSetting::getValue('ordering_guide'));
    }

    public function test_guide_preserves_the_selected_design_without_exposing_inactive_designs(): void
    {
        $theme = Theme::factory()->create();
        $this->get('/?tema='.$theme->slug)->assertOk()->assertSee(route('ordering-guide', ['tema' => $theme->slug]), false);
        $this->get('/panduan-pemesanan?tema='.$theme->slug)->assertOk()->assertSee(route('home', ['tema' => $theme->slug]).'#package', false);
        $theme->update(['is_active' => false]);
        $this->get('/panduan-pemesanan?tema='.$theme->slug)->assertOk()->assertDontSee(route('home', ['tema' => $theme->slug]), false);
    }

    private function planInput(array $overrides = []): array
    {
        return array_replace(['name' => 'Kenangan', 'price' => 149000, 'duration_years' => 1, 'features_text' => 'RSVP', 'photos' => 15, 'is_active' => '1'], $overrides);
    }
}
