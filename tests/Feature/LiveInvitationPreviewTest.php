<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class LiveInvitationPreviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_live_preview_renders_unsaved_details_without_changing_the_invitation_or_publication(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'first_published_at' => now()]);
        $original = $invitation->fresh()->getAttributes();
        $input = array_replace($invitation->details, ['bride' => 'Nadia', 'groom' => 'Raka', 'venue' => 'Taman Baru']);

        $response = $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/preview?to=Keluarga%20Joko', $input, ['Accept' => 'application/json'])
            ->assertOk()->assertSee('Nadia')->assertSee('Raka')->assertSee('Taman Baru')->assertSee('Keluarga Joko')
            ->assertDontSee('action="'.route('rsvp.store', $invitation->slug).'"', false)
            ->assertHeader('Cache-Control', 'no-store, private');

        $this->assertSame($original, $invitation->fresh()->getAttributes());
        if (getenv('RIMBA_LIVE_PREVIEW_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('screenshots/live-preview'));
            File::put(storage_path('screenshots/live-preview/preview.html'), $response->getContent());
            File::put(storage_path('screenshots/live-preview/editor.html'), $this->get(route('invitations.edit', $invitation))->assertOk()->getContent());
            File::put(storage_path('screenshots/live-preview/saved.html'), $this->get(route('invitations.preview', $invitation))->assertOk()->getContent());
            File::put(storage_path('screenshots/live-preview/csp.txt'), $response->headers->get('Content-Security-Policy'));
        }
    }

    public function test_live_preview_rejects_features_outside_the_purchased_package_even_after_admin_changes(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->order->plan->update(['limits' => ['story' => true, 'custom_style' => true]]);

        $this->actingAs($invitation->user)->postJson('/invitations/'.$invitation->id.'/preview', $invitation->details + ['story' => 'Cerita premium', 'accent' => '#123456'])
            ->assertUnprocessable()->assertJsonValidationErrors(['story', 'accent']);

        $this->assertArrayNotHasKey('story', $invitation->fresh()->details);
    }

    #[TestWith([false])]
    #[TestWith([true])]
    public function test_entitled_customers_can_preview_story_and_style_without_saving(bool $style): void
    {
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['story'] = true;
        $snapshot['limits']['custom_style'] = $style;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $input = $invitation->details + ['story' => 'Cerita yang belum disimpan'];
        if ($style) {
            $input += ['accent' => '#123456', 'font_style' => 'modern'];
        }

        $response = $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/preview', $input, ['Accept' => 'application/json'])
            ->assertOk()->assertSee('Cerita yang belum disimpan');

        if ($style) {
            $response->assertSee('--invite-color:#123456', false)->assertSee('data-font="modern"', false);
        }
        $this->assertArrayNotHasKey('story', $invitation->fresh()->details);
    }

    public function test_another_customer_cannot_preview_unsaved_content_for_an_invitation(): void
    {
        $invitation = Invitation::factory()->create();

        $this->actingAs(User::factory()->create())->postJson('/invitations/'.$invitation->id.'/preview', $invitation->details)->assertNotFound();
    }

    public function test_guests_and_unverified_customers_cannot_use_live_preview(): void
    {
        $invitation = Invitation::factory()->create();
        $this->postJson('/invitations/'.$invitation->id.'/preview', $invitation->details)->assertUnauthorized();
        $invitation->user->forceFill(['email_verified_at' => null])->save();

        $this->actingAs($invitation->user)->postJson('/invitations/'.$invitation->id.'/preview', $invitation->details)->assertForbidden();
    }

    #[TestWith(['pending', false])]
    #[TestWith(['paid', true])]
    public function test_unpaid_or_expired_invitations_cannot_use_live_preview(string $status, bool $expired): void
    {
        config(['rimba.payments_enabled' => true]);
        $invitation = Invitation::factory()->create(['expires_at' => $expired ? now()->subMinute() : null]);
        $invitation->order->update(['status' => $status]);

        $this->actingAs($invitation->user)->postJson('/invitations/'.$invitation->id.'/preview', $invitation->details)->assertForbidden();
    }

    public function test_guest_and_customer_text_are_escaped_and_guest_name_length_is_limited(): void
    {
        $invitation = Invitation::factory()->create();
        $input = array_replace($invitation->details, ['bride' => '<script>alert(1)</script>']);
        $url = '/invitations/'.$invitation->id.'/preview';

        $this->actingAs($invitation->user)->post($url.'?to='.urlencode('<img src=x onerror=alert(2)>'), $input, ['Accept' => 'application/json'])
            ->assertOk()->assertSee('<script>alert(1)</script>')->assertSee('<img src=x onerror=alert(2)>')
            ->assertDontSee('<script>alert(1)</script>', false)->assertDontSee('<img src=x onerror=alert(2)>', false);
        $this->postJson($url.'?to='.str_repeat('a', 101), $input)->assertUnprocessable()->assertJsonValidationErrors('to');
    }

    public function test_imported_templates_use_the_same_live_preview_renderer(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->post('/admin/themes/import', [
            'template_zip' => new UploadedFile(resource_path('template-starter/example.zip'), 'example.zip', null, null, true),
        ])->assertRedirect()->assertSessionHasNoErrors();
        $invitation = Invitation::factory()->create(['theme_id' => Theme::firstOrFail()->id]);

        $this->actingAs($invitation->user, 'web')->post('/invitations/'.$invitation->id.'/preview', array_replace($invitation->details, ['bride' => 'Nadia']), ['Accept' => 'application/json'])
            ->assertOk()->assertSee('external-cover-copy')->assertSee('Nadia')->assertDontSee('[[bride]]', false);

        $this->assertSame('Sari', $invitation->fresh()->details['bride']);
    }

    public function test_previewing_another_active_template_does_not_replace_the_saved_template(): void
    {
        $invitation = Invitation::factory()->create();
        $replacement = Theme::factory()->create(['design' => 'rose']);

        $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/preview', $invitation->details + ['theme_id' => $replacement->id], ['Accept' => 'application/json'])
            ->assertOk()->assertSee('data-design="rose"', false);

        $this->assertSame($invitation->theme_id, $invitation->fresh()->theme_id);
    }

    public function test_preview_cannot_switch_to_a_hidden_template(): void
    {
        $invitation = Invitation::factory()->create();
        $hidden = Theme::factory()->create(['is_active' => false]);

        $this->actingAs($invitation->user)->postJson('/invitations/'.$invitation->id.'/preview', $invitation->details + ['theme_id' => $hidden->id])
            ->assertUnprocessable()->assertJsonValidationErrors('theme_id');

        $this->assertSame($invitation->theme_id, $invitation->fresh()->theme_id);
    }

    public function test_preview_does_not_store_uploaded_files_or_accept_a_new_owner(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=');

        $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/preview', $invitation->details + [
            'photos' => [UploadedFile::fake()->createWithContent('preview.png', $png)], 'user_id' => 99999,
        ], ['Accept' => 'application/json'])->assertOk();

        $this->assertSame([], Storage::disk('local')->allFiles());
        $this->assertSame([], $invitation->fresh()->media);
        $this->assertSame($invitation->user_id, $invitation->fresh()->user_id);
    }

    public function test_editor_exposes_live_preview_and_guest_name_without_putting_it_in_the_save_form(): void
    {
        $invitation = Invitation::factory()->create();

        $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk()
            ->assertSee('Preview Langsung')->assertSee('Nama tamu untuk preview')->assertSee('data-live-invitation-preview', false);

        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $this->assertSame(0, (new \DOMXPath($document))->query('//form[@data-invitation-form]//*[@data-preview-guest]')->length);
    }
}
