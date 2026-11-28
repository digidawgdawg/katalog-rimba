<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MinimalisTemplateIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function importTemplate(): Theme
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->post('/admin/themes/import', ['template_zip' => new UploadedFile(resource_path('template-starter/undangan-minimalis-rimba.zip'), 'undangan-minimalis-rimba.zip', null, null, true)])
            ->assertRedirect()->assertSessionHasNoErrors();

        return Theme::where('slug', 'minimalis-interaktif')->firstOrFail();
    }

    public function test_the_adapted_template_can_be_imported_previewed_and_displayed_in_the_catalogue(): void
    {
        $theme = $this->importTemplate();
        $this->assertFalse($theme->is_active);
        $this->invitationDocument('/admin/themes/'.$theme->id.'/preview')->assertOk()->assertSee('minimalis-cover')
            ->assertSee('Sari')->assertSee('Liber')->assertDontSee('invitation.json')->assertDontSee('fonts.googleapis.com');
        $this->invitationDocument('/preview/'.$theme->slug)->assertNotFound();
        $this->put('/admin/themes/'.$theme->id, ['name' => $theme->name, 'slug' => $theme->slug, 'category' => $theme->category, 'design' => $theme->design, 'is_active' => 1])
            ->assertRedirect()->assertSessionHasNoErrors();
        $this->get('/katalog?kategori=Minimalis')->assertOk()->assertSee('Minimalis Interaktif')
            ->assertSee(route('preview', $theme->slug))->assertSee($theme->coverUrl());
        $this->get($theme->coverUrl())->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->get(route('templates.asset', [$theme, 'style.css']))->assertOk()
            ->assertSee('.imported-template .minimalis-cover', false)->assertDontSee('fonts.googleapis.com');
        $this->invitationDocument('/preview/'.$theme->slug)->assertOk();
    }

    public function test_customers_edit_the_real_invitation_and_rsvp_is_saved_to_the_database(): void
    {
        $theme = $this->importTemplate();
        $theme->update(['is_active' => true]);
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $this->actingAs($invitation->user, 'web')->put('/invitations/'.$invitation->id.'/template', ['theme_id' => $theme->id])
            ->assertRedirect()->assertSessionHasNoErrors();
        $this->put('/invitations/'.$invitation->id, ['bride' => 'Nadia', 'groom' => 'Raka', 'title' => 'Hari Kami', 'date' => '2027-06-25', 'time' => '08:30', 'venue' => 'Gedung Kencana', 'bank_name' => 'Bank Pilihan', 'bank_number' => 'DEMO-REKENING', 'bank_holder' => 'Nadia'])
            ->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame($snapshot, $invitation->order->fresh()->plan_snapshot);
        $this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->assertSee('Nadia')->assertSee('Gedung Kencana')
            ->assertSee('DEMO-REKENING')->assertDontSee('1234567890')->assertDontSee('youtube.com');
        $this->put('/invitations/'.$invitation->id, ['bride' => 'Nadia', 'groom' => 'Raka', 'title' => 'Hari Kami', 'story' => 'Fitur belum termasuk'])
            ->assertSessionHasErrors('story');
        $invitation->refresh()->update(['published_at' => now()]);
        $this->invitationDocument('/u/'.$invitation->slug.'?to=Amel')->assertOk()->assertSee('Amel')
            ->assertSee(route('rsvp.store', $invitation->slug))->assertDontSee('localStorage');
        $this->post('/u/'.$invitation->slug.'/rsvp', ['name' => 'Amel', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Semoga bahagia selalu.'])
            ->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Amel', 'attendance' => 'yes', 'guests' => 2]);
        $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('Semoga bahagia selalu.');
    }
}
