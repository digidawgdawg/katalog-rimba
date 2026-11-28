<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class CustomerSectionEditorTest extends TestCase
{
    use RefreshDatabase;

    public function test_fields_live_in_their_matching_invitation_sections_and_share_one_save_form(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['roseraie-scroll']])->assertSuccessful();
        $invitation = Invitation::factory()->for(Theme::where('slug', 'roseraie-scroll')->firstOrFail())->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = ['photos' => null, 'story' => true, 'custom_style' => true, 'custom_music' => true, 'video' => true];
        $invitation->order->update(['plan_snapshot' => $snapshot]);

        $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        foreach ([
            'cover' => ['title', 'language', 'loading_text'],
            'greeting' => ['greeting_heading', 'greeting_text', 'bride', 'groom', 'bride_photo', 'groom_photo', 'bride_instagram'],
            'closing' => ['closing_heading', 'closing_text', 'closing_source'],
            'event' => ['date', 'time', 'venue', 'map_url', 'reception_time', 'reception_venue'],
            'gallery' => ['photos[]'], 'sound' => ['music', 'music_track_id'],
            'video' => ['video_url'], 'story' => ['story_chapters[0][chapter]'], 'dresscode' => ['dresscode'],
            'extras' => ['rundown_items[akad][0][time]', 'inviting'],
            'rsvp' => ['rsvp_deadline'], 'style' => ['font_style', 'theme_palette'],
        ] as $section => $fields) {
            foreach ($fields as $field) {
                $control = $finder->query('//*[@name="'.$field.'"]')->item(0);
                $this->assertNotNull($control, $field);
                $owner = $finder->query('ancestor::*[@data-invitation-section]', $control)->item(0);
                $this->assertSame($section, $owner?->getAttribute('id'), $field);
            }
        }
        $this->assertSame(1, $finder->query('//form[@data-invitation-form]')->length);
        $this->assertSame(0, $finder->query('//form//form')->length);
        $this->assertSame(1, $finder->query('//*[@data-editor-section-nav]')->length);
        $this->assertSame(1, $finder->query('//select[@data-editor-section-picker]')->length);
        $this->assertSame(1, $finder->query('//*[@id="responses"]/ancestor::*[contains(concat(" ",normalize-space(@class)," ")," editor-form ")]')->length);
        $this->assertSame(1, $finder->query('//*[@id="cover" and @open]')->length);
        $this->assertSame(0, $finder->query('//img[not(@src) or normalize-space(@src)=""]')->length);
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('screenshots'));
            File::put(storage_path('screenshots/customer-editor-master-fixture.html'), $response->getContent());
        }
    }

    public function test_lower_packages_do_not_offer_unavailable_sections_or_inputs(): void
    {
        $invitation = Invitation::factory()->create();

        $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        foreach (['video', 'story', 'dresscode', 'rundown', 'inviting', 'style', 'reception'] as $id) {
            $this->assertSame(0, $finder->query('//*[@data-invitation-section and @id="'.$id.'"]')->length, $id);
        }
        $this->assertSame(1, $finder->query('//*[@data-invitation-section and @id="cover"]')->length);
        $this->assertSame(1, $finder->query('//*[@id="rsvp"]//input[@role="switch"]')->length);
        $this->assertSame(0, $finder->query('//input[@name="rsvp_deadline"]')->length);
        $this->assertSame(1, $finder->query('//*[@data-invitation-section and @id="responses"]')->length);
    }

    public function test_gallery_upload_tiles_follow_remaining_shared_photo_quota(): void
    {
        foreach ([[null, 1], [5, 1], [2, 0]] as [$limit, $expectedSlots]) {
            $invitation = Invitation::factory()->create(['media' => [
                ['kind' => 'cover_photo', 'path' => 'cover.jpg'],
                ['kind' => 'photo', 'path' => 'gallery.jpg'],
                ['kind' => 'bride_photo', 'path' => 'bride.jpg'],
            ]]);
            $snapshot = $invitation->order->plan_snapshot;
            $snapshot['limits']['photos'] = $limit;
            $invitation->order->update(['plan_snapshot' => $snapshot]);

            $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();
            $document = new \DOMDocument;
            $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
            $finder = new \DOMXPath($document);
            $this->assertSame($expectedSlots, $finder->query('//*[@data-gallery-grid]//*[@data-gallery-file]')->length);
            $this->assertSame($expectedSlots, $finder->query('//*[@data-gallery-batch and @multiple and not(@name)]')->length);
            $this->assertSame(1, $finder->query('//*[@data-gallery-saved]')->length);
            $this->assertSame(1, $finder->query('//*[@data-gallery-saved]//button[@form="remove-media-1"]')->length);
            $this->assertSame(0, $finder->query('//*[@data-gallery-grid]//input[@multiple]')->length);
            $this->assertSame(0, $finder->query('//*[@data-gallery-grid]//img[@src=""]')->length);
            $response->assertSee('assets/editor-gallery.js');
            if ($expectedSlots === 0) {
                $response->assertSee('Kuota foto paket sudah terpakai');
            }
        }
    }
}
