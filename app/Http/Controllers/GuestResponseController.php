<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreGuestResponseRequest;
use App\Models\GuestResponse;
use App\Models\Invitation;
use App\Services\AdminCustomerActivities;
use App\Services\InvitationEditorWorkspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class GuestResponseController extends Controller
{
    public function store(StoreGuestResponseRequest $request, Invitation $invitation): RedirectResponse|JsonResponse
    {
        $response = $invitation->responses()->create($request->validated());
        if ($response->attendance === 'wish') {
            $message = 'Terima kasih. Ucapan Anda sudah dikirim kepada pasangan.';

            return $request->expectsJson()
                ? response()->json(['message' => $message], 201)
                : back()->with('status', $message);
        }
        if ($request->expectsJson()) {
            return response()->json(['message' => 'Konfirmasi kehadiran berhasil disimpan.'], 201);
        }

        return back()->with('status', 'Terima kasih. Konfirmasi dan ucapan Anda sudah disampaikan.');
    }

    public function destroy(Invitation $invitation, GuestResponse $response, AdminCustomerActivities $activities, InvitationEditorWorkspace $workspace): RedirectResponse
    {
        Gate::authorize('update', $invitation);
        abort_unless($response->invitation_id === $invitation->id, 404);
        DB::transaction(function () use ($invitation, $response, $activities): void {
            $response->delete();
            $activities->record($invitation, 'guest_response_deleted');
        });

        return $workspace->afterChange($invitation, 'responses')->with('status', 'Respons tamu dihapus.');
    }
}
