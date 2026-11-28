<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Services\InvitationPresentation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class InvitationYouTubeVideoTest extends TestCase
{
    use RefreshDatabase;

    private function invitation(bool $video = true): Invitation
    {
        $theme = Theme::factory()->create(['template_package' => ['source' => 'digitalrimba', 'theme_id' => 'amour-lace-scroll', 'version' => 1]]);
        $invitation = Invitation::factory()->for($theme)->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = ['photos' => null, 'video' => $video, 'story' => true, 'custom_music' => true, 'custom_style' => true];
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user);

        return $invitation;
    }

    private function assertYouTubePreview(string $html): void
    {
        preg_match('/id="rimba-renderer-config"[^>]*>(.*?)<\/script>/s', $html, $matches);
        $settings = json_decode($matches[1], true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame('https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0', $settings['videoUrl']);
        $this->assertTrue($settings['config']['sections']['enabled']['video']);
    }

    #[TestWith(['https://www.youtube.com/watch?v=M7lc1UVf-VE'])]
    #[TestWith(['https://youtu.be/M7lc1UVf-VE?si=share'])]
    #[TestWith(['https://m.youtube.com/watch?v=M7lc1UVf-VE&t=10'])]
    #[TestWith(['https://www.youtube.com/shorts/M7lc1UVf-VE'])]
    #[TestWith(['https://www.youtube.com/live/M7lc1UVf-VE'])]
    #[TestWith(['https://www.youtube-nocookie.com/embed/M7lc1UVf-VE'])]
    public function test_youtube_links_save_canonically_and_reach_draft_saved_and_public_previews(string $url): void
    {
        $invitation = $this->invitation();
        $data = $invitation->details + ['video_url' => $url];
        $this->assertYouTubePreview($this->post('/invitations/'.$invitation->id.'/preview', $data)->assertOk()->getContent());
        $this->put('/invitations/'.$invitation->id, $data)->assertSessionHasNoErrors();
        $this->assertSame('https://www.youtube.com/watch?v=M7lc1UVf-VE', $invitation->fresh()->details['video_url']);
        $this->assertYouTubePreview($this->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $this->post('/invitations/'.$invitation->id.'/publish')->assertSessionHasNoErrors();
        $this->assertYouTubePreview($this->get('/u/'.$invitation->slug)->assertOk()->getContent());
        $response = $this->get('/renderers/amour-lace-scroll')->assertOk();
        $this->assertStringContainsString('https://www.youtube-nocookie.com', $response->headers->get('Content-Security-Policy'));
    }

    #[TestWith(['https://www.youtube.com.evil.test/watch?v=M7lc1UVf-VE'])]
    #[TestWith(['https://www.youtube.com@evil.test/watch?v=M7lc1UVf-VE'])]
    #[TestWith(['http://www.youtube.com/watch?v=M7lc1UVf-VE'])]
    #[TestWith(['https://www.youtube.com/playlist?list=example'])]
    #[TestWith(['https://www.youtube.com/watch?v[]=M7lc1UVf-VE'])]
    #[TestWith(['https://www.youtube.com/watch?v=invalid'])]
    #[TestWith(['https://www.youtube.com:444/watch?v=M7lc1UVf-VE'])]
    #[TestWith(['javascript:alert(1)'])]
    public function test_invalid_links_cannot_replace_the_saved_video(string $url): void
    {
        $invitation = $this->invitation();
        $details = $invitation->details + ['video_url' => 'https://youtu.be/M7lc1UVf-VE'];
        $invitation->update(['details' => $details]);
        $this->put('/invitations/'.$invitation->id, array_replace($details, ['video_url' => $url]))->assertSessionHasErrors('video_url');
        $this->assertSame($details, $invitation->fresh()->details);
    }

    public function test_video_requires_the_order_entitlement_and_the_editor_only_requests_a_link(): void
    {
        $invitation = $this->invitation(false);
        $this->put('/invitations/'.$invitation->id, $invitation->details + ['video_url' => 'https://youtu.be/M7lc1UVf-VE'])->assertSessionHasErrors('video_url');
        $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertDontSee('name="video_url"', false);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['video'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->get('/invitations/'.$invitation->id.'/edit')->assertOk()->assertSee('name="video_url"', false)->assertDontSee('name="video"', false);
        $this->put('/invitations/'.$invitation->id, $invitation->details + ['video' => UploadedFile::fake()->create('film.mp4', 10, 'video/mp4')])->assertSessionHasErrors('video');
    }

    public function test_clearing_a_link_hides_the_video_and_legacy_uploads_only_remain_as_a_compatibility_fallback(): void
    {
        $invitation = $this->invitation();
        $invitation->update(['media' => [['kind' => 'video', 'path' => 'invitations/'.$invitation->id.'/legacy.webm']]]);
        $this->assertNotNull(app(InvitationPresentation::class)->data($invitation)['videoUrl']);
        $this->put('/invitations/'.$invitation->id, $invitation->details + ['video_url' => ''])->assertSessionHasNoErrors();
        $this->assertNull(app(InvitationPresentation::class)->data($invitation->fresh())['videoUrl']);
        $this->assertCount(1, $invitation->fresh()->media);
    }

    public function test_native_templates_embed_youtube_instead_of_requesting_it_as_a_video_file(): void
    {
        $invitation = $this->invitation();
        $invitation->theme->update(['template_package' => null]);
        $this->put('/invitations/'.$invitation->id, $invitation->details + ['video_url' => 'https://youtu.be/M7lc1UVf-VE'])->assertSessionHasNoErrors();
        $response = $this->get('/invitations/'.$invitation->id.'/preview')->assertOk();
        $response->assertSee('https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0', false)
            ->assertSee('allowfullscreen', false)
            ->assertDontSee('<video', false);
        $this->assertStringContainsString('https://www.youtube-nocookie.com', $response->headers->get('Content-Security-Policy'));
    }

    #[TestWith(['photos', true])]
    #[TestWith(['bride_photo', false])]
    #[TestWith(['groom_photo', false])]
    #[TestWith(['cover_photo', false])]
    #[TestWith(['story_photo', false])]
    #[TestWith(['closing_photo', false])]
    #[TestWith(['video_photo', false])]
    public function test_each_customer_photo_slot_accepts_twenty_megabytes_and_rejects_larger_files(string $field, bool $multiple): void
    {
        Storage::fake('local');
        $invitation = $this->invitation();
        $photo = fn (int $size): UploadedFile => UploadedFile::fake()->createWithContent('photo.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='))->size($size);
        $image = $photo(20480);
        $this->put('/invitations/'.$invitation->id, $invitation->details + [$field => $multiple ? [$image] : $image])->assertSessionHasNoErrors();
        $this->assertCount(1, $invitation->fresh()->media);
        $large = $photo(20481);
        $this->put('/invitations/'.$invitation->id, $invitation->details + [$field => $multiple ? [$large] : $large])->assertSessionHasErrors($multiple ? 'photos.0' : $field);
        $this->assertCount(1, $invitation->fresh()->media);
    }
}
