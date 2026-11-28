<?php

namespace Tests\Feature;

use App\Models\Invitation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class CustomerWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_resume_targets_the_actual_missing_data_without_requiring_optional_sections(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->update(['details' => array_replace($invitation->details, ['venue' => '', 'story' => ''])]);
        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()
            ->assertSee('Lanjutkan pengisian')->assertSee('Lengkapi tanggal dan lokasi acara.')
            ->assertSee(route('invitations.edit', $invitation).'#event')->assertDontSee('Ulasan Anda');
        $this->assertStringContainsString('value="2"', $response->getContent());
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('screenshots'));
            File::put(storage_path('screenshots/customer-dashboard-incomplete-fixture.html'), $response->getContent());
        }
    }

    public function test_dashboard_focuses_on_the_invitation_and_separates_publication_from_payment(): void
    {
        config(['rimba.payments_enabled' => false]);
        $invitation = Invitation::factory()->create();
        $invitation->order->update(['status' => 'preview']);
        $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()
            ->assertSee('Draf')->assertSee('Periksa &amp; bagikan', false)->assertSee('Ganti Template')->assertSee('RSVP &amp; Ucapan', false)
            ->assertDontSee('Akses sementara')->assertDontSee('id="main-nav"', false)
            ->assertSee(route('invitations.edit', $invitation).'#responses');
        $this->withSession(['site_locale' => 'en'])->get('/dashboard')->assertOk()->assertSee('Draft')->assertSee('RSVP &amp; Wishes', false);
    }

    public function test_a_published_invitation_shows_a_guest_link_and_does_not_ask_to_publish_again(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'first_published_at' => now()]);
        $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk()
            ->assertSee('Terbit')->assertSee(route('invitations.show', $invitation->slug));
        $response = $this->get(route('invitations.edit', $invitation))->assertOk()
            ->assertSee('Perubahan yang disimpan langsung tampil pada undangan yang sudah terbit.')
            ->assertDontSee('Terbitkan Ulang');
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $this->assertSame(0, (new \DOMXPath($document))->query('//form[@action="'.route('invitations.publish', $invitation).'" and not(input[@name="_method"])]')->length);
    }

    #[TestWith([15, false, false, false, false])]
    #[TestWith([25, true, true, true, false])]
    #[TestWith([null, true, true, true, true])]
    public function test_editor_fields_follow_the_purchased_package_snapshot(?int $photos, bool $story, bool $video, bool $music, bool $style): void
    {
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits'] = ['photos' => $photos, 'story' => $story, 'video' => $video, 'custom_music' => $music, 'custom_style' => $style];
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $response = $this->actingAs($invitation->user, 'web')->get(route('invitations.edit', $invitation))->assertOk()
            ->assertSee('Data Pasangan')->assertSee('Akad/Pemberkatan &amp; Resepsi', false)->assertSee('Galeri Foto')->assertSee('Simpan Perubahan')
            ->assertDontSee('id="main-nav"', false);
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        foreach (['story' => $story, 'video_url' => $video, 'music' => $music, 'font_style' => $style] as $field => $available) {
            $this->assertSame($available ? 1 : 0, $xpath->query('//*[@name="'.$field.'"]')->length);
        }
        $this->assertSame($style ? count(config('rimba.invitation_palettes')) : 0, $xpath->query('//input[@name="theme_palette" and @type="radio"]')->length);
        $this->assertSame(0, $xpath->query('//input[@name="accent"]')->length);
        $this->assertSame(1, $xpath->query('//form[@data-invitation-form]')->length);
        $this->assertSame(0, $xpath->query('//form//form')->length);
        $response->assertSee($photos === null ? 'Foto tanpa batas jumlah' : '0 dari '.$photos.' foto digunakan');

        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            File::ensureDirectoryExists(storage_path('screenshots'));
            File::put(storage_path('screenshots/customer-editor-'.($photos ?? 'unlimited').'-fixture.html'), $response->getContent());
        }
    }

    public function test_invalid_details_keep_language_and_animation_and_open_the_section_with_an_error(): void
    {
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $details = $invitation->details;
        $details['animation'] = true;
        $invitation->update(['details' => $details]);
        $url = route('invitations.edit', $invitation);
        $this->actingAs($invitation->user, 'web')->from($url)->put(route('invitations.update', $invitation), [
            'title' => 'Judul belum disimpan', 'bride' => 'Sari', 'groom' => 'Liber', 'date' => 'invalid', 'language' => 'en', 'animation' => '0',
        ])->assertRedirect($url)->assertSessionHasErrors('date');

        $response = $this->withCookie(config('session.cookie'), session()->getId())->get($url)->assertOk()->assertSee('Judul belum disimpan');
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(1, $xpath->query('//select[@name="language"]/option[@value="en" and @selected]')->length);
        $this->assertSame(0, $xpath->query('//input[@name="animation" and @type="checkbox" and @checked]')->length);
        $this->assertSame(1, $xpath->query('//details[@id="event" and @open]')->length);
    }

    public function test_photo_removal_controls_belong_to_their_own_form_and_leave_the_editor_form_separate(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=');
        $path = UploadedFile::fake()->createWithContent('photo.png', $png)->store('invitations/'.$invitation->id, 'local');
        $invitation->update(['media' => [['kind' => 'photo', 'path' => $path]]]);
        $response = $this->actingAs($invitation->user, 'web')->get(route('invitations.edit', $invitation))->assertOk()
            ->assertSee('1 dari 15 foto digunakan')->assertSee('Sisa kuota: 14 foto.');

        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(1, $xpath->query('//button[@form="remove-media-0"]')->length);
        $this->assertSame(1, $xpath->query('//form[@id="remove-media-0" and @action="'.route('invitations.media.destroy', [$invitation, hash('sha256', $path)]).'"]/input[@name="_method" and @value="DELETE"]')->length);
        $this->assertSame(0, $xpath->query('//form[@data-invitation-form]//form')->length);
        $this->get(route('invitations.media', [$invitation, 0]))->assertOk();
    }
}
