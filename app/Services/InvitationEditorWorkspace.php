<?php

namespace App\Services;

use App\Models\Invitation;
use App\Models\MusicTrack;
use App\Models\Theme;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;

class InvitationEditorWorkspace
{
    public function __construct(private ReactInvitationRenderer $renderer, private UploadLimits $uploads) {}

    /** @return array<string, mixed> */
    public function data(Invitation $invitation, bool $inline = false): array
    {
        Gate::authorize('update', $invitation);
        $invitation->loadMissing('order', 'theme');
        if ($origin = $this->renderer->origin($invitation->theme)) {
            request()->attributes->set('rimba_renderer_origin', $origin);
        }

        return [
            'invitation' => $invitation,
            'themes' => Theme::where('is_active', true)->get(),
            'tracks' => MusicTrack::where('is_active', true)->orderBy('name')->get(),
            'responses' => $invitation->responses()->latest()->paginate(20, ['*'], $inline ? 'responses_page' : 'page'),
            'uploadMaxBytes' => UploadedFile::getMaxFilesize(),
            'postMaxBytes' => $this->uploads->postMaxBytes(),
            'uploadMaxFiles' => $this->uploads->maxFiles(),
        ];
    }

    public function afterChange(Invitation $invitation, string $section, bool $explicitEditorRoute = false): RedirectResponse
    {
        if (request()->input('_editor_return') === 'dashboard') {
            return redirect()->to(route('dashboard').'#'.$section);
        }

        return $explicitEditorRoute ? redirect()->to(route('invitations.edit', $invitation).'#'.$section) : back();
    }

    public function requestedSection(string $fallback = 'couple'): string
    {
        $section = request()->input('_editor_section');

        return is_string($section) && preg_match('/\A[a-z][a-z0-9-]{0,39}\z/D', $section) === 1 ? $section : $fallback;
    }
}
