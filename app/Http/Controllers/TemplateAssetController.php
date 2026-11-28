<?php

namespace App\Http\Controllers;

use App\Models\Theme;
use App\Services\BundledInvitationRenderer;
use App\Services\MasterTemplatePackage;
use App\Services\TemplatePackage;
use App\Services\ThemeThumbnail;
use Illuminate\Contracts\View\View;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class TemplateAssetController extends Controller
{
    public function thumbnail(Theme $theme, string $filename, ThemeThumbnail $thumbnails): BinaryFileResponse
    {
        $path = $thumbnails->path($theme);
        abort_unless($path && basename($path) === $filename, 404);

        return response()->file($path, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'public, max-age=86400']);
    }

    public function renderer(Theme $theme): View
    {
        abort_unless(($theme->template_package['source'] ?? null) === 'master' && $theme->isWorkspace(), 404);
        request()->attributes->set('rimba_bundled_renderer', true);
        $renderer = app(BundledInvitationRenderer::class);
        $metadata = $renderer->available($theme->template_package['theme_id']) ? $renderer->metadata($theme->template_package['theme_id']) : [];
        if ($metadata === [] && ($path = app(TemplatePackage::class)->path($theme, 'renderer.json'))) {
            $stored = json_decode(file_get_contents($path), true);
            $metadata = is_array($stored) ? $stored : [];
        }

        return view('bundled-invitation', [
            'key' => $theme->template_package['theme_id'],
            'title' => $theme->name, 'bodyClass' => $metadata['bodyClass'] ?? 'h-full',
            'stylesheetUrl' => route('templates.asset', [$theme, 'renderer.css']),
            'scriptUrl' => route('templates.asset', [$theme, 'renderer.js']), 'version' => app(MasterTemplatePackage::class)->rendererVersion($theme),
        ]);
    }

    public function show(Theme $theme, string $filename, TemplatePackage $packages): Response|BinaryFileResponse
    {
        if (($theme->template_package['source'] ?? null) === 'master') {
            $masters = app(MasterTemplatePackage::class);
            abort_unless(in_array($filename, ['renderer.js', 'renderer.css'], true) || $masters->isAsset($filename), 404);
            $path = $masters->runtimePath($theme, $filename);
            abort_unless($path, 404);
            if (in_array($filename, ['renderer.js', 'renderer.css'], true)) {
                $contents = $masters->rewrite($theme, file_get_contents($path));
                if ($filename === 'renderer.css') {
                    $contents .= "\n".$masters->variables($theme);
                }

                $response = response($contents)
                    ->header('Content-Type', $filename === 'renderer.js' ? 'text/javascript; charset=UTF-8' : 'text/css; charset=UTF-8')
                    ->header('X-Content-Type-Options', 'nosniff')
                    ->header('Cache-Control', 'public, max-age=0, must-revalidate');
                $response->setEtag(hash('sha256', $contents));
                $response->isNotModified(request());

                return $response;
            }

            return response()->file($path, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'public, max-age=86400']);
        }
        abort_unless($filename === 'style.css' || (str_starts_with($filename, 'assets/') && $packages->isImage($filename)), 404);
        $path = $packages->path($theme, $filename);
        abort_unless($path, 404);
        if ($filename === 'style.css') {
            return response(strtr(file_get_contents($path), $packages->assetUrls($theme)))
                ->header('Content-Type', 'text/css; charset=UTF-8')
                ->header('Cache-Control', 'public, max-age=86400');
        }

        return response()->file($path, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'public, max-age=86400']);
    }
}
