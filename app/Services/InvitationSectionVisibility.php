<?php

namespace App\Services;

use App\Models\Theme;

class InvitationSectionVisibility
{
    private const SECTIONS = [
        'cover' => ['Sampul Undangan', 'cover', null],
        'hero' => ['Halaman Pembuka', 'hero', null],
        'greeting' => ['Salam Pembuka', 'greeting', null],
        'couple' => ['Mempelai', 'couple', null],
        'countdown' => ['Hitung Mundur', 'event', null],
        'akad' => ['Akad / Upacara', 'event', null],
        'resepsi' => ['Resepsi', 'event', 'story'],
        'location' => ['Detail Lokasi', 'event', null],
        'lovestory' => ['Kisah Kami', 'story', 'story'],
        'dresscode' => ['Dresscode', 'dresscode', 'story'],
        'gallery' => ['Galeri Foto', 'gallery', null],
        'video' => ['Video Pernikahan', 'video', 'video'],
        'gift' => ['Amplop Digital', 'gift', null],
        'rsvp' => ['Konfirmasi Kehadiran', 'rsvp', null],
        'wishes' => ['Ucapan Tamu', 'rsvp', null],
        'extras' => ['Susunan Acara & Turut Mengundang', 'extras', 'custom_style'],
        'rundown' => ['Susunan Acara', 'rundown', 'custom_style'],
        'turut' => ['Turut Mengundang', 'inviting', 'custom_style'],
        'guestinfo' => ['Informasi Tamu', 'guest-info', 'custom_style'],
        'closing' => ['Penutup Undangan', 'closing', null],
    ];

    private const NATIVE = ['cover', 'greeting', 'couple', 'akad', 'resepsi', 'dresscode', 'lovestory', 'gallery', 'video', 'gift', 'turut', 'rundown', 'rsvp', 'closing'];

    public function __construct(private WorkspaceThemeCatalog $catalog) {}

    /** @param array<string, mixed> $limits
     * @return array<string, array{label: string, panel: string}>
     */
    public function available(Theme $theme, array $limits): array
    {
        $definition = $this->catalog->presentation($theme);
        $manifest = $definition['manifest'] ?? [];
        $ids = $definition === null ? self::NATIVE : array_values(array_unique(array_merge(
            $definition['sample']['sections']['order'] ?? [],
            array_column($manifest['slides'] ?? $manifest['sections'] ?? [], 'id'),
        )));
        // Some older readers render bridge-supplied video outside their declared section order.
        if (! in_array('video', $ids, true)) {
            $ids[] = 'video';
        }
        $available = [];
        foreach ($ids as $id) {
            if (! isset(self::SECTIONS[$id])) {
                continue;
            }
            [$label, $panel, $capability] = self::SECTIONS[$id];
            if ($capability !== null && ! ($limits[$capability] ?? false)) {
                continue;
            }
            if ($id === 'greeting' && $definition !== null && ! in_array('couple', $ids, true)) {
                $label = 'Salam & Data Pasangan';
            }
            $available[$id] = ['label' => $label, 'panel' => $panel];
        }

        return $available;
    }

    /** @param array<string, mixed> $limits
     * @return array<string, list<array{id: string, label: string, enabled: bool}>>
     */
    public function controls(Theme $theme, array $limits, mixed $overrides = []): array
    {
        $details = ['section_visibility' => is_array($overrides) ? $overrides : []];
        $panels = [];
        foreach ($this->available($theme, $limits) as $id => $section) {
            $panels[$section['panel']][] = ['id' => $id, 'label' => $section['label'], 'enabled' => $this->isEnabled($details, $id)];
        }

        return $panels;
    }

    /** @param array<string, mixed> $details */
    public function isEnabled(array $details, string $id): bool
    {
        $saved = $details['section_visibility'] ?? [];

        return ! is_array($saved) || ! array_key_exists($id, $saved) || (bool) $saved[$id];
    }

    /** @param array<string, bool> $enabled
     * @param  array<string, mixed>  $details
     * @return array<string, bool>
     */
    public function apply(array $enabled, array $details): array
    {
        foreach ($enabled as $id => $state) {
            $enabled[$id] = $state && $this->isEnabled($details, $id);
        }
        // Legacy readers insert optional sections such as video when their flag is absent.
        foreach (array_keys(self::SECTIONS) as $id) {
            if (! $this->isEnabled($details, $id)) {
                $enabled[$id] = false;
            }
        }

        return $enabled;
    }

    /** Merge only validated updates, retaining choices belonging to another template.
     * @param  array<string, mixed>  $saved
     * @param  array<string, mixed>  $changes
     * @return array<string, mixed>
     */
    public function mergeDetails(array $saved, array $changes): array
    {
        if (isset($changes['template_text'])) {
            $changes['template_text'] = array_replace_recursive($saved['template_text'] ?? [], $changes['template_text']);
        }
        if (isset($changes['section_visibility'])) {
            $previous = is_array($saved['section_visibility'] ?? null) ? $saved['section_visibility'] : [];
            $changes['section_visibility'] = array_replace($previous, array_map(fn (mixed $value): bool => (bool) $value, $changes['section_visibility']));
        }

        return array_replace($saved, $changes);
    }
}
