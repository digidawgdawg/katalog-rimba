<?php

namespace Tests\Feature;

use App\Models\CustomerReview;
use App\Models\Order;
use App\Models\User;
use App\Services\AdminCustomerActivities;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminFollowUpNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_submitted_payment_is_flagged_for_follow_up_until_the_order_is_settled(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $order = Order::factory()->create(['status' => 'pending']);
        $order->update(['status' => 'awaiting_confirmation']);

        $feed = $this->asAdmin($admin)->getJson('/admin/notifications/feed')->assertOk()
            ->assertJsonPath('action_count', 1)
            ->assertJsonPath('follow_ups.0.key', 'payments')->assertJsonPath('follow_ups.0.count', 1)
            ->assertJsonPath('items.0.priority', 'action')->assertJsonPath('items.0.follow_up', 'pending')
            ->assertJsonPath('items.0.action', 'Verifikasi bukti transfer')
            ->assertJsonPath('items.1.priority', 'info')->assertJsonPath('items.1.follow_up', null);
        $this->assertStringContainsString('payment=awaiting_confirmation', $feed->json('follow_ups_html'));
        $this->assertStringContainsString('Perlu tindakan: Verifikasi bukti transfer', $feed->json('inbox_html'));

        // Reading the alert is not the same as handling it: the queue stays until the payment is decided.
        $admin->unreadNotifications->markAsRead();
        $this->getJson('/admin/notifications/feed')->assertJsonPath('unread_count', 0)->assertJsonPath('action_count', 1);

        $order->update(['status' => 'paid']);
        $settled = $this->getJson('/admin/notifications/feed')->assertJsonPath('action_count', 0)->assertJsonPath('follow_ups', []);
        $submitted = collect($settled->json('items'))->firstWhere('title', 'Bukti pembayaran masuk');
        $this->assertSame('done', $submitted['follow_up']);
        $this->assertStringContainsString('Sudah ditindaklanjuti', $settled->json('inbox_html'));
        $this->assertStringContainsString('Tidak ada antrean yang menunggu tindakan.', $settled->json('follow_ups_html'));
    }

    public function test_a_customer_review_asks_for_moderation_until_an_admin_decides(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $review = CustomerReview::factory()->create(['status' => 'pending']);
        app(AdminCustomerActivities::class)->record($review->invitation, 'review_submitted');

        $this->asAdmin($admin)->getJson('/admin/notifications/feed')
            ->assertJsonPath('action_count', 1)->assertJsonPath('follow_ups.0.key', 'reviews')
            ->assertJsonPath('items.0.action', 'Tinjau ulasan')->assertJsonPath('items.0.follow_up', 'pending');

        $this->patch(route('admin.reviews.moderate', $review), ['action' => 'approve', 'revision' => $review->revision])->assertRedirect();
        $this->getJson('/admin/notifications/feed')->assertJsonPath('action_count', 0)->assertJsonPath('items.0.follow_up', 'done');
    }

    public function test_the_admin_bell_and_overview_show_the_same_waiting_work(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        Order::factory()->count(2)->create(['status' => 'awaiting_confirmation']);

        $shell = $this->asAdmin($admin)->get('/admin')->assertOk()
            ->assertSee('Perlu tindak lanjut')->assertSee('2 perlu tindakan')
            ->assertSee('data-inbox-follow-ups', false)->assertSee('data-follow-up="payments"', false);
        $document = new \DOMDocument;
        $document->loadHTML($shell->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $dot = (new \DOMXPath($document))->query('//*[@data-inbox-action-dot]')->item(0);
        $this->assertFalse($dot->hasAttribute('hidden'));
        $this->assertStringContainsString('payment=awaiting_confirmation', $shell->getContent());
    }
}
