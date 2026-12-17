<?php

namespace Tests\Feature;

use App\Models\CustomerReview;
use App\Models\Invitation;
use App\Models\Order;
use App\Models\PaymentConfirmation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminWorkQueueLayoutTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_sidebar_shows_waiting_work_beside_the_destination_that_handles_it(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        Order::factory()->count(2)->create(['status' => 'awaiting_confirmation']);

        $xpath = $this->xpath($this->asAdmin($admin)->get('/admin/customers')->assertOk()->getContent());
        $payments = $xpath->query('//nav[@aria-label="Navigasi admin"]//a[contains(@href,"/admin/orders")]//*[@data-nav-follow-up="payments"]')->item(0);
        $reviews = $xpath->query('//nav[@aria-label="Navigasi admin"]//a[contains(@href,"/admin/reviews")]//*[@data-nav-follow-up="reviews"]')->item(0);

        $this->assertNotNull($payments);
        $this->assertFalse($payments->hasAttribute('hidden'));
        $this->assertStringContainsString('2 menunggu', preg_replace('/\s+/', ' ', $payments->textContent));
        $this->assertTrue($reviews->hasAttribute('hidden'), 'An empty queue shows no badge.');

        CustomerReview::factory()->create(['status' => 'pending']);
        $this->getJson('/admin/notifications/feed')->assertOk()->assertJsonPath('follow_ups.1.key', 'reviews')->assertJsonPath('follow_ups.1.count', 1);
    }

    public function test_order_tabs_count_their_orders_and_mark_payments_waiting_for_review(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $waiting = Order::factory()->create(['status' => 'awaiting_confirmation', 'payment_type' => 'manual_transfer']);
        PaymentConfirmation::factory()->for($waiting)->create();
        Invitation::factory()->for(Order::factory()->create())->create(['published_at' => now()]);
        Invitation::factory()->for(Order::factory()->create())->create(['published_at' => null]);

        $response = $this->asAdmin($admin)->get('/admin/orders')->assertOk()
            ->assertViewHas('presetCounts', ['all' => 3, 'awaiting_confirmation' => 1, 'published' => 1, 'draft' => 1]);
        $xpath = $this->xpath($response->getContent());

        $this->assertSame(', 1 menunggu', $xpath->query('//a[@data-preset="awaiting_confirmation"]/span[@data-pending="true"]')->item(0)?->textContent);
        $this->assertSame(0, $xpath->query('//a[@data-preset="draft"]//*[@data-pending]')->length, 'Only the payment queue is marked as waiting.');
        $this->assertSame(1, $xpath->query('//details[contains(@class,"admin-payment-review")]/summary[@data-pending="true"]')->length);
        $this->assertSame(1, $xpath->query('//dl[@class="admin-payment-facts"]//dt[.="Pengirim"]')->length);
    }

    public function test_the_overview_opens_on_the_work_queue_and_keeps_meta_without_joined_dots(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        Order::factory()->create(['status' => 'awaiting_confirmation', 'is_demo' => true]);

        $html = $this->asAdmin($admin)->get('/admin')->assertOk()->getContent();
        $xpath = $this->xpath($html);
        $overview = $xpath->query('//section[@id="overview"]')->item(0);
        $firstPanel = $xpath->query('./*[1]', $overview)->item(0);

        $this->assertSame('admin-attention', $firstPanel->getAttribute('class'));
        $this->assertSame(0, $xpath->query('//nav[@aria-label="Akses cepat"]')->length, 'Shortcuts duplicating the sidebar are gone.');
        $this->assertSame(1, $xpath->query('//*[@class="admin-recent-orders"]//*[@data-status="demo" and normalize-space()="Simulasi"]')->length);
        $this->assertStringNotContainsString(' · ', $xpath->query('//*[@class="admin-recent-orders"]')->item(0)->textContent);
    }

    private function xpath(string $html): \DOMXPath
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);

        return new \DOMXPath($document);
    }
}
