<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\InvitationPresentation;
use App\Services\InvitationThemeConfig;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class InvitationSectionVisibilityTest extends TestCase
{
    use RefreshDatabase;

    private function master(string $key = 'pinto-seulanga-scroll'): Invitation
    {
        $this->artisan('rimba:themes-sync', ['--theme' => [$key]])->assertSuccessful();
        $invitation = Invitation::factory()->for(Theme::where('slug', $key)->firstOrFail())->create(['published_at' => now()]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = ['photos' => null, 'story' => true, 'custom_style' => true, 'custom_music' => true, 'video' => true];
        $invitation->order->update(['plan_snapshot' => $snapshot]);

        return $invitation;
    }

    private function bridge(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $node = $document->getElementById('rimba-renderer-config');
        $this->assertNotNull($node);

        return json_decode($node->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_editor_offers_native_switches_for_public_sections_including_separate_ceremony_and_reception(): void
    {
        $invitation = $this->master();

        $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();

        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        foreach (['cover', 'greeting', 'couple', 'akad', 'resepsi', 'gallery', 'lovestory', 'dresscode', 'video', 'gift', 'rsvp', 'rundown', 'turut', 'closing'] as $id) {
            $query = '//form[@data-invitation-form]//input[@type="checkbox" and @role="switch" and @name="section_visibility['.$id.']" and @checked]';
            $this->assertSame(1, $finder->query($query)->length, $id);
            $this->assertSame(1, $finder->query('//input[@type="hidden" and @name="section_visibility['.$id.']" and @value="0"]')->length, $id);
        }
        foreach (['template', 'style', 'sound', 'responses'] as $id) {
            $this->assertSame(0, $finder->query('//*[@id="'.$id.'"]//input[@data-section-toggle]')->length);
        }
        $this->assertSame(1, $finder->query('//*[@id="style"]//input[@data-theme-colors-toggle]')->length);
        $this->assertSame(2, $finder->query('//*[@id="event"]//input[@data-section-toggle]')->length);
    }

    public function test_off_and_on_persist_without_removing_content_and_apply_to_native_preview_and_public_reader(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'media' => [['kind' => 'photo', 'path' => 'invitations/test/photo.jpg']]]);
        $before = $invitation->details;
        $media = $invitation->media;
        $off = array_fill_keys(['cover', 'greeting', 'couple', 'akad', 'gallery', 'rsvp', 'closing'], '0');

        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $before + ['section_visibility' => $off])->assertRedirect()->assertSessionHasNoErrors();

        $this->assertSame(array_fill_keys(array_keys($off), false), $invitation->fresh()->details['section_visibility']);
        $this->assertSame($media, $invitation->fresh()->media);
        $this->assertSame($before, array_diff_key($invitation->fresh()->details, ['section_visibility' => true]));
        foreach ([route('invitations.preview', $invitation), route('invitations.show', $invitation->slug).'?_rimba_reader=1'] as $url) {
            $response = $this->get($url)->assertOk();
            foreach (array_keys($off) as $id) {
                $response->assertDontSee('data-section-id="'.$id.'"', false);
            }
            $response->assertDontSee('invitation-cover-copy', false)->assertDontSee('invitation-person', false)->assertDontSee('action="'.route('rsvp.store', $invitation->slug).'"', false);
        }

        $this->put(route('invitations.update', $invitation), $before + ['section_visibility' => array_fill_keys(array_keys($off), '1')])->assertRedirect()->assertSessionHasNoErrors();
        $this->get(route('invitations.preview', $invitation))->assertOk()->assertSee('data-section-id="gallery"', false)->assertSee('data-section-id="rsvp"', false);
        $this->assertSame($media, $invitation->fresh()->media);
    }

    public function test_disabled_sections_show_the_switch_before_the_hidden_form_and_preserve_values_during_save(): void
    {
        $invitation = $this->master();
        $invitation->update(['details' => array_replace($invitation->details, ['section_visibility' => ['cover' => false, 'couple' => false, 'gallery' => false]])]);
        $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        foreach (['cover', 'couple', 'gallery'] as $id) {
            $this->assertSame(1, $finder->query('//*[@id="'.$id.'"]/*[contains(@class,"invitation-section-body")]/fieldset[1][@data-section-visibility-controls]')->length);
            $this->assertSame(1, $finder->query('//*[@id="'.$id.'"]//fieldset[@data-section-fields and @hidden and @inert and not(@disabled)]')->length);
            $this->assertSame(1, $finder->query('//*[@id="'.$id.'"]//input[@data-section-toggle and not(@disabled)]')->length);
        }
        foreach (['title', 'bride', 'groom'] as $name) {
            $input = $finder->query('//input[@name="'.$name.'" and not(@disabled)]')->item(0);
            $this->assertNotNull($input);
            $this->assertSame($invitation->details[$name], $input->getAttribute('value'));
        }
        $before = $invitation->details;
        $core = array_intersect_key($before, array_flip(['title', 'bride', 'groom']));
        $core['title'] = 'Judul baru meskipun sampul nonaktif';
        $this->put(route('invitations.update', $invitation), $core + ['section_visibility' => ['cover' => '0', 'couple' => '0', 'gallery' => '0']])->assertSessionHasNoErrors();
        $this->assertSame(array_replace($before, ['title' => $core['title']]), $invitation->fresh()->details);
    }

    public function test_saved_master_switches_hide_the_opening_gate_and_update_live_preview_without_persisting_unsaved_changes(): void
    {
        $invitation = $this->master();
        $input = $invitation->details + ['section_visibility' => ['cover' => '0', 'greeting' => '0', 'rsvp' => '0']];

        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $input)->assertRedirect()->assertSessionHasNoErrors();
        $published = $this->get(route('invitations.show', $invitation->slug))->assertOk()->assertDontSee('data-react-opening', false);

        $settings = $this->bridge($published->getContent());
        foreach (['cover', 'greeting', 'rsvp'] as $id) {
            $this->assertFalse($settings['config']['sections']['enabled'][$id]);
        }
        $this->assertStringNotContainsString(' inert ', $published->getContent());
        $saved = $invitation->fresh()->getAttributes();
        $live = $this->post(route('invitations.preview.live', $invitation), array_replace($invitation->fresh()->details, ['section_visibility' => ['cover' => '1', 'rsvp' => '1']]))->assertOk();
        $settings = $this->bridge($live->getContent());
        $this->assertTrue($settings['config']['sections']['enabled']['cover']);
        $this->assertTrue($settings['config']['sections']['enabled']['rsvp']);
        $this->assertFalse($settings['config']['sections']['enabled']['greeting']);
        $this->assertSame($saved, $invitation->fresh()->getAttributes());
        if (getenv('RIMBA_SECTION_VISIBILITY_FIXTURES') === '1') {
            $directory = storage_path('framework/testing/section-visibility');
            File::ensureDirectoryExists($directory);
            $this->writeVisualFixture($directory.'/editor.html', $this->get(route('invitations.edit', $invitation))->assertOk()->getContent());
            File::put($directory.'/saved-off.html', $this->get(route('invitations.preview', $invitation))->assertOk()->getContent());
            File::put($directory.'/preview-on.html', $live->getContent());
        }
    }

    public function test_every_catalog_master_applies_visibility_after_computing_its_own_section_configuration(): void
    {
        $invitation = Invitation::factory()->create();
        $data = app(InvitationPresentation::class)->data($invitation);
        $data['invitation'] = $invitation;
        $data['details']['section_visibility'] = array_fill_keys(['cover', 'hero', 'greeting', 'couple', 'countdown', 'akad', 'resepsi', 'location', 'lovestory', 'dresscode', 'gallery', 'video', 'rsvp', 'wishes', 'gift', 'extras', 'rundown', 'turut', 'guestinfo', 'closing'], false);

        foreach (array_keys(app(WorkspaceThemeCatalog::class)->choices()) as $key) {
            $theme = Theme::factory()->make(['template_package' => ['source' => 'digitalrimba', 'theme_id' => $key]]);
            $config = app(InvitationThemeConfig::class)->fromData($theme, $data, $invitation);
            foreach ($config['sections']['enabled'] as $id => $enabled) {
                $this->assertFalse($enabled, $key.':'.$id);
            }
        }
    }

    #[TestWith([['gallery' => 'yes']])]
    #[TestWith([['gallery' => ['hidden']]])]
    #[TestWith([['unknown' => true]])]
    #[TestWith([['lovestory' => true]])]
    public function test_invalid_and_unpurchased_switches_are_rejected_without_changing_the_invitation(array $visibility): void
    {
        $invitation = Invitation::factory()->create();
        $before = $invitation->fresh()->getAttributes();

        $this->actingAs($invitation->user)->putJson(route('invitations.update', $invitation), $invitation->details + ['section_visibility' => $visibility])->assertUnprocessable();

        $this->assertSame($before, $invitation->fresh()->getAttributes());
    }

    public function test_partial_updates_preserve_previous_template_choices_and_another_customer_cannot_change_them(): void
    {
        $invitation = Invitation::factory()->create();
        $details = $invitation->details + ['section_visibility' => ['hero' => false, 'cover' => false]];
        $invitation->update(['details' => $details]);
        $input = array_replace($details, ['section_visibility' => ['gallery' => '0']]);

        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $input)->assertRedirect()->assertSessionHasNoErrors();

        $this->assertSame(['hero' => false, 'cover' => false, 'gallery' => false], $invitation->fresh()->details['section_visibility']);
        $saved = $invitation->fresh()->getAttributes();
        $this->actingAs(User::factory()->create())->putJson(route('invitations.update', $invitation), $input)->assertNotFound();
        $this->assertSame($saved, $invitation->fresh()->getAttributes());
    }

    public function test_basic_packages_can_hide_rsvp_without_being_offered_premium_inputs(): void
    {
        $invitation = Invitation::factory()->create();

        $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();

        $response->assertSee('name="section_visibility[rsvp]"', false)->assertDontSee('name="rsvp_deadline"', false)->assertDontSee('name="section_visibility[lovestory]"', false);
    }

    #[TestWith(['twilight-castle'])]
    #[TestWith(['modern-editorial-slideshow'])]
    #[TestWith(['prada-melati'])]
    #[TestWith(['insang-kencana'])]
    #[TestWith(['warm-narrative'])]
    #[TestWith(['pavilion-romance'])]
    public function test_automatically_inserted_video_sections_can_be_disabled_without_clearing_the_video(string $key): void
    {
        $invitation = $this->master($key);

        $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk()->assertSee('name="section_visibility[video]"', false);
        $this->put(route('invitations.update', $invitation), $invitation->details + ['video_url' => 'https://youtu.be/abcdefghijk', 'section_visibility' => ['video' => '0']])->assertRedirect()->assertSessionHasNoErrors();

        $settings = $this->bridge($this->get(route('invitations.preview', $invitation))->assertOk()->getContent());
        $this->assertFalse($settings['config']['sections']['enabled']['video']);
        $this->assertNull($settings['videoUrl']);
        $this->assertSame('https://www.youtube.com/watch?v=abcdefghijk', $invitation->fresh()->details['video_url']);

        $this->put(route('invitations.update', $invitation), array_replace($invitation->fresh()->details, ['section_visibility' => ['video' => '1']]))->assertRedirect()->assertSessionHasNoErrors();
        $visible = $this->bridge($this->get(route('invitations.preview', $invitation))->assertOk()->getContent());
        $this->assertNotNull($visible['videoUrl']);
    }
}
