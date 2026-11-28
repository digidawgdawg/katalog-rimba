<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\InvitationTemplateContent;
use App\Services\InvitationThemeConfig;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TemplateSectionContentTest extends TestCase
{
    use RefreshDatabase;

    private function invitation(string $key, ?int $photos = 15): Invitation
    {
        $this->artisan('rimba:themes-sync', ['--theme' => [$key]])->assertSuccessful();
        $invitation = Invitation::factory()->for(Theme::where('slug', $key)->firstOrFail())->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = ['photos' => $photos, 'story' => true, 'video' => true, 'custom_style' => true, 'custom_music' => true];
        $invitation->order->update(['plan_snapshot' => $snapshot]);

        return $invitation;
    }

    private function photo(string $name): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='));
    }

    public function test_master_chapters_dresscode_and_both_agendas_survive_saving_and_preview(): void
    {
        Storage::fake('local');
        $invitation = $this->invitation('warm-narrative');
        $input = $invitation->details + [
            'story_chapters' => [
                ['chapter' => 'Pertemuan kami', 'year' => '2020', 'description' => 'Bertemu di perpustakaan.', 'visible' => '1'],
                ['chapter' => 'Lamaran', 'year' => '2025', 'description' => 'Memulai langkah bersama.', 'visible' => '1'],
                ['chapter' => 'Rahasia', 'year' => '', 'description' => 'Tidak ditampilkan.', 'visible' => '0'],
            ],
            'story_photo_2' => $this->photo('lamaran.png'),
            'dresscode_theme' => 'Busana bumi', 'dresscode' => 'Busana nyaman dan hangat.',
            'dresscode_colors' => [['hex' => '#C07830', 'name' => 'Copper']],
            'dresscode_avoid' => "Putih murni\nNeon",
            'rundown_items' => ['akad' => [['time' => '08:00', 'title' => 'Ijab kabul']], 'resepsi' => [['time' => '11:30', 'title' => 'Makan bersama']]],
        ];
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $input)->assertSessionHasNoErrors();
        $config = app(InvitationThemeConfig::class)->forInvitation($invitation->fresh());
        $this->assertCount(2, $config['loveStory']);
        $this->assertSame('Pertemuan kami', $config['loveStory'][0]['chapter']);
        $this->assertSame('', $config['loveStory'][0]['image']);
        $this->assertSame(route('invitations.media', [$invitation, 0]), $config['loveStory'][1]['image']);
        $this->assertSame('Busana bumi', $config['dressCode']['theme']);
        $this->assertSame(['Putih murni', 'Neon'], $config['dressCode']['avoid']);
        $this->assertSame('#C07830', $config['dressCode']['colors'][0]['hex']);
        $this->assertSame('11:30', $config['rundown']['resepsi'][0]['time']);
        $this->assertSame('Ijab kabul', $config['rundown']['akad'][0]['title']);
        $this->assertTrue($config['sections']['enabled']['rundown']);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['story'] = false;
        $snapshot['limits']['custom_style'] = false;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $limited = app(InvitationThemeConfig::class)->forInvitation($invitation->fresh());
        $this->assertSame([], $limited['loveStory']);
        $this->assertSame(['akad' => [], 'resepsi' => []], $limited['rundown']);
        $this->assertSame(['theme' => '', 'description' => '', 'colors' => [], 'avoid' => []], $limited['dressCode']);
    }

    public function test_new_nested_fields_are_validated_and_cannot_bypass_package_rights(): void
    {
        $invitation = $this->invitation('roseraie-scroll');
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $invitation->details + [
            'story_chapters' => [['chapter' => str_repeat('x', 151), 'visible' => '1']],
            'rundown_items' => ['resepsi' => [['time' => '25:99', 'title' => 'Makan']]],
        ])->assertSessionHasErrors(['story_chapters.0.chapter', 'rundown_items.resepsi.0.time']);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['story'] = false;
        $snapshot['limits']['custom_style'] = false;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->put(route('invitations.update', $invitation), $invitation->details + [
            'story_chapters' => [['chapter' => 'Tidak boleh']], 'dresscode_theme' => 'Formal',
            'dresscode_avoid' => 'Neon', 'rundown_items' => ['akad' => [['title' => 'Acara']]],
        ])->assertSessionHasErrors(['story_chapters', 'dresscode_theme', 'dresscode_avoid', 'rundown_items']);
    }

    public function test_dresscode_avoid_can_be_disabled_and_restored_without_deleting_the_advice(): void
    {
        $invitation = $this->invitation('warm-narrative');
        $invitation->update(['details' => array_replace($invitation->details, ['dresscode_theme' => 'Formal', 'dresscode_avoid' => "Putih pengantin\nNeon"])]);
        $core = array_intersect_key($invitation->details, array_flip(['title', 'bride', 'groom']));
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $core + ['dresscode_avoid_enabled' => '0'])->assertSessionHasNoErrors();
        $this->assertSame("Putih pengantin\nNeon", $invitation->fresh()->details['dresscode_avoid']);
        $this->assertSame([], app(InvitationThemeConfig::class)->forInvitation($invitation->fresh())['dressCode']['avoid']);
        $response = $this->get(route('invitations.edit', $invitation))->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $this->assertSame(1, (new \DOMXPath($document))->query('//*[@data-dresscode-avoid-fields and @hidden and @inert and not(@disabled)]')->length);
        $this->put(route('invitations.update', $invitation), $core + ['dresscode_avoid_enabled' => '1'])->assertSessionHasNoErrors();
        $this->assertSame(['Putih pengantin', 'Neon'], app(InvitationThemeConfig::class)->forInvitation($invitation->fresh())['dressCode']['avoid']);
    }

    public function test_dresscode_options_keep_validation_and_package_limits(): void
    {
        $invitation = $this->invitation('warm-narrative');
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $invitation->details + ['dresscode_avoid_enabled' => 'invalid'])->assertSessionHasErrors('dresscode_avoid_enabled');
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['story'] = false;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->put(route('invitations.update', $invitation), $invitation->details + ['dresscode_avoid_enabled' => '1'])->assertSessionHasErrors('dresscode_avoid_enabled');
    }

    public function test_selecting_no_dresscode_colors_stays_empty_after_reopening_the_editor(): void
    {
        $invitation = $this->invitation('warm-narrative');
        $invitation->update(['details' => array_replace($invitation->details, ['dresscode_colors' => [['hex' => '#A9BDA8', 'name' => 'Sage']]])]);
        $core = array_intersect_key($invitation->details, array_flip(['title', 'bride', 'groom']));
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $core + ['dresscode_colors' => ''])->assertSessionHasNoErrors();
        $this->assertSame([], app(InvitationThemeConfig::class)->forInvitation($invitation->fresh())['dressCode']['colors']);
        $document = new \DOMDocument;
        $document->loadHTML($this->get(route('invitations.edit', $invitation))->assertOk()->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        $this->assertSame(1, $finder->query('//select[@data-dresscode-color-count]/option[@value="0" and @selected]')->length);
        $this->assertSame(0, $finder->query('//fieldset[@data-dresscode-color-row and not(@disabled)]')->length);
        $this->assertSame(1, $finder->query('//input[@data-dresscode-empty and not(@disabled)]')->length);
    }

    public function test_editor_matches_master_chapter_count_and_palette_and_merges_event_fields(): void
    {
        $invitation = $this->invitation('warm-narrative');
        $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        $this->assertSame(4, $finder->query('//*[@data-story-chapter]')->length);
        $this->assertSame(0, $finder->query('//*[@data-invitation-section and @id="reception"]')->length);
        $this->assertSame(1, $finder->query('//*[@id="event"]//*[@name="reception_venue"]')->length);
        $this->assertSame(6, $finder->query('//*[@id="dresscode"]//input[@type="color"]')->length);
        $response->assertSee('Warm Earth Tones')->assertSee('#C07830', false)->assertSee('rundown_items[resepsi]', false);
        if (getenv('RIMBA_CUSTOMER_EDITOR_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('screenshots'));
            File::put(storage_path('screenshots/master-section-editor.html'), $response->getContent());
        }
    }

    public function test_nested_live_changes_do_not_save_until_submitted_and_then_reach_the_public_invitation(): void
    {
        $invitation = $this->invitation('roseraie-scroll');
        $invitation->update(['published_at' => now(), 'first_published_at' => now()]);
        $input = $invitation->details + [
            'story_chapters' => [['chapter' => 'Langkah kami', 'year' => '2022', 'description' => 'Teks khusus keluarga.', 'visible' => '1']],
            'rundown_items' => ['resepsi' => [['time' => '13:15', 'title' => 'Sambutan keluarga']]],
            'dresscode_theme' => 'Sage keluarga', 'dresscode' => 'Busana yang nyaman.', 'dresscode_avoid' => 'Neon',
        ];
        $extract = function (string $html): array {
            $document = new \DOMDocument;
            $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
            $script = $document->getElementById('rimba-renderer-config');
            $this->assertNotNull($script);

            return json_decode($script->textContent, true, flags: JSON_THROW_ON_ERROR)['config'];
        };
        $live = $extract($this->actingAs($invitation->user)->post(route('invitations.preview.live', $invitation), $input)->assertOk()->getContent());
        $this->assertSame('Langkah kami', $live['loveStory'][0]['chapter']);
        $this->assertSame('Sambutan keluarga', $live['rundown']['resepsi'][0]['title']);
        $this->assertArrayNotHasKey('story_chapters', $invitation->fresh()->details);
        $this->put(route('invitations.update', $invitation), $input)->assertSessionHasNoErrors();
        $public = $extract($this->get(route('invitations.show', $invitation->slug))->assertOk()->getContent());
        foreach (['loveStory', 'rundown', 'dressCode'] as $key) {
            $this->assertSame($live[$key], $public[$key]);
        }
    }

    public function test_each_master_accepts_its_own_story_dresscode_and_agenda_defaults(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $content = app(InvitationTemplateContent::class);
        foreach (Theme::all()->filter(fn (Theme $theme): bool => $theme->isWorkspace()) as $theme) {
            $invitation = Invitation::factory()->for($theme)->create();
            $snapshot = $invitation->order->plan_snapshot;
            $snapshot['limits'] = ['photos' => null, 'story' => true, 'custom_style' => true, 'video' => true];
            $invitation->order->update(['plan_snapshot' => $snapshot]);
            $sample = $content->schema($theme)['sample'];
            $input = $invitation->details + [
                'story_chapters' => $content->storyChapters($theme, $invitation->details),
                'dresscode_theme' => $sample['dressCode']['theme'],
                'dresscode' => $sample['dressCode']['description'],
                'dresscode_colors' => $sample['dressCode']['colors'],
                'dresscode_avoid' => implode("\n", $sample['dressCode']['avoid']),
                'rundown_items' => $content->agenda($theme, [], true),
            ];
            $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();
            $this->put(route('invitations.update', $invitation), $input)->assertSessionHasNoErrors();
            $config = app(InvitationThemeConfig::class)->forInvitation($invitation->fresh());
            $this->assertCount(count($sample['loveStory']), $config['loveStory'], $theme->slug);
            $this->assertSame($sample['dressCode']['colors'], $config['dressCode']['colors'], $theme->slug);
            $this->assertSame($input['rundown_items'], $config['rundown'], $theme->slug);
        }
    }

    public function test_customer_can_remove_both_agendas_or_keep_only_reception_and_legacy_text_stays_stored(): void
    {
        $invitation = $this->invitation('roseraie-scroll');
        $invitation->update(['details' => $invitation->details + ['rundown' => "08:00 Lama\n09:00 Acara lama"]]);
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), array_replace($invitation->details, [
            'rundown_items' => ['akad' => '', 'resepsi' => [4 => ['time' => '12:30', 'title' => 'Ramah tamah']]],
        ]))->assertSessionHasNoErrors();
        $saved = $invitation->fresh();
        $config = app(InvitationThemeConfig::class)->forInvitation($saved);
        $this->assertSame([], $config['rundown']['akad']);
        $this->assertSame([['time' => '12:30', 'title' => 'Ramah tamah']], $config['rundown']['resepsi']);
        $this->assertTrue($config['sections']['enabled']['extras']);
        $this->assertSame($invitation->details['rundown'], $saved->details['rundown']);
        $this->put(route('invitations.update', $saved), array_replace($saved->details, ['rundown_items' => ['akad' => '', 'resepsi' => '']]))->assertSessionHasNoErrors();
        $cleared = app(InvitationThemeConfig::class)->forInvitation($saved->fresh());
        $this->assertSame(['akad' => [], 'resepsi' => []], $cleared['rundown']);
        $this->assertFalse($cleared['sections']['enabled']['extras']);
    }

    public function test_empty_optional_copy_uses_each_master_default_instead_of_removing_the_section(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        foreach (Theme::all() as $theme) {
            $invitation = Invitation::factory()->for($theme)->create();
            $input = array_replace($invitation->details, ['greeting_heading' => ' ', 'greeting_text' => '', 'closing_heading' => '', 'closing_text' => '', 'closing_source' => '']);
            $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $input)->assertRedirect()->assertSessionHasNoErrors();
            $config = app(InvitationThemeConfig::class)->forInvitation($invitation->fresh());
            foreach (['greeting', 'closing'] as $section) {
                $this->assertNotSame('', trim($config[$section]['heading']), $theme->slug);
                $this->assertNotSame('', trim($config[$section]['text']), $theme->slug);
            }
        }
    }

    public function test_section_photos_are_private_replaceable_and_share_the_package_photo_quota(): void
    {
        Storage::fake('local');
        $invitation = $this->invitation('roseraie-scroll', 1);
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $invitation->details + ['closing_photo' => $this->photo('closing.png')])->assertSessionHasNoErrors();
        $old = $invitation->fresh()->media[0]['path'];
        $config = app(InvitationThemeConfig::class)->forInvitation($invitation->fresh());
        $this->assertCount(0, $config['gallery']);
        $this->assertSame(route('invitations.media', [$invitation, 0]), $config['sectionPhotos']['closing'][0]['src']);
        $this->get(route('invitations.media', [$invitation, 0]))->assertOk();
        $this->actingAs(User::factory()->create())->get(route('invitations.media', [$invitation, 0]))->assertNotFound();
        $this->actingAs($invitation->user);

        $this->put(route('invitations.update', $invitation), $invitation->details + ['story_photo' => $this->photo('story.png')])->assertSessionHasErrors('story_photo');
        Storage::disk('local')->assertExists($old);
        $this->put(route('invitations.update', $invitation), $invitation->details + ['closing_photo' => $this->photo('replacement.png')])->assertSessionHasNoErrors();
        Storage::disk('local')->assertMissing($old);
        $this->assertCount(1, $invitation->fresh()->media);
        Storage::disk('local')->assertExists($invitation->fresh()->media[0]['path']);
    }

    public function test_unsupported_photo_slots_and_lower_package_story_photos_are_rejected(): void
    {
        Storage::fake('local');
        $invitation = $this->invitation('soft-bloom');
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $invitation->details + ['closing_photo' => $this->photo('wrong.png')])->assertSessionHasErrors('closing_photo');
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['story'] = false;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->put(route('invitations.update', $invitation), $invitation->details + ['story_photo' => $this->photo('premium.png')])->assertSessionHasErrors('story_photo');
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_editor_places_embedded_profiles_and_photo_uploads_in_the_templates_actual_sections(): void
    {
        $invitation = $this->invitation('roseraie-scroll');
        $html = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk()->getContent();
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        foreach (['bride_photo' => 'greeting', 'cover_photo' => 'cover', 'story_photo' => 'story', 'closing_photo' => 'closing', 'rundown_items[akad][0][time]' => 'extras', 'inviting' => 'extras'] as $field => $section) {
            $node = $finder->query('//*[@name="'.$field.'"]')->item(0);
            $this->assertNotNull($node, $field);
            $this->assertSame($section, $finder->query('ancestor::*[@data-invitation-section]', $node)->item(0)->getAttribute('id'), $field);
        }
        $this->assertSame(0, $finder->query('//*[@data-invitation-section and @id="couple"]')->length);
        $this->assertStringContainsString('teks bawaan', $html);
        $this->assertStringNotContainsString('Boleh dikosongkan jika tidak ingin menampilkan judul salam.', $html);
    }

    public function test_custom_thank_you_and_story_copy_survive_saving_and_preview(): void
    {
        $invitation = $this->invitation('warm-narrative');
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $invitation->details + ['closing_heading' => 'Terima kasih sahabat', 'closing_text' => 'Kehadiranmu berarti bagi kami.', 'story_heading' => 'Pertemuan di kampus', 'story_year' => '2020', 'story' => 'Kisah pribadi kami.'])->assertSessionHasNoErrors();
        $config = app(InvitationThemeConfig::class)->forInvitation($invitation->fresh());
        $this->assertSame('Terima kasih sahabat', $config['closing']['heading']);
        $this->assertSame('Pertemuan di kampus', $config['loveStory'][0]['chapter']);
        $this->assertSame('2020', $config['loveStory'][0]['year']);

    }
}
