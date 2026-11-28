<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class InvitationTest extends TestCase
{
    use RefreshDatabase;

    public function test_draft_is_private(): void
    {
        $invitation = Invitation::factory()->create();
        $this->get('/u/'.$invitation->slug)->assertNotFound();
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/edit')->assertNotFound();
    }

    public function test_unpaid_order_cannot_edit_or_publish(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->order->update(['status' => 'pending', 'paid_at' => null]);
        $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/edit')->assertForbidden();
        $this->post('/invitations/'.$invitation->id.'/publish')->assertForbidden();
        $this->assertNull($invitation->fresh()->first_published_at);
    }

    public function test_first_publication_starts_term_once(): void
    {
        $this->travelTo(now()->startOfSecond());
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/publish')->assertRedirect();
        $invitation->refresh();
        $first = $invitation->first_published_at->toISOString();
        $expiry = $invitation->expires_at->toISOString();
        $this->assertTrue($invitation->expires_at->equalTo(now()->addYear()));
        $this->travel(2)->days();
        $this->post('/invitations/'.$invitation->id.'/publish')->assertRedirect();
        $invitation->refresh();
        $this->assertSame($first, $invitation->first_published_at->toISOString());
        $this->assertSame($expiry, $invitation->expires_at->toISOString());
    }

    public function test_rsvp_requires_public_invitation(): void
    {
        $invitation = Invitation::factory()->create();
        $data = ['name' => 'Tamu', 'attendance' => 'yes', 'guests' => 2, 'message' => 'Selamat!'];
        $this->post('/u/'.$invitation->slug.'/rsvp', $data)->assertNotFound();
        $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/publish');
        $this->post('/u/'.$invitation->slug.'/rsvp', $data)->assertRedirect();
        $this->assertDatabaseHas('guest_responses', ['invitation_id' => $invitation->id, 'name' => 'Tamu', 'guests' => 2]);
    }

    public function test_a_hundred_year_package_can_be_published_beyond_2038(): void
    {
        $this->travelTo(Carbon::parse('2026-10-31 12:00:00'));
        $invitation = Invitation::factory()->create();
        $snapshot = $invitation->order->plan_snapshot;
        $snapshot['duration_years'] = 100;
        $invitation->order->update(['plan_snapshot' => $snapshot]);

        $this->actingAs($invitation->user)->post('/invitations/'.$invitation->id.'/publish')->assertRedirect()->assertSessionHasNoErrors();

        $this->assertSame('2126-10-31 12:00:00', $invitation->fresh()->expires_at->format('Y-m-d H:i:s'));
        $this->get('/u/'.$invitation->slug)->assertOk();
    }
}
