<?php

namespace App\Http\Controllers;

use App\Services\BundledInvitationRenderer;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Str;

class BundledInvitationController extends Controller
{
    public function show(string $key, BundledInvitationRenderer $renderer): View
    {
        abort_unless($renderer->available($key), 404);

        return $this->renderPreview($key, $renderer);
    }

    public function demo(string $key, BundledInvitationRenderer $renderer): View
    {
        abort_unless(app()->environment(['local', 'testing']) && $renderer->demoAvailable($key), 404);

        return $this->renderPreview($key, $renderer, true);
    }

    private function renderPreview(string $key, BundledInvitationRenderer $renderer, bool $source = false): View
    {
        request()->attributes->set('rimba_bundled_renderer', true);

        $bundlePath = $key.($source ? '/source' : '');

        return view('bundled-invitation', [
            'key' => $key, 'title' => Str::headline($key),
            'bundlePath' => $bundlePath,
            'bodyClass' => $renderer->metadata($key, $source)['bodyClass'] ?? '',
            'version' => $renderer->version($key, $source),
        ]);
    }
}
