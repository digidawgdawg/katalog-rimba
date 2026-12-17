<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class PrelaunchSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_deleting_photos_from_an_older_editor_never_deletes_a_different_photo(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $media = [];
        foreach (['first', 'second', 'third'] as $name) {
            $path = 'invitations/'.$invitation->id.'/'.$name.'.png';
            Storage::disk('local')->put($path, 'Disposable photo fixture');
            $media[] = ['path' => $path, 'kind' => 'photo'];
        }
        $invitation->update(['media' => $media]);
        $html = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk()->getContent();
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $firstAction = $document->getElementById('remove-media-0')->getAttribute('action');
        $secondAction = $document->getElementById('remove-media-1')->getAttribute('action');

        $this->delete($firstAction)->assertRedirect();
        $this->delete($secondAction)->assertRedirect();

        $this->assertSame([$media[2]], $invitation->fresh()->media);
        Storage::disk('local')->assertMissing([$media[0]['path'], $media[1]['path']]);
        Storage::disk('local')->assertExists($media[2]['path']);
        $this->delete($secondAction)->assertNotFound();
        Storage::disk('local')->assertExists($media[2]['path']);
    }

    public function test_hidden_gift_data_is_absent_from_public_payloads_but_remains_in_the_owners_editor(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['minimalis-burgundy']])->assertSuccessful();
        $invitation = Invitation::factory()->for(Theme::where('slug', 'minimalis-burgundy')->firstOrFail())->create(['published_at' => now()]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $details = $invitation->details + [
            'bank_name' => 'Fixture Bank', 'bank_holder' => 'Fixture Owner', 'bank_number' => '00000987654321',
            'gift_recipient' => 'Fixture Recipient', 'gift_address' => 'Fixture private delivery address',
            'section_visibility' => ['gift' => false],
        ];
        $invitation->update(['details' => $details]);

        $this->getJson(route('api.v1.invitations.show', $invitation->slug))->assertOk()
            ->assertJsonPath('content.sections.enabled.gift', false)
            ->assertJsonPath('content.bankAccounts', [])->assertJsonPath('content.giftShipping', null);
        $this->get(route('invitations.show', $invitation->slug))->assertOk()
            ->assertDontSee($details['bank_number'], false)->assertDontSee($details['gift_address'], false);
        $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk()
            ->assertSee($details['bank_number'], false)->assertSee($details['gift_address'], false);

        $this->assertSame($details, $invitation->fresh()->details);
    }

    #[TestWith(['rsvp.store', '2026-11-15', false])]
    #[TestWith(['rsvp.store', '2026-11-16', true])]
    #[TestWith(['api.v1.rsvp.store', '2026-11-15', false])]
    #[TestWith(['api.v1.rsvp.store', '2026-11-16', true])]
    public function test_rsvp_deadlines_are_enforced_on_both_endpoints_in_jakarta_time(string $route, string $deadline, bool $allowed): void
    {
        $this->travelTo(new \DateTimeImmutable('2026-11-16T00:10:00+07:00'));
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $invitation->update(['details' => $invitation->details + ['rsvp_deadline' => $deadline]]);

        $response = $this->postJson(route($route, $invitation->slug), ['name' => 'Fixture Guest', 'attendance' => 'yes', 'guests' => 1]);

        if ($allowed) {
            $response->assertCreated();
            $this->assertDatabaseCount('guest_responses', 1);
        } else {
            $response->assertUnprocessable()->assertJsonPath('errors.attendance.0', 'Konfirmasi kehadiran sudah ditutup.');
            $this->assertDatabaseCount('guest_responses', 0);
        }
    }

    #[TestWith(['rsvp.store'])]
    #[TestWith(['api.v1.rsvp.store'])]
    public function test_inactive_rsvp_stops_writes_until_the_owner_enables_it(string $route): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $invitation->update(['details' => $invitation->details + ['section_visibility' => ['rsvp' => false]]]);
        $responseUrl = route($route, $invitation->slug);
        $guest = ['name' => 'Fixture Guest', 'attendance' => 'yes', 'guests' => 1];

        $this->postJson($responseUrl, $guest)->assertUnprocessable()->assertJsonValidationErrors('attendance');
        $this->assertDatabaseCount('guest_responses', 0);

        $invitation->update(['details' => array_replace($invitation->details, ['section_visibility' => ['rsvp' => true]])]);
        $this->postJson($responseUrl, $guest)->assertCreated();
        $this->assertDatabaseCount('guest_responses', 1);
    }

    public function test_cors_rejects_a_foreign_origin_and_allows_the_configured_origin(): void
    {
        $headers = ['Origin' => 'https://foreign.example.test', 'Access-Control-Request-Method' => 'POST', 'Access-Control-Request-Headers' => 'content-type'];
        $response = $this->options('/api/v1/invitations/fixture/rsvp', [], $headers);
        $this->assertNotContains($response->headers->get('Access-Control-Allow-Origin'), ['*', $headers['Origin']]);

        $headers['Origin'] = rtrim(config('app.url'), '/');
        $this->options('/api/v1/invitations/fixture/rsvp', [], $headers)
            ->assertHeader('Access-Control-Allow-Origin', $headers['Origin'])
            ->assertHeaderMissing('Access-Control-Allow-Credentials');
    }

    #[TestWith(['native'])]
    #[TestWith(['minimalis-burgundy'])]
    public function test_closed_rsvp_forms_are_explained_in_native_and_react_readers(string $theme): void
    {
        $this->travelTo(new \DateTimeImmutable('2026-11-16T12:00:00+07:00'));
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        if ($theme !== 'native') {
            $this->artisan('rimba:themes-sync', ['--theme' => [$theme]])->assertSuccessful();
            $invitation->update(['theme_id' => Theme::where('slug', $theme)->firstOrFail()->id]);
        }
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['limits']['custom_style'] = true;
        $invitation->order->update(['plan_snapshot' => $snapshot]);
        $invitation->update(['details' => $invitation->details + ['rsvp_deadline' => '2026-11-15']]);

        $html = $this->get(route('invitations.show', [$invitation->slug, '_rimba_reader' => 1]))->assertOk()->getContent();
        $this->assertTrue(str_contains($html, 'Konfirmasi kehadiran sudah ditutup.'), 'The reader must explain the closed RSVP.');
        $this->assertFalse(str_contains($html, 'action="'.route('rsvp.store', $invitation->slug).'"'), 'A closed reader must not offer a working RSVP form.');
    }

    public function test_rsvp_visitors_behind_one_authenticated_proxy_have_independent_limits(): void
    {
        config(['services.rsvp_proxy.key' => str_repeat('fixture-only-', 4)]);
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $body = ['name' => 'Fixture Guest', 'attendance' => 'yes', 'guests' => 1];
        $url = route('api.v1.rsvp.store', $invitation->slug);
        $first = $this->proxyHeaders($invitation, str_repeat('a', 64), $body);
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson($url, $body, $first)->assertCreated();
        }
        $this->postJson($url, $body, $first)->assertTooManyRequests();

        $this->postJson($url, $body, $this->proxyHeaders($invitation, str_repeat('b', 64), $body))->assertCreated();
        $this->assertDatabaseCount('guest_responses', 6);
    }

    #[TestWith(['body'])]
    #[TestWith(['expired'])]
    #[TestWith(['partial'])]
    #[TestWith(['unconfigured'])]
    public function test_invalid_proxy_context_cannot_persist_an_rsvp(string $case): void
    {
        config(['services.rsvp_proxy.key' => str_repeat('fixture-only-', 4)]);
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $body = ['name' => 'Fixture Guest', 'attendance' => 'yes', 'guests' => 1];
        $headers = $this->proxyHeaders($invitation, str_repeat('a', 64), $body, $case === 'expired' ? -120 : 0);
        if ($case === 'body') {
            $body['name'] = 'Different Fixture';
        } elseif ($case === 'partial') {
            unset($headers['X-Rimba-Signature']);
        } elseif ($case === 'unconfigured') {
            config(['services.rsvp_proxy.key' => null]);
        }

        $this->postJson(route('api.v1.rsvp.store', $invitation->slug), $body, $headers)->assertForbidden();
        $this->assertDatabaseCount('guest_responses', 0);
    }

    /** @return array<string, string> */
    private function proxyHeaders(Invitation $invitation, string $visitor, array $body, int $offset = 0): array
    {
        $timestamp = (string) (now()->timestamp + $offset);

        return [
            'X-Rimba-Visitor' => $visitor,
            'X-Rimba-Timestamp' => $timestamp,
            'X-Rimba-Signature' => hash_hmac('sha256', $timestamp."\n".$invitation->slug."\n".$visitor."\n".json_encode($body, JSON_THROW_ON_ERROR), config('services.rsvp_proxy.key')),
        ];
    }
}
