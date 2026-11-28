<?php

namespace App\Services;

use App\Models\Theme;

class InvitationTextOverrides
{
    /** @return array<string, array{original: string, section: string}> */
    public function fields(Theme $theme): array
    {
        if (! $theme->isWorkspace()) {
            return [];
        }
        $key = $theme->template_package['theme_id'];
        $cache = 'rimba.editor-copy.'.$theme->id.'.'.$key;
        if (request()->attributes->has($cache)) {
            return request()->attributes->get($cache);
        }
        $definition = app(WorkspaceThemeCatalog::class)->definition($key);
        $file = resource_path('invitations/themes/'.$definition['path'].'/editor-copy.json');
        $fields = is_file($file) ? json_decode(file_get_contents($file), true, flags: JSON_THROW_ON_ERROR) : [];
        foreach (['Buka Undangan', 'Open invitation', 'Kepada yang terkasih', 'With love, to', 'Undangan pernikahan', 'Wedding invitation'] as $original) {
            $fields['t'.substr(hash('sha256', $original), 0, 16)] = ['original' => $original, 'section' => 'cover'];
        }
        $schema = app(InvitationTemplateContent::class)->schema($theme);
        $hasHero = isset(app(InvitationTemplateContent::class)->photos($theme, ['story' => true])['hero_photo']);
        foreach ($fields as &$field) {
            if ($schema['profileEmbedded'] && $field['section'] === 'couple') {
                $field['section'] = 'greeting';
            }
            if ($field['section'] === 'hero' && ! $hasHero) {
                $field['section'] = 'cover';
            }
            if ($schema['extras'] && in_array($field['section'], ['rundown', 'inviting'], true)) {
                $field['section'] = 'extras';
            }
        }
        unset($field);
        request()->attributes->set($cache, $fields);

        return $fields;
    }

    /** @param array<string, mixed> $details
     * @return array<string, string>
     */
    public function replacements(Theme $theme, array $details): array
    {
        $saved = $details['template_text'][$theme->template_package['theme_id'] ?? ''] ?? [];
        $replacements = [];
        foreach ($this->fields($theme) as $id => $field) {
            $value = $saved[$id] ?? null;
            if (is_string($value) && trim($value) !== '') {
                $replacements[$field['original']] = $value;
            }
        }

        return $replacements;
    }
}
