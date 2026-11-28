<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\InvitationTextOverrides;
use App\Services\InvitationThemeConfig;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerEditorUsabilityTest extends TestCase
{
    use RefreshDatabase;

    public function test_editor_marks_save_requirements_and_separates_publication_requirements(): void
    {
        $invitation = Invitation::factory()->create();
        $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();
        $response->assertSee('Akad/Pemberkatan')->assertDontSee('Akad / acara utama')
            ->assertSee('Wajib diisi')->assertSee('Wajib sebelum terbit')->assertSee('data-editor-current-section', false);
        $dom = new \DOMDocument;
        $dom->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($dom);
        foreach (['title', 'bride', 'groom'] as $name) {
            $this->assertSame(1, $xpath->query('//input[@name="'.$name.'" and @required]')->length);
        }
        $this->assertSame(0, $xpath->query('//input[@name="date" and @required]')->length, 'Drafts can still be saved without a date.');
    }

    public function test_all_customer_editor_controls_have_resolvable_persistent_instructions(): void
    {
        $keys = ['warm-narrative', 'cherie-rouge-scroll', 'olive-vow-scroll'];
        $this->artisan('rimba:themes-sync', ['--theme' => $keys])->assertSuccessful();
        foreach ($keys as $key) {
            $invitation = Invitation::factory()->for(Theme::where('slug', $key)->firstOrFail())->create(['published_at' => now()]);
            $snapshot = $invitation->order->plan_snapshot;
            $snapshot['limits'] = ['photos' => null, 'story' => true, 'custom_style' => true, 'video' => true, 'custom_music' => true];
            $invitation->order->update(['plan_snapshot' => $snapshot]);
            $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();
            $document = new \DOMDocument;
            $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
            $finder = new \DOMXPath($document);
            $controls = $finder->query('//*[@data-invitation-editor]//input[not(@type="hidden") and not(@type="submit") and not(@type="button") and not(ancestor::template)] | //*[@data-invitation-editor]//select[not(ancestor::template)] | //*[@data-invitation-editor]//textarea[not(ancestor::template)]');
            foreach ($controls as $control) {
                $label = $key.': '.($control->getAttribute('name') ?: $control->getAttribute('id') ?: $control->getAttribute('type'));
                $references = preg_split('/\s+/', trim($control->getAttribute('aria-describedby')), flags: PREG_SPLIT_NO_EMPTY);
                $this->assertNotEmpty($references, 'Missing instructions for '.$label);
                $hasHelp = false;
                foreach ($references as $reference) {
                    $help = $document->getElementById($reference);
                    $this->assertNotNull($help, 'Broken instruction reference '.$reference.' for '.$label);
                    if ($help && str_starts_with($reference, 'invitation-') && str_ends_with($reference, '-hint')) {
                        $this->assertNotSame('Lengkapi informasi untuk bagian ini, lalu simpan perubahan.', trim($help->textContent), 'Use specific guidance for '.$label);
                    }
                    $hasHelp = $hasHelp || ($help && ! $help->hasAttribute('hidden') && trim($help->textContent) !== '');
                }
                $this->assertTrue($hasHelp, 'Instructions must not be only a placeholder or an empty error for '.$label);
            }
        }
    }

    public function test_dashboard_has_section_shortcuts_and_a_safe_share_entry_for_drafts(): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->get('/dashboard')->assertOk()
            ->assertSee('Bagikan Undangan')->assertSee('data-customer-section-menu', false)
            ->assertSee(route('invitations.edit', $invitation).'#share');
    }

    public function test_guest_names_are_saved_privately_and_other_customers_cannot_modify_them(): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->post(route('invitations.guests.store', $invitation), ['name' => 'Bapak Rudi & Keluarga', 'special' => '1'])->assertRedirect();
        $guest = $invitation->fresh()->guest_list[0];
        $this->assertSame('Bapak Rudi & Keluarga', $guest['name']);
        $this->assertTrue($guest['special']);
        $this->assertArrayNotHasKey('guest_list', $invitation->fresh()->toArray());
        $this->actingAs(User::factory()->create())->post(route('invitations.guests.store', $invitation), ['name' => 'Other'])->assertNotFound();
        $this->delete(route('invitations.guests.destroy', [$invitation, $guest['id']]))->assertNotFound();
        $this->assertCount(1, $invitation->fresh()->guest_list);
        $this->actingAs($invitation->user)->delete(route('invitations.guests.destroy', [$invitation, $guest['id']]))->assertRedirect();
        $this->assertSame([], $invitation->fresh()->guest_list);
    }

    public function test_guest_validation_preserves_the_existing_list_and_does_not_accept_invalid_types(): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->post(route('invitations.guests.store', $invitation), ['name' => '', 'special' => 'admin'])->assertSessionHasErrors(['name', 'special']);
        $this->assertEmpty($invitation->fresh()->guest_list);
    }

    public function test_master_text_overrides_are_scoped_validated_and_restorable(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['warm-narrative']])->assertSuccessful();
        $invitation = Invitation::factory()->for(Theme::where('slug', 'warm-narrative')->firstOrFail())->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = ['photos' => null, 'story' => true, 'custom_style' => true, 'custom_music' => true, 'video' => true];
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $copy = app(InvitationTextOverrides::class)->fields($invitation->theme);
        $this->assertNotEmpty($copy);
        $id = 't'.substr(hash('sha256', 'Buka Undangan'), 0, 16);
        $input = $invitation->details;
        $input['template_text'] = ['warm-narrative' => [$id => 'Mari merayakan bersama']];
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $input)->assertSessionHasNoErrors()->assertRedirect();
        $this->assertSame('Mari merayakan bersama', app(InvitationThemeConfig::class)->forInvitation($invitation->fresh())['textOverrides']['Buka Undangan']);
        $this->get(route('invitations.preview', $invitation))->assertOk()->assertSee('Mari merayakan bersama');
        $response = $this->get(route('invitations.edit', $invitation))->assertOk()->assertSee('Teks asli template')->assertSee('data-restore-copy', false);
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('framework/testing/editor-refreshed.html'), $response->getContent());
            $preview = $this->get(route('invitations.preview', $invitation))->assertOk();
            $this->writeVisualFixture(storage_path('framework/testing/preview-refreshed.html'), $preview->getContent());
            $dashboard = $this->get('/dashboard')->assertOk();
            $this->writeVisualFixture(storage_path('framework/testing/dashboard-refreshed.html'), $dashboard->getContent());
        }
        $input['template_text']['warm-narrative']['unknown'] = 'Other';
        $this->put(route('invitations.update', $invitation), $input)->assertSessionHasErrors('template_text.warm-narrative');
        unset($input['template_text']['warm-narrative']['unknown']);
        $input['template_text']['warm-narrative'][$id] = '';
        $this->put(route('invitations.update', $invitation), $input)->assertSessionHasNoErrors();
        $this->assertArrayNotHasKey('Buka Undangan', app(InvitationThemeConfig::class)->forInvitation($invitation->fresh())['textOverrides']);
    }

    public function test_guest_actions_require_an_authenticated_owner_with_an_active_invitation(): void
    {
        $invitation = Invitation::factory()->create();
        $this->post(route('invitations.guests.store', $invitation), ['name' => 'Tamu'])->assertRedirect(route('login'));
        $invitation->update(['expires_at' => now()->subDay()]);
        $this->actingAs($invitation->user)->post(route('invitations.guests.store', $invitation), ['name' => 'Tamu'])->assertForbidden();
        $this->assertEmpty($invitation->fresh()->guest_list);
    }

    public function test_guest_content_is_escaped_in_the_private_editor_and_sharing_controls(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $name = '<img src=x onerror=alert(1)>';
        $this->actingAs($invitation->user)->post(route('invitations.guests.store', $invitation), ['name' => $name])->assertRedirect();
        $this->get(route('invitations.edit', $invitation))->assertOk()->assertSee($name)->assertDontSee($name, false);
    }
}
