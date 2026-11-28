<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InlineCustomerEditorTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_contains_one_real_editor_with_owned_fields_and_defers_the_preview(): void
    {
        $invitation = Invitation::factory()->create();
        $other = Invitation::factory()->create();
        $response = $this->actingAs($invitation->user)->get('/dashboard')->assertOk()
            ->assertSee('data-dashboard-editor', false)->assertSee('Tutup form');
        $dom = new \DOMDocument;
        $dom->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($dom);
        $this->assertSame(1, $xpath->query('//*[@data-invitation-editor]')->length);
        $this->assertSame(1, $xpath->query('//dialog[@data-dashboard-editor-dialog and not(@open) and @aria-labelledby="dashboard-editor-title"]')->length);
        $this->assertSame(1, $xpath->query('//*[@data-invitation-editor]/ancestor::dialog')->length);
        $this->assertSame(1, $xpath->query('//form[@data-invitation-form and @action="'.route('invitations.update', $invitation).'"]')->length);
        $this->assertSame(1, $xpath->query('//input[@name="bride"]')->length);
        $this->assertSame(1, $xpath->query('//h1')->length);
        $this->assertSame(0, $xpath->query('//form//form')->length);
        $this->assertSame(0, $xpath->query('//iframe[@src]')->length);
        $this->assertSame(1, $xpath->query('//iframe[@data-dashboard-preview-src]')->length);
        $response->assertDontSee(route('invitations.update', $other), false);
    }

    public function test_inline_save_keeps_the_customer_on_the_dashboard_and_does_not_store_navigation_metadata(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $input = $invitation->details + ['_editor_return' => 'dashboard', '_editor_section' => 'couple'];
        $input['bride'] = 'Nadia';
        $input['bride_photo'] = UploadedFile::fake()->createWithContent('portrait.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='));
        $this->actingAs($invitation->user)->from('/dashboard')->put(route('invitations.update', $invitation), $input)
            ->assertSessionHasNoErrors()->assertRedirect(route('dashboard').'#couple');
        $saved = $invitation->fresh();
        $this->assertSame('Nadia', $saved->details['bride']);
        $this->assertSame('bride_photo', $saved->media[0]['kind']);
        $this->assertArrayNotHasKey('_editor_return', $saved->details);
        $this->assertArrayNotHasKey('_editor_section', $saved->details);
    }

    public function test_template_and_guest_actions_return_to_their_inline_dashboard_section(): void
    {
        $invitation = Invitation::factory()->create();
        $theme = Theme::factory()->create();
        $this->actingAs($invitation->user)->put(route('invitations.template', $invitation), ['theme_id' => $theme->id, '_editor_return' => 'dashboard'])
            ->assertRedirect(route('dashboard').'#template');
        $this->assertSame($theme->id, $invitation->fresh()->theme_id);
        $this->post(route('invitations.guests.store', $invitation), ['name' => 'Bapak Rudi', '_editor_return' => 'dashboard'])
            ->assertRedirect(route('dashboard').'#share');
        $guest = $invitation->fresh()->guest_list[0];
        $this->delete(route('invitations.guests.destroy', [$invitation, $guest['id']]), ['_editor_return' => 'dashboard'])
            ->assertRedirect(route('dashboard').'#share');
    }

    public function test_validation_errors_can_be_corrected_in_the_dashboard_without_exposing_another_editor(): void
    {
        $invitation = Invitation::factory()->create();
        $input = array_replace($invitation->details, ['bride' => '', '_editor_return' => 'dashboard', '_editor_section' => 'couple']);
        $this->actingAs($invitation->user)->from('/dashboard')->followingRedirects()->put(route('invitations.update', $invitation), $input)
            ->assertOk()->assertSee('data-editor-errors="true"', false)->assertSee('Isi nama panggilan mempelai wanita.');
    }

    public function test_accounts_without_access_do_not_receive_editor_fields_and_redirect_metadata_does_not_grant_access(): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs(User::factory()->create())->get('/dashboard')->assertOk()->assertDontSee('data-invitation-editor', false);
        $this->put(route('invitations.update', $invitation), $invitation->details + ['_editor_return' => 'dashboard'])->assertNotFound();
        $invitation->update(['expires_at' => now()->subDay()]);
        $this->actingAs($invitation->user)->get('/dashboard')->assertOk()->assertDontSee('data-invitation-editor', false);
    }

    public function test_unverified_customers_do_not_receive_inline_editor_data(): void
    {
        $invitation = Invitation::factory()->create();
        $user = $invitation->user;
        $user->forceFill(['email_verified_at' => null])->save();
        $this->assertFalse($user->fresh()->hasVerifiedEmail());
        $this->actingAs($user->fresh())->get('/dashboard')->assertOk()->assertDontSee('data-invitation-editor', false);
    }

    public function test_inline_master_copy_and_response_pagination_are_bound_to_the_owned_invitation(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['warm-narrative']])->assertSuccessful();
        $invitation = Invitation::factory()->for(Theme::where('slug', 'warm-narrative')->firstOrFail())->create();
        for ($index = 0; $index < 21; $index++) {
            $invitation->responses()->create(['name' => 'Tamu '.($index + 1), 'attendance' => 'yes', 'guests' => 1]);
        }
        $response = $this->actingAs($invitation->user)->get('/dashboard?responses_page=2')->assertOk()
            ->assertSee('template_text[warm-narrative]', false)->assertSee('Teks asli template');
        $this->assertSame(1, $response->viewData('orders')->currentPage());
        $this->assertSame(2, $response->viewData('inlineEditor')['responses']->currentPage());
        $this->assertSame(1, $response->viewData('inlineEditor')['responses']->count());
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('framework/testing/dashboard-inline-editor.html'), $response->getContent());
        }
    }
}
