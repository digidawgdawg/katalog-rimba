<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\User;
use App\Services\InvitationPresentation;
use App\Services\InvitationThemeConfig;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InvitationEditorProfileTest extends TestCase
{
    use RefreshDatabase;

    private function photo(string $name): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='));
    }

    public function test_each_partner_has_a_separate_portrait_and_instagram_profile_without_consuming_gallery_quota(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['photos'] = 1;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $invitation->details + [
            'bride_full_name' => 'Sari Dewi', 'groom_full_name' => 'Liber Jaya',
            'bride_instagram' => '@sari.dewi', 'groom_instagram' => '@liber_jaya',
            'bride_photo' => $this->photo('bride.png'), 'groom_photo' => $this->photo('groom.png'), 'photos' => [$this->photo('gallery.png')],
        ])->assertRedirect()->assertSessionHasNoErrors();

        $invitation->refresh();
        $this->assertSame('sari.dewi', $invitation->details['bride_instagram']);
        $this->assertSame('liber_jaya', $invitation->details['groom_instagram']);
        $view = app(InvitationPresentation::class)->data($invitation);
        $this->assertCount(1, $view['photos']);
        $this->assertNotEmpty($view['portraits']['bride']);
        $this->assertNotEmpty($view['portraits']['groom']);
        $this->assertNotSame($view['photos'][0], $view['portraits']['bride']);
        $config = app(InvitationThemeConfig::class)->forInvitation($invitation);
        $this->assertSame($view['portraits']['bride'], $config['couple']['bride']['photo']);
        $this->assertSame('https://www.instagram.com/sari.dewi/', $config['couple']['bride']['instagram']);
        $this->get(route('invitations.preview', $invitation))->assertOk()->assertSee('https://www.instagram.com/liber_jaya/')->assertSee('Sari Dewi');
        $this->actingAs(User::factory()->create())->get($view['portraits']['bride'])->assertNotFound();
    }

    public function test_replacing_a_portrait_deletes_only_the_previous_portrait_file(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $invitation->details + ['bride_photo' => $this->photo('first.png'), 'photos' => [$this->photo('gallery.png')]])->assertSessionHasNoErrors();
        $oldPortrait = collect($invitation->fresh()->media)->firstWhere('kind', 'bride_photo');
        $gallery = collect($invitation->fresh()->media)->firstWhere('kind', 'photo');
        $this->put(route('invitations.update', $invitation), $invitation->details + ['bride_photo' => $this->photo('second.png')])->assertSessionHasNoErrors();
        $media = collect($invitation->fresh()->media);
        $this->assertCount(1, $media->where('kind', 'bride_photo'));
        Storage::disk('local')->assertMissing($oldPortrait['path']);
        Storage::disk('local')->assertExists($gallery['path']);
        Storage::disk('local')->assertExists($media->firstWhere('kind', 'bride_photo')['path']);
    }

    public function test_invalid_profile_and_portrait_input_are_rejected_without_changing_saved_content(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $invitation->details + [
            'bride_instagram' => 'https://attacker.example/profile', 'groom_photo' => UploadedFile::fake()->create('portrait.svg', 1, 'image/svg+xml'),
        ])->assertSessionHasErrors(['bride_instagram', 'groom_photo']);
        $this->assertSame([], $invitation->fresh()->media);
        $this->assertArrayNotHasKey('bride_instagram', $invitation->fresh()->details);
    }

    public function test_theme_palette_and_registered_fonts_require_package_rights(): void
    {
        $invitation = Invitation::factory()->create();
        $input = $invitation->details + ['theme_palette' => 'sage', 'font_style' => 'playfair-sc'];
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $input)->assertSessionHasErrors(['theme_palette', 'font_style']);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $this->put(route('invitations.update', $invitation), $input)->assertSessionHasNoErrors();
        $this->get(route('invitations.preview', $invitation))->assertOk()->assertSee('data-palette="sage"', false)->assertSee('--invite-bg:#f1f5ec', false);
        $this->put(route('invitations.update', $invitation), array_replace($input, ['font_style' => 'url(https://attacker.example)']))->assertSessionHasErrors('font_style');
    }

    public function test_editor_keeps_two_profiles_available_for_every_template_and_times_out_save_notifications(): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->withSession(['status' => 'Perubahan undangan berhasil disimpan.'])
            ->get(route('invitations.edit', $invitation))->assertOk()
            ->assertSee('name="bride_instagram"', false)->assertSee('name="groom_instagram"', false)
            ->assertSee('name="bride_photo"', false)->assertSee('name="groom_photo"', false)
            ->assertSee('name="bride_full_name"', false)->assertSee('data-auto-dismiss="5000"', false)
            ->assertDontSee('Tautan Instagram mempelai');
    }

    public function test_failed_save_keeps_field_errors_and_entered_values_after_the_notification_expires(): void
    {
        $invitation = Invitation::factory()->create();
        $url = route('invitations.edit', $invitation);
        $this->actingAs($invitation->user)->from($url)->put(route('invitations.update', $invitation), array_replace($invitation->details, [
            'bride' => '', 'groom_full_name' => 'Liber Jaya', 'groom_instagram' => 'https://www.instagram.com/liber_jaya/?source=app',
        ]))->assertRedirect($url)->assertSessionHasErrors('bride');
        $this->withCookie(config('session.cookie'), session()->getId())->get($url)->assertOk()->assertSee('data-auto-dismiss="5000"', false)
            ->assertSee('aria-invalid="true"', false)->assertSee('Periksa isian bagian ini.')->assertSee('value="Liber Jaya"', false)->assertSee('value="liber_jaya"', false);
    }

    public function test_a_replaced_portrait_cannot_delete_a_file_in_another_customers_directory(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $other = Invitation::factory()->create();
        $path = 'invitations/'.$other->id.'/private.png';
        Storage::disk('local')->put($path, 'Private photo');
        $invitation->update(['media' => [['kind' => 'bride_photo', 'path' => 'invitations/'.$invitation->id.'/../'.$other->id.'/private.png']]]);
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $invitation->details + ['bride_photo' => $this->photo('new.png')])->assertSessionHasNoErrors();
        Storage::disk('local')->assertExists($path);
    }

    public function test_clearing_a_partners_username_does_not_restore_the_legacy_shared_profile(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->update(['details' => $invitation->details + ['instagram' => 'https://www.instagram.com/oldprofile/', 'bride_instagram' => 'sari.dewi']]);
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), array_replace($invitation->details, ['bride_instagram' => '']))->assertSessionHasNoErrors();
        $response = $this->get(route('invitations.edit', $invitation))->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $this->assertSame('', $document->getElementById('invitation-bride_instagram')->getAttribute('value'));
        $this->assertSame('', app(InvitationThemeConfig::class)->forInvitation($invitation->fresh())['couple']['bride']['instagram']);
    }
}
