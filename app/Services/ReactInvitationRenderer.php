<?php

namespace App\Services;

use App\Models\Theme;
use Illuminate\Support\Str;

class ReactInvitationRenderer
{
    public function __construct(private InvitationThemeConfig $config, private WorkspaceThemeCatalog $catalog, private InvitationAppearance $appearance) {}

    public function origin(Theme $theme): ?string
    {
        if (! $theme->isWorkspace()) {
            return null;
        }
        if (app(BundledInvitationRenderer::class)->available($theme->template_package['theme_id'])) {
            return request()->getSchemeAndHttpHost();
        }
        if (($theme->template_package['source'] ?? null) === 'master'
            && app(MasterTemplatePackage::class)->runtimePath($theme, 'renderer.js')
            && app(MasterTemplatePackage::class)->runtimePath($theme, 'renderer.css')) {
            return request()->getSchemeAndHttpHost();
        }
        if (app()->isProduction() && ! config('rimba.allow_external_renderers')) {
            return null;
        }
        $url = config('rimba.react_renderers.'.$theme->template_package['theme_id']);
        if (! is_string($url) || ! filter_var($url, FILTER_VALIDATE_URL)) {
            return null;
        }
        $parts = parse_url($url);
        if (! isset($parts['scheme'], $parts['host']) || isset($parts['user']) || isset($parts['pass'])
            || isset($parts['query']) || isset($parts['fragment']) || ! in_array($parts['path'] ?? '', ['', '/'], true)) {
            return null;
        }
        $local = app()->environment(['local', 'testing']) && in_array($parts['host'], ['127.0.0.1', 'localhost'], true);
        if ($parts['scheme'] !== 'https' && ! ($local && $parts['scheme'] === 'http')) {
            return null;
        }

        return rtrim($url, '/');
    }

    /** @param array<string, mixed> $data
     * @return array<string, mixed>|null
     */
    public function present(array $data): ?array
    {
        $origin = $this->origin($data['theme']);
        if ($origin === null) {
            return null;
        }
        $demo = $data['demo'] ?? false;
        $private = $data['privatePreview'] ?? false;
        $invitation = $data['invitation'] ?? null;
        $templateId = $data['theme']->template_package['theme_id'];
        if ($demo) {
            $config = app(CatalogPreviewProfile::class)->forTheme($data['theme']);
        } else {
            $config = $this->config->fromData($data['theme'], $data, $private ? null : $invitation);
        }
        $config['templateId'] = $templateId;
        $config['templateVersion'] = $this->catalog->definition($config['templateId'])['manifest']['version'] ?? null;
        $channel = Str::random(40);
        $animation = isset($data['details']['animation']) ? (bool) $data['details']['animation'] : null;
        $decorations = $demo || (bool) ($invitation?->order?->plan_snapshot['limits']['custom_style'] ?? false);
        request()->attributes->set('rimba_renderer_origin', $origin);
        $assetVersion = ($data['theme']->template_package['source'] ?? null) === 'master'
            ? app(MasterTemplatePackage::class)->rendererVersion($data['theme'])
            : (app(BundledInvitationRenderer::class)->available($templateId)
                ? app(BundledInvitationRenderer::class)->version($templateId) : null);

        return [
            'origin' => $origin, 'channel' => $channel, 'hostOrigin' => request()->getSchemeAndHttpHost(),
            'url' => (($data['theme']->template_package['source'] ?? null) === 'master'
                ? route('templates.renderer', $data['theme'])
                : (app(BundledInvitationRenderer::class)->available($config['templateId'])
                    ? route('renderers.show', $config['templateId']) : $origin.'/rimba')).'?'.http_build_query(array_filter(['channel' => $channel, 'to' => $data['guest'], 'v' => $assetVersion], fn ($value) => $value !== null)),
            'assetVersion' => $assetVersion,
            'mode' => $demo ? 'catalog' : ($private ? 'private' : 'public'),
            'showOpening' => ! $private || ($templateId === 'warm-narrative' && ! ($data['embeddedPreview'] ?? false)),
            'coverMode' => $data['theme']->category === 'Adat' && in_array($templateId, ['dayak', 'melayu', 'lentera-xi-scroll', 'eternal-harmony', 'warm-narrative', 'prada-melati', 'insang-kencana'], true) ? 'adat' : 'existing',
            'config' => $config,
            'style' => ['accent' => array_key_exists('theme_palette', $data['details']) || array_key_exists('theme_colors_enabled', $data['details']) ? null : ($data['details']['accent'] ?? null), 'font' => $data['details']['font_style'] ?? null, 'animation' => $animation, 'decorations' => $decorations && $animation !== false]
                + $this->appearance->forDetails($data['details']),
            'videoUrl' => $demo ? $config['demoVideo'] : ($data['videoUrl'] ?? null),
            'loadingText' => $data['details']['loading_text'] ?? null,
            'rsvpEndpoint' => ! $demo && ! $private && $invitation?->acceptsRsvp() ? route('rsvp.store', $invitation->slug) : null,
        ];
    }
}
