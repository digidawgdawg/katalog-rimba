<?php

namespace App\Http\Controllers;

use App\Services\WorkspaceThemeCatalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class WorkspaceThemeController extends Controller
{
    public function cover(string $key, WorkspaceThemeCatalog $catalog): Response
    {
        abort_unless($catalog->contains($key), 404);

        return response()->view('components.workspace-theme-cover', ['workspaceTheme' => $catalog->definition($key)])
            ->header('Content-Type', 'image/svg+xml; charset=UTF-8')
            ->header('Cache-Control', 'public, max-age=3600');
    }

    public function asset(string $key, string $filename, WorkspaceThemeCatalog $catalog): BinaryFileResponse
    {
        $path = $catalog->assetPath($key, $filename);
        abort_unless($path, 404);

        return response()->file($path, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'public, max-age=86400']);
    }

    public function store(WorkspaceThemeCatalog $catalog): RedirectResponse
    {
        Gate::authorize('admin');
        try {
            $result = $catalog->synchronize();
        } catch (RuntimeException $exception) {
            return back()->withErrors(['workspace' => $exception->getMessage()]);
        }
        Log::info('rimba.themes.workspace_synchronized', $result);

        $message = $result['created'].' desain ditambahkan. Desain yang sudah ada tetap mengikuti pengaturan admin.';
        if ($result['skipped'] > 0) {
            $message .= ' '.$result['skipped'].' desain yang pernah dihapus tidak ditambahkan kembali.';
        }

        return redirect()->route('admin.section', 'themes')->with('status', $message);
    }
}
