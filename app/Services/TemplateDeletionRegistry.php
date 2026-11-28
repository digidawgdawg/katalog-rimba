<?php

namespace App\Services;

use App\Models\SiteSetting;
use App\Models\Theme;

class TemplateDeletionRegistry
{
    private const SETTING_KEY = 'deleted_templates';

    /** @return array<string, string> */
    public function all(): array
    {
        return SiteSetting::getValue(self::SETTING_KEY);
    }

    public function contains(string $identity): bool
    {
        return isset($this->all()[$identity]);
    }

    public function record(Theme $theme): void
    {
        $setting = $this->lockedSetting();
        $entries = $setting->value;
        $entries['slug:'.$theme->slug] = now()->toIso8601String();
        if (($theme->template_package['source'] ?? null) === 'digitalrimba' && $theme->isWorkspace()) {
            $entries['workspace:'.$theme->template_package['theme_id']] = now()->toIso8601String();
        }
        $setting->update(['value' => $entries]);
    }

    /** @param list<string> $identities */
    public function forget(array $identities): void
    {
        $setting = $this->lockedSetting();
        $setting->update(['value' => array_diff_key($setting->value, array_fill_keys($identities, true))]);
    }

    private function lockedSetting(): SiteSetting
    {
        $setting = SiteSetting::firstOrCreate(['key' => self::SETTING_KEY], ['value' => []]);

        return SiteSetting::whereKey($setting->id)->lockForUpdate()->firstOrFail();
    }
}
