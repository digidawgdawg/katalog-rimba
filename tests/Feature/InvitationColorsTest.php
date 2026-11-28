<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Services\InvitationAppearance;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class InvitationColorsTest extends TestCase
{
    use RefreshDatabase;

    private function invitation(bool $premium = true, string $slug = 'jardin-reverie-scroll'): Invitation
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $theme = Theme::where('slug', $slug)->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = $premium;
        $invitation->order->update(['plan_snapshot' => $snapshot]);

        return $invitation;
    }

    private function colors(): array
    {
        return ['bg' => '#faf1f3', 'surface' => '#ead8dd', 'text' => '#35232b', 'accent' => '#9c4361', 'floral' => '#b8587b', 'frame' => '#936e35'];
    }

    private function bridge(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);

        return json_decode($document->getElementById('rimba-renderer-config')->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_warisan_colors_reach_live_preview_saved_preview_and_public_invitation(): void
    {
        $invitation = $this->invitation();
        $input = $invitation->details + ['theme_colors_enabled' => '1', 'theme_colors' => $this->colors()];
        $this->actingAs($invitation->user);
        $editor = $this->get(route('invitations.edit', $invitation))->assertOk()->assertSee('name="theme_colors_enabled"', false)->assertSee('name="theme_colors[floral]"', false)->assertSee('name="theme_colors[frame]"', false);
        if (getenv('RIMBA_COLOR_FIXTURES') === '1') {
            $document = new \DOMDocument;
            $document->loadHTML($editor->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
            $section = $document->getElementById('style');
            $html = '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="http://127.0.0.1:8000/assets/rimba.css"><link rel="stylesheet" href="http://127.0.0.1:8000/assets/editor-workspace.css"><script defer src="http://127.0.0.1:8000/assets/invitation-editor.js"></script></head><body><main class="invitation-editor" style="max-width:740px;margin:auto;padding:20px"><form data-invitation-form>'.$document->saveHTML($section).'</form></main></body></html>';
            File::ensureDirectoryExists(storage_path('framework/testing/invitation-colors'));
            File::put(storage_path('framework/testing/invitation-colors/editor.html'), $html);
        }

        $live = $this->bridge($this->post(route('invitations.preview.live', $invitation), $input)->assertOk()->getContent());
        $this->assertArrayNotHasKey('theme_colors', $invitation->fresh()->details);
        $this->put(route('invitations.update', $invitation), $input)->assertRedirect()->assertSessionHasNoErrors();
        $saved = $this->bridge($this->get(route('invitations.preview', $invitation))->assertOk()->getContent());
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());

        $this->assertSame($this->colors(), $invitation->fresh()->details['theme_colors']);
        $this->assertSame($this->colors(), $saved['style']['customColors']);
        $this->assertSame('#faf1f3', $saved['style']['palette']['bg']);
        $this->assertSame('#9c4361', $saved['style']['palette']['gold']);
        $this->assertSame($live['style'], $saved['style']);
        $this->assertSame($public['style'], $saved['style']);
    }

    public function test_switching_colors_off_restores_original_art_and_keeps_the_saved_choices(): void
    {
        $invitation = $this->invitation();
        $invitation->update(['details' => $invitation->details + ['theme_colors_enabled' => true, 'theme_palette' => 'rose', 'accent' => '#ff0000', 'theme_colors' => $this->colors()]]);
        $this->actingAs($invitation->user);
        $this->put(route('invitations.update', $invitation), array_replace($invitation->details, ['theme_colors_enabled' => '0']))->assertSessionHasNoErrors();

        $style = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent())['style'];

        $this->assertNull($style['palette']);
        $this->assertNull($style['accent']);
        $this->assertNull($style['customColors']);
        $this->assertSame($this->colors(), $invitation->fresh()->details['theme_colors']);
    }

    #[TestWith(['jardin-reverie-scroll'])]
    #[TestWith(['warm-narrative'])]
    public function test_other_packages_cannot_submit_or_render_stored_premium_colors(string $slug): void
    {
        $invitation = $this->invitation(false, $slug);
        $original = $invitation->details;
        $input = $original + ['theme_colors_enabled' => '1', 'theme_colors' => $this->colors()];
        $this->actingAs($invitation->user);

        $this->put(route('invitations.update', $invitation), $input)->assertSessionHasErrors(['theme_colors_enabled', 'theme_colors']);
        $this->assertSame($original, $invitation->fresh()->details);
        $this->get(route('invitations.edit', $invitation))->assertOk()->assertDontSee('name="theme_colors_enabled"', false);
        $invitation->update(['details' => $input]);
        $style = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent())['style'];
        $this->assertNull($style['customColors']);
        $this->assertNull($style['palette']);
    }

    #[TestWith(['floral', 'url(https://example.test)'])]
    #[TestWith(['frame', '#fff;display:none'])]
    #[TestWith(['unknown', '#112233'])]
    public function test_unsafe_or_unknown_color_fields_are_rejected(string $key, string $value): void
    {
        $invitation = $this->invitation();
        $colors = array_replace($this->colors(), [$key => $value]);

        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $invitation->details + ['theme_colors_enabled' => '1', 'theme_colors' => $colors])->assertSessionHasErrors();

        $this->assertArrayNotHasKey('theme_colors', $invitation->fresh()->details);
    }

    public function test_legacy_palette_still_works_without_the_new_switch(): void
    {
        $appearance = app(InvitationAppearance::class)->forDetails(['theme_palette' => 'sage']);

        $this->assertSame('#f1f5ec', $appearance['palette']['bg']);
        $this->assertNull($appearance['customColors']);
    }

    public function test_invalid_palette_input_returns_validation_feedback_in_the_editor(): void
    {
        $invitation = $this->invitation();
        $this->actingAs($invitation->user)->from(route('invitations.edit', $invitation));

        $this->followingRedirects()->put(route('invitations.update', $invitation), $invitation->details + ['theme_palette' => ['unexpected']])->assertOk()->assertSee('field-error', false);

        $this->assertArrayNotHasKey('theme_palette', $invitation->fresh()->details);
    }

    public function test_warm_background_color_reaches_both_unsaved_preview_and_published_invitation(): void
    {
        $invitation = $this->invitation(true, 'warm-narrative');
        $colors = array_replace($this->colors(), ['bg' => '#b8d7e5', 'surface' => '#b6ccd6']);
        $input = $invitation->details + ['theme_colors_enabled' => '1', 'theme_colors' => $colors];
        $this->actingAs($invitation->user);

        $live = $this->bridge($this->post(route('invitations.preview.live', $invitation), $input)->assertOk()->getContent());
        $this->put(route('invitations.update', $invitation), $input)->assertSessionHasNoErrors();
        $response = $this->get('/u/'.$invitation->slug)->assertOk()->assertSee('assets/invitation-colors.js', false);
        $saved = $this->bridge($response->getContent());

        $this->assertSame($colors, $saved['style']['customColors']);
        $this->assertSame('#b8d7e5', $saved['style']['palette']['bg']);
        $this->assertTrue($saved['config']['entitlements']['customStyle'] ?? false);
        $this->assertSame($live['style'], $saved['style']);
    }

    #[TestWith(['Adat'])]
    #[TestWith(['Floral'])]
    public function test_warm_customer_can_check_the_opening_then_publish_the_same_colors(string $category): void
    {
        $invitation = $this->invitation(true, 'warm-narrative');
        $invitation->theme->update(['category' => $category]);
        $invitation->update(['published_at' => null]);
        $colors = array_replace($this->colors(), ['bg' => '#b8d7e5', 'surface' => '#dce8ec']);
        $input = $invitation->details + ['theme_colors_enabled' => '1', 'theme_colors' => $colors, 'section_visibility' => ['cover' => true]];
        $this->actingAs($invitation->user);
        $this->put(route('invitations.update', $invitation), $input)->assertRedirect()->assertSessionHasNoErrors();

        $full = $this->get(route('invitations.preview', $invitation))->assertOk()->assertSee('data-react-opening', false);
        $inline = $this->get(route('invitations.preview', [$invitation, '_rimba_editor' => 1]))->assertOk()->assertDontSee('data-react-opening', false);
        $live = $this->post(route('invitations.preview.live', $invitation), $input)->assertOk()->assertDontSee('data-react-opening', false);
        $this->assertNull($this->bridge($full->getContent())['rsvpEndpoint']);
        $this->assertSame('private', $this->bridge($inline->getContent())['mode']);
        $this->assertTrue($this->bridge($live->getContent())['config']['entitlements']['customStyle']);
        $changedColors = array_replace($colors, ['bg' => '#d9e4ca', 'floral' => '#755b9f']);
        $changes = $this->post(route('invitations.preview.live', $invitation), array_replace($input, ['theme_colors' => $changedColors]))->assertOk();
        $this->assertSame($changedColors, $this->bridge($changes->getContent())['style']['customColors']);
        $this->assertSame($colors, $invitation->fresh()->details['theme_colors']);

        $this->post(route('invitations.publish', $invitation))->assertRedirect()->assertSessionHasNoErrors();
        $this->assertNotNull($invitation->fresh()->published_at);
        $public = $this->get(route('invitations.show', [$invitation->slug, 'to' => 'Tamu Pengujian']))->assertOk()->assertSee('data-react-opening', false);
        $settings = $this->bridge($public->getContent());
        $this->assertSame('public', $settings['mode']);
        $this->assertTrue($settings['config']['entitlements']['customStyle']);
        $this->assertSame($colors, $settings['style']['customColors']);
        $this->assertSame($this->bridge($full->getContent())['style'], $settings['style']);
        $this->put(route('invitations.update', $invitation), array_replace($input, ['theme_colors_enabled' => '0']))->assertSessionHasNoErrors();
        $original = $this->get(route('invitations.show', $invitation->slug))->assertOk()->assertSee('data-react-opening', false);
        $this->assertNull($this->bridge($original->getContent())['style']['customColors']);

        if (getenv('RIMBA_COLOR_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('framework/testing/invitation-colors'));
            foreach (['published' => $public, 'preview' => $full, 'editor' => $inline, 'original' => $original, 'changes' => $changes] as $mode => $response) {
                $settings = $this->bridge($response->getContent());
                File::put(storage_path('framework/testing/invitation-colors/customer-'.$mode.'.json'), json_encode(['html' => $response->getContent(), 'settings' => $settings, 'frame' => $this->get($settings['url'])->assertOk()->getContent()], JSON_THROW_ON_ERROR));
            }
        }
    }
}
