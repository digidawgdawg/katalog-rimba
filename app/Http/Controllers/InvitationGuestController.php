<?php

namespace App\Http\Controllers;

use App\Models\Invitation;
use App\Services\InvitationEditorWorkspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class InvitationGuestController extends Controller
{
    public function __construct(private InvitationEditorWorkspace $workspace) {}

    public function store(Request $request, Invitation $invitation): RedirectResponse
    {
        Gate::authorize('update', $invitation);
        $data = $request->validate(['name' => ['required', 'string', 'max:100'], 'special' => ['sometimes', 'boolean']]);
        DB::transaction(function () use ($invitation, $data): void {
            $locked = Invitation::lockForUpdate()->findOrFail($invitation->id);
            Gate::authorize('update', $locked);
            $guests = $locked->guest_list ?? [];
            if (count($guests) >= 500) {
                throw ValidationException::withMessages(['name' => 'Daftar maksimal 500 nama. Hapus nama yang tidak digunakan sebelum menambahkan tamu.']);
            }
            $guests[] = ['id' => (string) Str::uuid(), 'name' => $data['name'], 'special' => (bool) ($data['special'] ?? false)];
            $locked->update(['guest_list' => $guests]);
        });

        return $this->workspace->afterChange($invitation, 'share', explicitEditorRoute: true)->with('status', 'Nama tamu berhasil ditambahkan.');
    }

    public function destroy(Invitation $invitation, string $guest): RedirectResponse
    {
        Gate::authorize('update', $invitation);
        DB::transaction(function () use ($invitation, $guest): void {
            $locked = Invitation::lockForUpdate()->findOrFail($invitation->id);
            Gate::authorize('update', $locked);
            $guests = collect($locked->guest_list ?? []);
            abort_unless($guests->contains('id', $guest), 404);
            $locked->update(['guest_list' => $guests->reject(fn (array $row): bool => $row['id'] === $guest)->values()->all()]);
        });

        return $this->workspace->afterChange($invitation, 'share', explicitEditorRoute: true)->with('status', 'Nama tamu dihapus dari daftar.');
    }
}
