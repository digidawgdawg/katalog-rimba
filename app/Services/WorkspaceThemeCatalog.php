<?php

namespace App\Services;

use App\Models\Theme;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class WorkspaceThemeCatalog
{
    public function __construct(private TemplateDeletionRegistry $deletions) {}

    /** @var array<string, array{path: string, name: string, category: string, design: string}> */
    private const THEMES = [
        'cherie-rouge-scroll' => ['path' => 'elegant/cherie-rouge-scroll', 'name' => 'Cherie Rouge', 'category' => 'Elegan', 'design' => 'minimal'],
        'jardin-reverie-scroll' => ['path' => 'floral/jardin-reverie-scroll', 'name' => 'Jardin Reverie', 'category' => 'Floral', 'design' => 'floral'],
        'forma-vow-scroll' => ['path' => 'minimalist/forma-vow-scroll', 'name' => 'Forma Vow', 'category' => 'Minimalis', 'design' => 'minimal'],
        'vellum-vow-scroll' => ['path' => 'minimalist/vellum-vow-scroll', 'name' => 'Vellum Vow', 'category' => 'Minimalis', 'design' => 'minimal'],
        'bleuet-jardin-scroll' => ['path' => 'floral/bleuet-jardin-scroll', 'name' => 'Bleuet Jardin', 'category' => 'Floral', 'design' => 'floral'],
        'pinto-seulanga-scroll' => ['path' => 'adat/pinto-seulanga-scroll', 'name' => 'Pinto Seulanga', 'category' => 'Adat', 'design' => 'traditional'],
        'clair-obscur-scroll' => ['path' => 'minimalist/clair-obscur-scroll', 'name' => 'Clair Obscur', 'category' => 'Minimalis', 'design' => 'minimal'],
        'perle-azure-scroll' => ['path' => 'elegant/perle-azure-scroll', 'name' => 'Perle Azure', 'category' => 'Elegan', 'design' => 'minimal'],
        'maison-monochrome-scroll' => ['path' => 'elegant/maison-monochrome-scroll', 'name' => 'Maison Monochrome', 'category' => 'Elegan', 'design' => 'minimal'],
        'elan-noir' => ['path' => 'minimalist/elan-noir', 'name' => 'Elan Noir', 'category' => 'Minimalis', 'design' => 'minimal'],
        'jardin-soleil' => ['path' => 'floral/jardin-soleil', 'name' => 'Jardin Soleil', 'category' => 'Floral', 'design' => 'floral'],
        'fleur-de-givre' => ['path' => 'floral/fleur-de-givre', 'name' => 'Fleur de Givre', 'category' => 'Floral', 'design' => 'floral'],
        'violette-lettre' => ['path' => 'floral/violette-lettre', 'name' => 'Violette Lettre', 'category' => 'Floral', 'design' => 'floral'],
        'villa-serene-scroll' => ['path' => 'elegant/villa-serene-scroll', 'name' => 'Villa Serene', 'category' => 'Elegan', 'design' => 'minimal'],
        'nusa-pranaya' => ['path' => 'adat/nusa-pranaya', 'name' => 'Nusa Pranaya', 'category' => 'Adat', 'design' => 'traditional'],
        'sagara-pasundan' => ['path' => 'adat/sagara-pasundan', 'name' => 'Sagara Pasundan', 'category' => 'Adat', 'design' => 'traditional'],
        'laras-pradipta' => ['path' => 'adat/laras-pradipta', 'name' => 'Laras Pradipta', 'category' => 'Adat', 'design' => 'traditional'],
        'joglo-sogan' => ['path' => 'adat/joglo-sogan', 'name' => 'Joglo Sogan', 'category' => 'Adat', 'design' => 'traditional'],
        'arum-velours' => ['path' => 'elegant/arum-velours', 'name' => 'Arum Velours', 'category' => 'Elegan', 'design' => 'minimal'],
        'timeless-romance' => ['path' => 'elegant/timeless-romance', 'name' => 'Timeless Romance', 'category' => 'Elegan', 'design' => 'minimal'],
        'flower-garden' => ['path' => 'floral/flower-garden', 'name' => 'Flower Garden', 'category' => 'Floral', 'design' => 'floral'],
        'conte-fleuri-scroll' => ['path' => 'floral/conte-fleuri-scroll', 'name' => 'Conte Fleuri', 'category' => 'Floral', 'design' => 'floral'],
        'orangerie-scroll' => ['path' => 'floral/orangerie-scroll', 'name' => 'Orangerie', 'category' => 'Floral', 'design' => 'floral'],
        'paon-bordeaux-scroll' => ['path' => 'floral/paon-bordeaux-scroll', 'name' => 'Paon Bordeaux', 'category' => 'Floral', 'design' => 'floral'],
        'salvia-scroll' => ['path' => 'floral/salvia-scroll', 'name' => 'Salvia', 'category' => 'Floral', 'design' => 'floral'],
        'serambi-kencana' => ['path' => 'adat/serambi-kencana', 'name' => 'Serambi Kencana', 'category' => 'Adat', 'design' => 'traditional'],
        'aurea-vow-scroll' => ['path' => 'minimalist/aurea-vow-scroll', 'name' => 'Aurea Vow', 'category' => 'Minimalis', 'design' => 'minimal'],
        'celeste-amour' => ['path' => 'floral/celeste-amour', 'name' => 'Celeste Amour', 'category' => 'Floral', 'design' => 'floral'],
        'swan-reverie-scroll' => ['path' => 'elegant/swan-reverie-scroll', 'name' => 'Swan Reverie', 'category' => 'Elegan', 'design' => 'minimal'],
        'bleu-vow-scroll' => ['path' => 'elegant/bleu-vow-scroll', 'name' => 'Bleu Vow', 'category' => 'Elegan', 'design' => 'minimal'],
        'sienna-tapestry' => ['path' => 'elegant/sienna-tapestry', 'name' => 'Sienna Tapestry', 'category' => 'Elegan', 'design' => 'minimal'],
        'amour-lace-scroll' => ['path' => 'elegant/amour-lace-scroll', 'name' => 'Amour Lace', 'category' => 'Elegan', 'design' => 'minimal'],
        'linen-letter' => ['path' => 'minimalist/linen-letter', 'name' => 'Linen Letter', 'category' => 'Minimalis', 'design' => 'minimal'],
        'linen-vow-scroll' => ['path' => 'minimalist/linen-vow-scroll', 'name' => 'Linen Vow', 'category' => 'Minimalis', 'design' => 'minimal'],
        'emerald-bloom-scroll' => ['path' => 'floral/emerald-bloom-scroll', 'name' => 'Emerald Bloom', 'category' => 'Floral', 'design' => 'floral'],
        'dayak' => ['path' => 'adat/dayak', 'name' => 'Dayak', 'category' => 'Adat', 'design' => 'traditional'],
        'melayu' => ['path' => 'adat/melayu', 'name' => 'Melayu', 'category' => 'Adat', 'design' => 'traditional'],
        'roseraie-scroll' => ['path' => 'floral/roseraie-scroll', 'name' => 'Roseraie', 'category' => 'Floral', 'design' => 'floral'],
        'eternal-harmony' => ['path' => 'adat/eternal-harmony', 'name' => 'Eternal Harmony', 'category' => 'Adat', 'design' => 'traditional'],
        'lentera-xi-scroll' => ['path' => 'adat/lentera-xi-scroll', 'name' => 'Lentera Xi', 'category' => 'Adat', 'design' => 'minimal'],
        'sage-amour-scroll' => ['path' => 'elegant/sage-amour-scroll', 'name' => 'Sage Amour', 'category' => 'Elegan', 'design' => 'minimal'],
        'olive-vow-scroll' => ['path' => 'elegant/olive-vow-scroll', 'name' => 'Olive Vow', 'category' => 'Elegan', 'design' => 'minimal'],
        'ivory-bloom-scroll' => ['path' => 'minimalist/ivory-bloom-scroll', 'name' => 'Ivory Bloom', 'category' => 'Minimalis', 'design' => 'minimal'],
        'minimalis-burgundy' => ['path' => 'minimalist/minimalis-burgundy', 'name' => 'Minimalis Burgundy', 'category' => 'Minimalis', 'design' => 'minimal'],
        'modern-editorial-slideshow' => ['path' => 'minimalist/modern-editorial-slideshow', 'name' => 'Modern Editorial', 'category' => 'Minimalis', 'design' => 'minimal'],
        'warm-narrative' => ['path' => 'adat/warm-narrative', 'name' => 'Warm Narrative', 'category' => 'Adat', 'design' => 'terracotta'],
        'soft-bloom' => ['path' => 'floral/soft-bloom', 'name' => 'Soft Bloom', 'category' => 'Floral', 'design' => 'floral'],
        'prada-melati' => ['path' => 'adat/prada-melati', 'name' => 'Prada Melati', 'category' => 'Adat', 'design' => 'traditional'],
        'insang-kencana' => ['path' => 'adat/insang-kencana', 'name' => 'Insang Kencana', 'category' => 'Adat', 'design' => 'traditional'],
        'noir-vow' => ['path' => 'minimalist/noir-vow', 'name' => 'Noir Vow', 'category' => 'Minimalis', 'design' => 'minimal'],
        'pavilion-romance' => ['path' => 'floral/pavilion-romance', 'name' => 'Pavilion Romance', 'category' => 'Floral', 'design' => 'rose'],
        'twilight-castle' => ['path' => 'elegant/twilight-castle', 'name' => 'Twilight Castle', 'category' => 'Elegan', 'design' => 'traditional'],
    ];

    public function contains(string $key): bool
    {
        return isset(self::THEMES[$key]);
    }

    /** @return array<string, string> */
    public function choices(): array
    {
        return array_map(fn (array $entry): string => $entry['name'], self::THEMES);
    }

    /** @return array<string, mixed> */
    public function definition(string $key): array
    {
        if (! $this->contains($key)) {
            throw new RuntimeException('Tema workspace tidak dikenal.');
        }
        $entry = self::THEMES[$key];
        $filename = resource_path('invitations/themes/'.$entry['path'].'/invitation.config.json');
        if (! is_file($filename)) {
            throw new RuntimeException('Konfigurasi tema '.$key.' tidak tersedia.');
        }
        $config = json_decode(file_get_contents($filename), true, flags: JSON_THROW_ON_ERROR);
        if (in_array($key, ['soft-bloom', 'pavilion-romance'], true)) {
            $config += [
                'greeting' => ['heading' => 'Salam Hangat', 'text' => 'Dengan penuh sukacita, kami mengundang Bapak / Ibu / Saudara/i untuk hadir dan turut berbahagia di hari pernikahan kami. Sebuah hari yang kami nanti, akan terasa lebih indah dengan kehadiran serta doa Anda.'],
                'closing' => ['heading' => 'Terima Kasih', 'text' => 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak / Ibu / Saudara/i berkenan hadir untuk memberikan doa restu.', 'source' => $config['couple']['hashtag'] ?? ''],
            ];
        }
        $colors = $config['theme']['colors'] ?? [];
        foreach (['bg', 'surface', 'text', 'textMuted'] as $name) {
            if (! is_string($colors[$name] ?? null) || ! preg_match('/^#[0-9a-fA-F]{6}$/D', $colors[$name])) {
                throw new RuntimeException('Palet tema '.$key.' tidak valid.');
            }
        }
        $accent = $colors['accent'] ?? $colors['gold'] ?? '';
        if (! is_string($accent) || ! preg_match('/^#[0-9a-fA-F]{6}$/D', $accent)) {
            throw new RuntimeException('Aksen tema '.$key.' tidak valid.');
        }

        $manifestFile = dirname($filename).'/template.manifest.json';
        $manifest = is_file($manifestFile) ? json_decode(file_get_contents($manifestFile), true, flags: JSON_THROW_ON_ERROR) : null;
        if ($manifest !== null && (($manifest['templateId'] ?? null) !== $key || ! preg_match('/^\d+\.\d+\.\d+$/D', $manifest['version'] ?? ''))) {
            throw new RuntimeException('Manifest tema '.$key.' tidak valid.');
        }

        return $entry + ['key' => $key, 'theme' => $config['theme'], 'accent' => $accent, 'sample' => $config, 'manifest' => $manifest];
    }

    /** @return array<string, mixed>|null */
    public function presentation(Theme $theme): ?array
    {
        if (! $theme->isWorkspace()) {
            return null;
        }
        $key = $theme->template_package['theme_id'];
        $definition = $this->definition($key);
        if (($theme->template_package['source'] ?? null) === 'master') {
            $definition = app(MasterTemplatePackage::class)->definition($theme);
        }
        $definition['ornament'] = $this->assetPath($key, 'images/SudutBunga.webp')
            ? route('workspace-themes.asset', [$key, 'images/SudutBunga.webp']) : null;

        return $definition;
    }

    public function assetPath(string $key, string $filename): ?string
    {
        if (! $this->contains($key) || ! preg_match('~^images/[a-zA-Z0-9_-]+\.(?:webp|png|jpg|jpeg)$~D', $filename)) {
            return null;
        }
        $root = realpath(resource_path('invitations/themes/'.self::THEMES[$key]['path'].'/public'));
        $path = $root ? realpath($root.DIRECTORY_SEPARATOR.$filename) : false;

        return $path && is_file($path) && str_starts_with($path, $root.DIRECTORY_SEPARATOR) ? $path : null;
    }

    /**
     * @param  list<string>  $keys
     * @return array{created: int, existing: int, skipped: int}
     */
    public function synchronize(array $keys = [], bool $restore = false): array
    {
        if ($restore && $keys === []) {
            throw new RuntimeException('Pilih ID tema dengan --theme sebelum melakukan pemulihan.');
        }
        $definitions = [];
        foreach (array_unique($keys ?: array_keys(self::THEMES)) as $key) {
            $definitions[$key] = $this->definition($key);
        }

        return DB::transaction(function () use ($definitions, $restore): array {
            $themes = Theme::whereIn('slug', array_keys($definitions))
                ->orWhere('template_package->source', 'digitalrimba')->lockForUpdate()->get();
            $existing = $themes->filter(fn (Theme $theme): bool => ($theme->template_package['source'] ?? null) === 'digitalrimba' && $theme->isWorkspace())
                ->keyBy(fn (Theme $theme): string => $theme->template_package['theme_id']);
            $deleted = $this->deletions->all();
            foreach (array_keys($definitions) as $key) {
                if (! $restore && isset($deleted['workspace:'.$key])) {
                    continue;
                }
                if (! $existing->has($key) && $themes->contains('slug', $key)) {
                    throw new RuntimeException('Slug '.$key.' sudah dipakai desain lain. Tidak ada desain yang diubah.');
                }
            }
            $created = 0;
            $skipped = 0;
            foreach ($definitions as $key => $entry) {
                if (! $restore && isset($deleted['workspace:'.$key])) {
                    $skipped++;

                    continue;
                }
                if ($existing->has($key)) {
                    continue;
                }
                Theme::create([
                    'slug' => $key, 'name' => $entry['name'], 'category' => $entry['category'],
                    'design' => $entry['design'], 'is_active' => true, 'is_popular' => false,
                    'template_package' => ['source' => 'digitalrimba', 'theme_id' => $key, 'version' => 1],
                ]);
                $created++;
            }
            if ($restore) {
                $identities = [];
                foreach (array_keys($definitions) as $key) {
                    $identities[] = 'workspace:'.$key;
                    $identities[] = 'slug:'.$key;
                }
                $this->deletions->forget($identities);
            }

            return ['created' => $created, 'existing' => $existing->filter(fn (Theme $theme): bool => isset($definitions[$theme->template_package['theme_id']]))->count(), 'skipped' => $skipped];
        });
    }
}
