<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreGuestResponseRequest;
use App\Http\Resources\InvitationThemeResource;
use App\Models\Invitation;
use App\Services\InvitationThemeConfig;
use Illuminate\Http\JsonResponse;

class InvitationThemeApiController extends Controller
{
    public function show(Invitation $invitation, InvitationThemeConfig $config): JsonResponse
    {
        abort_unless($invitation->isPublic(), 404);

        return (new InvitationThemeResource([
            'slug' => $invitation->slug,
            'published_at' => $invitation->published_at->toIso8601String(),
            'content' => $config->forInvitation($invitation),
        ]))->response()->header('Cache-Control', 'no-store, private');
    }

    public function store(StoreGuestResponseRequest $request, Invitation $invitation): JsonResponse
    {
        $response = $invitation->responses()->create($request->validated());

        return response()->json(['message' => $response->attendance === 'wish' ? 'Ucapan berhasil disimpan.' : 'Konfirmasi kehadiran berhasil disimpan.'], 201);
    }
}
