<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerMobileEditorTest extends TestCase
{
    use RefreshDatabase;

    private function invitation(): Invitation
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['roseraie-scroll']])->assertSuccessful();
        $invitation = Invitation::factory()->for(Theme::where('slug', 'roseraie-scroll')->firstOrFail())->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['story'] = true;
        $snapshot['limits']['custom_style'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);

        return $invitation;
    }

    public function test_customer_photo_controls_offer_device_photos_and_event_times_are_plain_text(): void
    {
        $invitation = $this->invitation();
        $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $finder = new \DOMXPath($document);
        foreach ($finder->query('//input[@data-portrait-file or @data-gallery-file or @data-gallery-batch]') as $input) {
            $this->assertSame('image/*', $input->getAttribute('accept'));
            $this->assertFalse($input->hasAttribute('capture'));
        }
        $this->assertGreaterThan(2, $finder->query('//input[@data-portrait-file or @data-gallery-file]')->length);
        $this->assertSame(0, $finder->query('//input[@type="time"]')->length);
        foreach (['time', 'reception_time', 'rundown_items[akad][0][time]'] as $name) {
            $input = $finder->query('//input[@name="'.$name.'"]')->item(0);
            $this->assertNotNull($input, $name);
            $this->assertSame('text', $input->getAttribute('type'));
            $this->assertSame('decimal', $input->getAttribute('inputmode'));
        }
        $response->assertSee('Pilih dari galeri')->assertSee('Ketik jam');
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('framework/testing/customer-mobile-editor/editor.html'), $response->getContent());
        }
    }

    public function test_manual_clock_formats_are_normalized_for_event_reception_and_agenda(): void
    {
        $invitation = $this->invitation();
        $this->actingAs($invitation->user);
        foreach (['09.30' => '09:30', '9:30' => '09:30', '9,30' => '09:30', '00.00' => '00:00', '23:59' => '23:59'] as $input => $expected) {
            $payload = array_replace($invitation->details, ['time' => $input, 'reception_time' => $input, 'rundown_items' => ['akad' => [['time' => $input, 'title' => 'Acara keluarga']], 'resepsi' => []]]);
            $this->put(route('invitations.update', $invitation), $payload)->assertRedirect()->assertSessionHasNoErrors();
            $details = $invitation->fresh()->details;
            $this->assertSame($expected, $details['time']);
            $this->assertSame($expected, $details['reception_time']);
            $this->assertSame($expected, $details['rundown_items']['akad'][0]['time']);
        }
    }

    public function test_invalid_manual_times_never_change_saved_details(): void
    {
        $invitation = $this->invitation();
        $this->actingAs($invitation->user);
        foreach (['24.00', '09.75', 'pagi', ['09.00']] as $invalid) {
            $payload = array_replace($invitation->details, ['time' => $invalid, 'reception_time' => $invalid, 'rundown_items' => ['akad' => [['time' => $invalid, 'title' => 'Akad']], 'resepsi' => []]]);
            $this->put(route('invitations.update', $invitation), $payload)->assertSessionHasErrors(['time', 'reception_time', 'rundown_items.akad.0.time']);
            $this->assertSame('09:00', $invitation->fresh()->details['time']);
        }
    }

    public function test_manual_times_work_in_live_preview_without_saving_them(): void
    {
        $invitation = $this->invitation();
        $this->actingAs($invitation->user)->post(route('invitations.preview.live', $invitation), array_replace($invitation->details, ['time' => '9.30']))
            ->assertOk()->assertViewHas('details', fn (array $details): bool => $details['time'] === '09:30');
        $this->assertSame('09:00', $invitation->fresh()->details['time']);
    }

    public function test_manual_time_input_does_not_unlock_reception_or_agenda_for_lower_packages(): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), array_replace($invitation->details, [
            'time' => '09.30', 'reception_time' => '10.30', 'rundown_items' => ['akad' => [['time' => '09.30', 'title' => 'Akad']]],
        ]))->assertSessionHasErrors(['reception_time', 'rundown_items']);
        $this->assertSame('09:00', $invitation->fresh()->details['time']);
    }
}
