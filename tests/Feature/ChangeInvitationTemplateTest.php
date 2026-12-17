<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class ChangeInvitationTemplateTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_change_template_during_testing_without_changing_invitation_content(): void
    {
        config(['rimba.payments_enabled' => false]);
        $invitation = Invitation::factory()->create(['media' => [['kind' => 'photo', 'path' => 'invitations/existing.png']]]);
        $invitation->order->update(['status' => 'pending', 'paid_at' => null]);
        $originalDetails = $invitation->details;
        $originalMedia = $invitation->media;
        $originalOrder = $invitation->order->getAttributes();
        $replacement = Theme::factory()->create(['name' => 'Template Pengganti', 'design' => 'terracotta']);
        $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()->assertSee('Ganti Template');
        $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()
            ->assertSee('action="'.route('invitations.template', $invitation).'"', false);
        $this->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $replacement->id, 'title' => 'Jangan ubah isi', 'user_id' => 999])
            ->assertRedirect('/invitations/'.$invitation->id.'/edit#template')->assertSessionHasNoErrors();
        $this->assertSame($replacement->id, $invitation->fresh()->theme_id);
        $this->assertSame($originalDetails, $invitation->fresh()->details);
        $this->assertSame($originalMedia, $invitation->fresh()->media);
        $this->assertSame($originalOrder, $invitation->order->fresh()->getAttributes());
        $this->assertDatabaseHas('invitations', ['id' => $invitation->id, 'user_id' => $invitation->user_id, 'slug' => $invitation->slug]);
        $this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->assertSee('data-design="terracotta"', false);
        $this->get('/dashboard')->assertOk()->assertSee('Template Pengganti');
        $this->put('/invitations/'.$invitation->id, ['bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Judul baru'])
            ->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame($replacement->id, $invitation->fresh()->theme_id);
        $this->assertSame('Judul baru', $invitation->fresh()->details['title']);
    }

    public function test_inactive_and_missing_templates_are_rejected(): void
    {
        $invitation = Invitation::factory()->create();
        $inactive = Theme::factory()->create(['is_active' => false]);
        $this->actingAs($invitation->user, 'web')->putJson('/invitations/'.$invitation->id.'/template', ['theme_id' => $inactive->id])
            ->assertUnprocessable()->assertJsonValidationErrors('theme_id');
        $this->putJson('/invitations/'.$invitation->id.'/template', [])->assertUnprocessable()->assertJsonValidationErrors('theme_id');
        $this->assertSame($invitation->theme_id, $invitation->fresh()->theme_id);
    }

    public function test_dashboard_uses_the_selected_master_in_the_preview_after_saving_details(): void
    {
        config(['rimba.payments_enabled' => false]);
        $this->artisan('rimba:themes-sync', ['--theme' => ['noir-vow', 'minimalis-burgundy']])->assertSuccessful();
        $noir = Theme::where('slug', 'noir-vow')->firstOrFail();
        $burgundy = Theme::where('slug', 'minimalis-burgundy')->firstOrFail();
        $invitation = Invitation::factory()->for($noir)->create();

        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), [
            'bride' => 'Nadia Pelanggan',
            'groom' => 'Arif Pelanggan',
            'title' => 'Undangan Keluarga Nadia',
            '_editor_return' => 'dashboard',
            '_editor_section' => 'cover',
        ])->assertRedirect(route('dashboard').'#cover')->assertSessionHasNoErrors();

        $this->put(route('invitations.template', $invitation), [
            'theme_id' => $burgundy->id,
            '_editor_return' => 'dashboard',
        ])->assertRedirect(route('dashboard').'#template')->assertSessionHasNoErrors();

        $previewUrl = route('invitations.preview', [$invitation, '_rimba_editor' => 1]);
        $dashboard = $this->get(route('dashboard'))->assertOk()
            ->assertSee('data-current-id="'.$burgundy->id.'"', false)
            ->assertSee('data-dashboard-preview-src="'.$previewUrl.'"', false)
            ->assertSee('Undangan Keluarga Nadia');
        $preview = $this->get($previewUrl)->assertOk()
            ->assertSee('"templateId":"minimalis-burgundy"', false)
            ->assertSee('Nadia Pelanggan')
            ->assertSee('Arif Pelanggan');

        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('screenshots'));
            File::put(storage_path('screenshots/customer-dashboard-burgundy-fixture.html'), $dashboard->getContent());
            File::put(storage_path('screenshots/customer-preview-burgundy-fixture.html'), $preview->getContent());
        }
    }

    public function test_another_customer_cannot_change_the_template(): void
    {
        $invitation = Invitation::factory()->create();
        $replacement = Theme::factory()->create();
        $this->actingAs(User::factory()->create(), 'web')->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $replacement->id])->assertNotFound();
        $this->assertSame($invitation->theme_id, $invitation->fresh()->theme_id);
    }

    public function test_guests_and_unverified_customers_cannot_change_templates(): void
    {
        $invitation = Invitation::factory()->create();
        $this->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $invitation->theme_id])->assertRedirect('/login');
        $invitation->user->forceFill(['email_verified_at' => null])->save();
        $this->actingAs($invitation->user->fresh(), 'web')->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $invitation->theme_id])->assertRedirect('/email/verify');
    }

    public function test_unpaid_orders_in_normal_mode_and_expired_invitations_cannot_change_templates(): void
    {
        config(['rimba.payments_enabled' => true]);
        $invitation = Invitation::factory()->create();
        $invitation->order->update(['status' => 'pending', 'paid_at' => null]);
        $this->actingAs($invitation->user, 'web')->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $invitation->theme_id])->assertForbidden();
        config(['rimba.payments_enabled' => false]);
        $invitation->update(['expires_at' => now()->subDay()]);
        $this->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $invitation->theme_id])->assertForbidden();
    }
}
