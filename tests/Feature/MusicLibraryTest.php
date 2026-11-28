<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\MusicTrack;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MusicLibraryTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_upload_a_track_but_customer_cannot(): void
    {
        Storage::fake('local');
        $admin = User::factory()->create(['is_admin' => true]);
        $this->asAdmin($admin)->post('/admin/music', ['name' => 'Lagu Pilihan', 'music' => UploadedFile::fake()->create('song.mp3', 100, 'audio/mpeg')])->assertRedirect();
        $track = MusicTrack::first();
        Storage::disk('local')->assertExists($track->path);
        Auth::guard('admin')->logout();
        $this->actingAs(User::factory()->create(), 'web')->post('/admin/music', [])->assertRedirect('/admin/login');
    }

    public function test_base_package_can_choose_a_library_track(): void
    {
        $track = MusicTrack::factory()->create();
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->put('/invitations/'.$invitation->id, ['title' => 'Hari Kami', 'bride' => 'Sari', 'groom' => 'Liber', 'theme_id' => $invitation->theme_id, 'music_track_id' => $track->id])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertEquals($track->id, $invitation->fresh()->details['music_track_id']);
    }

    public function test_a_database_failure_removes_the_uploaded_music_file(): void
    {
        Storage::fake('local');
        $admin = User::factory()->create(['is_admin' => true]);
        MusicTrack::creating(function (): void {
            throw new \RuntimeException('Simulated music write failure');
        });

        try {
            $this->asAdmin($admin)->post('/admin/music', [
                'name' => 'Lagu Pilihan', 'music' => UploadedFile::fake()->create('song.mp3', 100, 'audio/mpeg'),
            ])->assertServerError();
        } finally {
            MusicTrack::flushEventListeners();
        }

        $this->assertDatabaseCount('music_tracks', 0);
        $this->assertSame([], Storage::disk('local')->allFiles('music'));
    }
}
