<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdminOrderNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_verified_admins_receive_a_persisted_new_order_notification(): void
    {
        $admins = User::factory()->count(2)->create(['is_admin' => true]);
        $unverified = User::factory()->unverified()->create(['is_admin' => true]);
        $customer = User::factory()->create();
        $order = Order::factory()->create(['user_id' => $customer->id, 'status' => 'pending']);
        foreach ($admins as $admin) {
            $notification = $admin->notifications()->sole();
            $this->assertSame('order_created', $notification->data['event']);
            $this->assertSame($order->reference, $notification->data['order_reference']);
            $this->assertNull($notification->read_at);
        }
        $this->assertSame(0, $customer->notifications()->count());
        $this->assertSame(0, $unverified->notifications()->count());
    }

    public function test_payment_transitions_notify_once_and_never_treat_pending_as_paid(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $order = Order::factory()->create(['status' => 'pending']);
        $order->update(['status' => 'awaiting_confirmation']);
        $order->update(['status' => 'awaiting_confirmation']);
        $this->assertSame(0, $admin->notifications()->where('data->event', 'payment_paid')->count());
        $order->update(['status' => 'paid']);
        $order->update(['status' => 'paid', 'transaction_id' => 'same-payment']);
        $this->assertSame(3, $admin->notifications()->count());
        $this->assertSame(1, $admin->notifications()->where('data->event', 'payment_submitted')->count());
        $this->assertSame(1, $admin->notifications()->where('data->event', 'payment_paid')->count());
    }

    public function test_rolled_back_orders_and_status_changes_leave_no_notifications(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        DB::beginTransaction();
        $order = Order::factory()->create(['status' => 'pending']);
        $order->update(['status' => 'paid']);
        DB::rollBack();
        $this->assertSame(0, $admin->notifications()->count());
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_feed_requires_the_admin_guard_and_does_not_extend_idle_sessions(): void
    {
        $this->getJson('/admin/notifications/feed')->assertUnauthorized();
        $this->actingAs(User::factory()->create())->getJson('/admin/notifications/feed')->assertUnauthorized();
        $admin = User::factory()->create(['is_admin' => true]);
        $lastActivity = now()->subMinute()->timestamp;
        $this->asAdmin($admin)->withSession(['admin_last_activity' => $lastActivity])
            ->getJson('/admin/notifications/feed')->assertOk()->assertJsonPath('unread_count', 0)
            ->assertSessionHas('admin_last_activity', $lastActivity)
            ->assertHeader('Cache-Control', 'no-store, private');
        $this->withSession(['admin_last_activity' => now()->subMinutes(config('rimba.admin_idle_minutes'))->timestamp])
            ->getJson('/admin/notifications/feed')->assertUnauthorized();
    }

    public function test_opening_a_notification_is_scoped_to_its_admin_and_retains_history(): void
    {
        [$first, $second] = User::factory()->count(2)->create(['is_admin' => true])->all();
        $order = Order::factory()->create(['status' => 'pending']);
        $notification = $first->notifications()->sole();
        $this->asAdmin($second)->post('/admin/notifications/'.$notification->id.'/open')->assertNotFound();
        $this->assertNull($notification->fresh()->read_at);
        $this->asAdmin($first)->post('/admin/notifications/'.$notification->id.'/open')
            ->assertRedirect(route('admin.section', ['section' => 'orders', 'q' => $order->reference]));
        $this->assertNotNull($notification->fresh()->read_at);
        $this->assertSame(1, $second->unreadNotifications()->count());
        $this->get('/admin/notifications')->assertOk()->assertSee($order->user->name)->assertSee('Sudah dibaca');
        $this->getJson('/admin/notifications/feed')->assertJsonPath('unread_count', 0);
    }

    public function test_feed_is_bounded_escapes_customer_text_and_labels_simulations(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $customer = User::factory()->create(['name' => '<script>alert(1)</script>']);
        Order::factory()->count(12)->create(['user_id' => $customer->id, 'status' => 'pending', 'is_demo' => true]);
        $response = $this->asAdmin($admin)->getJson('/admin/notifications/feed')->assertOk()
            ->assertJsonPath('unread_count', 12)->assertJsonCount(10, 'items');
        $html = $response->json('inbox_html');
        $this->assertStringContainsString('&lt;script&gt;', $html);
        $this->assertStringNotContainsString('<script>', $html);
        $this->assertStringContainsString('Simulasi', $html);
        $this->assertStringNotContainsString($customer->email, $response->getContent());
    }

    public function test_order_fragments_respect_filters_and_pagination_without_replacing_the_search_form(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        Order::factory()->create(['status' => 'pending', 'user_id' => User::factory()->create(['name' => 'Pesanan Tunggu'])]);
        Order::factory()->count(16)->create(['status' => 'paid', 'user_id' => User::factory()->create(['name' => 'Pelanggan Lunas'])]);
        $response = $this->asAdmin($admin)->getJson('/admin/notifications/feed?section=orders&payment=paid&q=Pelanggan&page=2')->assertOk();
        $html = $response->json('fragment_html');
        $this->assertStringContainsString('16 pesanan', $html);
        $this->assertStringContainsString('Pelanggan Lunas', $html);
        $this->assertStringNotContainsString('Pesanan Tunggu', $html);
        $this->assertStringNotContainsString('order-search', $html);
        $this->assertStringContainsString('/admin/orders?', $html);
        $this->assertStringNotContainsString('/notifications/feed?', $html);
        $this->getJson('/admin/notifications/feed?section=content')->assertUnprocessable();
        $this->getJson('/admin/notifications/feed?page=-1')->assertUnprocessable();
    }

    public function test_admin_shell_renders_the_inbox_and_live_region_with_csrf_protected_actions(): void
    {
        $admin = User::factory()->create(['is_admin' => true, 'name' => 'Admin Rimba']);
        Order::factory()->create(['status' => 'pending', 'user_id' => User::factory()->create(['name' => 'Nadia dan Arif'])]);
        $response = $this->asAdmin($admin)->get('/admin/orders')->assertOk()
            ->assertSee('data-admin-inbox', false)->assertSee('data-admin-live="orders"', false)
            ->assertSee('admin-notifications.js')->assertSee('name="_token"', false);
        $directory = storage_path('framework/testing/admin-notifications');
        $this->writeVisualFixture($directory.'/orders.html', $response->getContent());
        file_put_contents($directory.'/initial.json', $this->getJson('/admin/notifications/feed?section=orders')->getContent());
        $incoming = Order::factory()->create(['status' => 'pending', 'payment_type' => 'manual_transfer', 'user_id' => User::factory()->create(['name' => 'Alya dan Rayhan'])]);
        $incoming->paymentConfirmations()->create(['sender_name' => 'Alya', 'transferred_at' => now(), 'proof_path' => 'fixture-only.jpg', 'bank_account' => ['bank_name' => 'Bank Pengujian', 'account_number' => '1234567890', 'account_holder' => 'Rimba Pengujian'], 'status' => 'pending']);
        $incoming->update(['status' => 'awaiting_confirmation']);
        file_put_contents($directory.'/updated.json', $this->getJson('/admin/notifications/feed?section=orders')->getContent());
        $this->get('/admin')->assertOk()->assertSee('data-admin-live="overview"', false);
    }

    public function test_background_reads_do_not_write_the_persistent_session_or_consume_flash_messages(): void
    {
        config(['session.driver' => 'file']);
        $admin = User::factory()->create(['is_admin' => true]);
        $this->asAdmin($admin);
        $store = app('session')->driver();
        $store->start();
        $store->put('admin_last_activity', now()->timestamp);
        $store->flash('status', 'Pesan pengujian yang belum dibaca');
        $store->save();
        $id = $store->getId();
        $before = $store->getHandler()->read($id);
        $this->withCookie(config('session.cookie'), $id)
            ->getJson('/admin/notifications/feed')->assertOk()->assertCookieMissing(config('session.cookie'));
        $this->assertSame($before, $store->getHandler()->read($id));
        $this->get('/admin')->assertOk()->assertSee('Pesan pengujian yang belum dibaca');
        $this->get('/admin')->assertOk()->assertDontSee('Pesan pengujian yang belum dibaca');
        $store->getHandler()->destroy($id);
    }

    public function test_expired_background_reads_do_not_destroy_the_shared_session(): void
    {
        config(['session.driver' => 'file']);
        $admin = User::factory()->create(['is_admin' => true]);
        $this->asAdmin($admin);
        $store = app('session')->driver();
        $store->start();
        $store->put('admin_last_activity', now()->subMinutes(config('rimba.admin_idle_minutes'))->timestamp);
        $store->put('customer_session_marker', 'retained');
        $store->save();
        $id = $store->getId();
        $before = $store->getHandler()->read($id);
        $this->withCookie(config('session.cookie'), $id)
            ->getJson('/admin/notifications/feed')->assertUnauthorized()->assertCookieMissing(config('session.cookie'));
        $this->assertSame($before, $store->getHandler()->read($id));
        $store->getHandler()->destroy($id);
    }
}
