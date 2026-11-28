<?php

namespace App\Services;

use App\Models\Theme;
use Illuminate\Http\Request;

class AdminThemeNavigation
{
    public function returnUrl(Request $request): string
    {
        $fallback = route('admin.section', 'themes', absolute: false);
        $target = $request->input('return_to');
        if (! is_string($target) || strlen($target) > 2000) {
            return $fallback;
        }
        $parts = parse_url($target);
        if ($parts === false || isset($parts['scheme']) || isset($parts['host']) || ($parts['path'] ?? '') !== $fallback) {
            return $fallback;
        }
        parse_str($parts['query'] ?? '', $query);
        $filters = [];
        if (isset($query['q']) && is_string($query['q']) && mb_strlen(trim($query['q'])) <= 100 && trim($query['q']) !== '') {
            $filters['q'] = trim($query['q']);
        }
        foreach (['category' => ['Minimalis', 'Floral', 'Elegan', 'Adat'], 'visibility' => ['visible', 'hidden']] as $key => $choices) {
            if (isset($query[$key]) && in_array($query[$key], $choices, true)) {
                $filters[$key] = $query[$key];
            }
        }
        if (isset($query['page']) && is_string($query['page']) && filter_var($query['page'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) !== false) {
            $filters['page'] = (int) $query['page'];
        }

        return $fallback.($filters ? '?'.http_build_query($filters, '', '&', PHP_QUERY_RFC3986) : '');
    }

    public function editorParameters(Request $request, Theme $theme): array
    {
        $parameters = ['theme' => $theme];
        $returnUrl = $this->returnUrl($request);
        if ($returnUrl !== route('admin.section', 'themes', absolute: false)) {
            $parameters['return_to'] = $returnUrl;
        }

        return $parameters;
    }
}
