<?php

namespace Tests\Feature;

use App\Models\CustomerReview;
use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Notifications\AdminCustomerActivity;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdminCustomerActivityTest extends TestCase
{
    use RefreshDatabase;

    public function test_successful_registration_and_login_reach_the_admin_inbox(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $unverifiedAdmin = User::factory()->unverified()->create(['is_admin' => true]);
        $credentials = ['email' => 'new-customer@example.test', 'password' => 'StrongPassword123'];
        $registration = $credentials + ['name' => 'Pelanggan Baru', 'password_confirmation' => $credentials['password']];

        $this->post(route('register.store'), $registration)->assertRedirect('/login')->assertSessionHasNoErrors();
        $customer = User::where('email', $credentials['email'])->sole();
        $this->post(route('register.store'), $registration)->assertRedirect('/login');
        $this->post(route('login.store'), array_replace($credentials, ['password' => 'IncorrectPassword123']))->assertSessionHasErrors('email');
        $this->post(route('login.store'), $credentials)->assertRedirect('/dashboard')->assertSessionHasNoErrors();
        $this->assertAuthenticatedAs($customer, 'web');

        $this->asAdmin($admin)->get('/admin')->assertOk()
            ->assertSee('Notifikasi, 2 belum dibaca')
            ->assertSee('Pelanggan baru mendaftar')
            ->assertSee('Pelanggan masuk');
        $feed = $this->asAdmin($admin)->getJson(route('admin.notifications.feed'))
            ->assertOk()->assertJsonPath('unread_count', 2)
            ->assertJsonPath('items.0.title', 'Pelanggan masuk')
            ->assertJsonPath('items.1.title', 'Pelanggan baru mendaftar')
            ->assertJsonPath('items.0.description', $customer->name);
        $this->assertStringNotContainsString($customer->email, $feed->getContent());
        $this->assertSame(0, $unverifiedAdmin->notifications()->count());

        $this->followingRedirects()->post($feed->json('items.0.open_url'))
            ->assertOk()->assertSee($customer->email)->assertDontSee($unverifiedAdmin->email);
        $this->assertNotNull($admin->notifications()->findOrFail($feed->json('items.0.id'))->read_at);
    }

    public function test_invitation_creation_notifies_only_verified_admins_with_a_small_activity_snapshot(): void
    {
        $admins = User::factory()->count(2)->create(['is_admin' => true]);
        $unverified = User::factory()->unverified()->create(['is_admin' => true]);
        $invitation = Invitation::factory()->create();

        foreach ($admins as $admin) {
            $activity = $admin->notifications()->where('type', AdminCustomerActivity::class)->sole();
            $this->assertSame('invitation_created', $activity->data['event']);
            $this->assertSame($invitation->id, $activity->data['invitation_id']);
            $this->assertSame($invitation->order->reference, $activity->data['order_reference']);
            $this->assertSame($invitation->user->name, $activity->data['customer']);
            $this->assertArrayNotHasKey('email', $activity->data);
            $this->assertArrayNotHasKey('details', $activity->data);
            $this->assertNull($activity->read_at);
        }
        $this->assertSame(0, $unverified->notifications()->count());
        $this->assertSame(0, $invitation->user->notifications()->count());
    }

    public function test_saving_changed_content_and_template_notifies_once_while_previews_and_no_op_saves_stay_quiet(): void
    {
        $invitation = Invitation::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $input = array_replace($invitation->details, ['venue' => 'Taman Bandung']);
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $input)->assertRedirect()->assertSessionHasNoErrors();
        $activity = $admin->notifications()->where('type', AdminCustomerActivity::class)->sole();
        $this->assertSame('invitation_updated', $activity->data['event']);
        $this->assertSame(['details'], $activity->data['changes']);

        $this->put(route('invitations.update', $invitation), $input)->assertRedirect()->assertSessionHasNoErrors();
        $this->get(route('invitations.preview', $invitation))->assertOk();
        $this->post(route('invitations.preview.live', $invitation), array_replace($input, ['venue' => 'Belum disimpan']))->assertOk();
        $this->assertSame(1, $admin->notifications()->where('type', AdminCustomerActivity::class)->count());

        $theme = Theme::factory()->create();
        $this->put(route('invitations.template', $invitation), ['theme_id' => $theme->id])->assertRedirect();
        $this->assertSame(2, $admin->notifications()->where('type', AdminCustomerActivity::class)->count());
        $this->assertSame(['theme_id'], $admin->notifications()->where('type', AdminCustomerActivity::class)->latest('id')->first()->data['changes']);
        $this->put(route('invitations.template', $invitation), ['theme_id' => $theme->id])->assertRedirect();
        $this->assertSame(2, $admin->notifications()->where('type', AdminCustomerActivity::class)->count());
    }

    public function test_publication_notifications_follow_real_state_changes_and_ignore_lifecycle_bookkeeping(): void
    {
        $invitation = Invitation::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->actingAs($invitation->user)->post(route('invitations.publish', $invitation))->assertRedirect()->assertSessionHasNoErrors();
        $this->travel(1)->minutes();
        $this->post(route('invitations.publish', $invitation))->assertRedirect()->assertSessionHasNoErrors();
        $this->delete(route('invitations.unpublish', $invitation))->assertRedirect();
        $this->delete(route('invitations.unpublish', $invitation))->assertRedirect();
        $invitation->fresh()->update(['expires_at' => now()->addYear()]);
        $this->assertSame(['invitation_published', 'invitation_unpublished'], $admin->notifications()->where('type', AdminCustomerActivity::class)->reorder()->orderBy('created_at')->orderBy('id')->get()->pluck('data.event')->all());
    }

    public function test_failed_and_unauthorized_changes_and_rolled_back_writes_leave_no_activity(): void
    {
        $invitation = Invitation::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->actingAs(User::factory()->create())->put(route('invitations.template', $invitation), ['theme_id' => $invitation->theme_id])->assertNotFound();
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), ['bride' => ''])->assertSessionHasErrors();
        DB::beginTransaction();
        $invitation->update(['details' => array_replace($invitation->details, ['title' => 'Tidak jadi disimpan'])]);
        Invitation::factory()->create();
        DB::rollBack();
        $this->assertSame(0, $admin->notifications()->where('type', AdminCustomerActivity::class)->count());
    }

    public function test_customer_activities_share_the_order_inbox_and_open_only_for_their_recipient(): void
    {
        [$admin, $other] = User::factory()->count(2)->create(['is_admin' => true])->all();
        $customer = User::factory()->create(['name' => '<script>customer</script>']);
        $invitation = Invitation::factory()->create(['user_id' => $customer->id]);
        $invitation->update(['media' => [['kind' => 'photo', 'path' => 'invitations/private-photo.jpg']]]);
        $activity = $admin->notifications()->where('type', AdminCustomerActivity::class)->latest('id')->first();
        $this->assertNotNull($activity);
        $response = $this->asAdmin($admin)->getJson(route('admin.notifications.feed'))->assertOk()->assertJsonPath('unread_count', 3)->assertJsonCount(3, 'items');
        $this->assertSame('Undangan diperbarui', $response->json('items.0.title'));
        $this->assertStringContainsString('Media undangan', $response->json('items.0.description'));
        $this->assertStringContainsString('&lt;script&gt;', $response->json('inbox_html'));
        $this->assertStringNotContainsString('<script>', $response->json('inbox_html'));
        $this->assertStringNotContainsString('private-photo.jpg', $response->getContent());
        $this->assertStringNotContainsString($customer->email, $response->getContent());
        $this->asAdmin($other)->post(route('admin.notifications.open', $activity->id))->assertNotFound();
        $this->asAdmin($admin)->post(route('admin.notifications.open', $activity->id))->assertRedirect(route('admin.section', ['section' => 'orders', 'q' => $invitation->order->reference]));
        $this->assertNotNull($activity->fresh()->read_at);
        $this->get(route('admin.notifications.index'))->assertOk()->assertSee('Undangan diperbarui');
    }

    public function test_review_submissions_and_revisions_notify_admins_and_open_the_review_area(): void
    {
        $invitation = Invitation::factory()->create(['first_published_at' => now(), 'published_at' => now()]);
        $admin = User::factory()->create(['is_admin' => true]);
        $fixtureDirectory = storage_path('framework/testing/admin-customer-activity');
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $html = $this->asAdmin($admin)->get('/admin/orders')->assertOk()->getContent();
            $this->writeVisualFixture($fixtureDirectory.'/orders.html', $html);
            file_put_contents($fixtureDirectory.'/initial.json', $this->getJson('/admin/notifications/feed')->assertOk()->getContent());
        }
        $input = ['display_name' => 'Sari dan Liber', 'rating' => 5, 'text' => 'Tim Rimba membantu persiapan pernikahan kami.', 'consent' => '1'];
        $this->actingAs($invitation->user, 'web')->post(route('reviews.store', $invitation), $input)->assertRedirect(route('dashboard').'#review')->assertSessionHasNoErrors();
        $activity = $admin->notifications()->where('type', AdminCustomerActivity::class)->sole();
        $this->assertSame('review_submitted', $activity->data['event']);
        $this->assertArrayNotHasKey('text', $activity->data);
        $this->post(route('reviews.store', $invitation), array_replace($input, ['rating' => 4]))->assertRedirect(route('dashboard').'#review')->assertSessionHasNoErrors();
        $this->assertSame(2, $admin->notifications()->where('type', AdminCustomerActivity::class)->count());
        $this->assertSame('review_updated', $admin->notifications()->where('type', AdminCustomerActivity::class)->latest('id')->first()->data['event']);
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $data = $this->asAdmin($admin)->getJson('/admin/notifications/feed')->assertOk()->getContent();
            file_put_contents($fixtureDirectory.'/updated.json', $data);
            $html = $this->get('/admin/notifications')->assertOk()->getContent();
            $this->writeVisualFixture($fixtureDirectory.'/history.html', $html);
        }

        $this->asAdmin($admin)->post(route('admin.notifications.open', $activity->id))->assertRedirect(route('admin.section', ['section' => 'reviews', 'status' => '']));
        $review = CustomerReview::sole();
        $this->patch(route('admin.reviews.moderate', $review), ['action' => 'approve', 'revision' => $review->revision])->assertRedirect();
        $this->assertSame(2, $admin->notifications()->where('type', AdminCustomerActivity::class)->count(), 'Admin moderation is not a customer submission.');
    }

    public function test_removing_a_guest_response_notifies_only_after_an_authorized_customer_action(): void
    {
        $invitation = Invitation::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $response = $invitation->responses()->create(['name' => 'Tamu', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Ucapan pribadi']);
        $this->assertSame(0, $admin->notifications()->where('type', AdminCustomerActivity::class)->count(), 'Guest responses are not customer edits.');
        $this->actingAs(User::factory()->create())->delete(route('responses.destroy', [$invitation, $response]))->assertNotFound();
        $this->assertSame(0, $admin->notifications()->where('type', AdminCustomerActivity::class)->count());
        $this->actingAs($invitation->user)->delete(route('responses.destroy', [$invitation, $response]))->assertRedirect();
        $activity = $admin->notifications()->where('type', AdminCustomerActivity::class)->sole();
        $this->assertSame('guest_response_deleted', $activity->data['event']);
        $this->assertStringNotContainsString('Ucapan pribadi', json_encode($activity->data));
        $this->assertDatabaseMissing('guest_responses', ['id' => $response->id]);
    }
}
