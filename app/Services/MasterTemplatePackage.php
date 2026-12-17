<?php

namespace App\Services;

use App\Models\Theme;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;
use ZipArchive;

class MasterTemplatePackage
{
    public function __construct(private WorkspaceThemeCatalog $catalog, private PrivateFilePath $paths) {}

    /** @return array<string, string> */
    public function exampleChoices(): array
    {
        return array_filter($this->catalog->choices(), $this->hasRuntime(...), ARRAY_FILTER_USE_KEY);
    }

    private function hasRuntime(string $key): bool
    {
        $root = public_path('assets/renderers/'.$key);

        return is_file($root.'/renderer.json') && is_file($root.'/renderer.js') && is_file($root.'/renderer.css');
    }

    public function example(string $key): string
    {
        abort_unless($this->catalog->contains($key), 404);
        abort_unless($this->hasRuntime($key), 503, 'Renderer master belum dibuild.');
        $definition = $this->catalog->definition($key);
        $root = public_path('assets/renderers/'.$key);
        $manifest = array_replace($definition['manifest'] ?? [], [
            'format' => 'rimba-master', 'templateId' => $key.'-baru', 'rendererId' => $key,
            'version' => $definition['manifest']['version'] ?? '1.0.0',
            'name' => $definition['name'].' Baru', 'category' => $definition['category'],
            'design' => $definition['design'], 'thumbnail' => 'thumbnail.webp',
        ]);
        $thumbnail = public_path('assets/themes/'.config('rimba.base_designs.'.$definition['design'].'.thumbnail').'.webp');
        $original = public_path('assets/original-previews/'.$key.'.jpg');
        if (is_file($original)) {
            $thumbnail = $original;
            $manifest['thumbnail'] = 'thumbnail.jpg';
        } else {
            $images = File::glob($root.'/images/*.webp');
            $thumbnail = $images[0] ?? $thumbnail;
        }
        abort_unless(is_file($thumbnail), 503, 'Thumbnail master belum tersedia.');
        File::ensureDirectoryExists(storage_path('framework/cache'));
        $path = tempnam(storage_path('framework/cache'), 'master-');
        if ($path === false) {
            throw new RuntimeException('ZIP master tidak dapat dibuat.');
        }
        $zip = new ZipArchive;
        if ($zip->open($path, ZipArchive::OVERWRITE) !== true) {
            File::delete($path);
            throw new RuntimeException('ZIP master tidak dapat dibuat.');
        }
        try {
            $zip->addFromString('template.manifest.json', json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR));
            $zip->addFromString('invitation.config.json', json_encode($definition['sample'], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR));
            $zip->addFile($thumbnail, $manifest['thumbnail']);
            foreach (['renderer.json', 'renderer.js', 'renderer.css'] as $filename) {
                $zip->addFile($root.'/'.$filename, $filename);
            }
            foreach (File::allFiles($root) as $file) {
                $relative = str_replace('\\', '/', $file->getRelativePathname());
                if (preg_match('~\A(?:images|audio|video|fonts)/[a-zA-Z0-9_./-]+\z~', $relative) && $this->isAsset('public/'.$relative)) {
                    $zip->addFile($file->getPathname(), 'public/'.$relative);
                }
            }
            foreach (File::files(public_path('assets/fonts')) as $file) {
                if ($this->isAsset('public/fonts/'.$file->getFilename())) {
                    $zip->addFile($file->getPathname(), 'public/fonts/'.$file->getFilename());
                }
            }
        } catch (Throwable $exception) {
            $zip->close();
            File::delete($path);
            throw $exception;
        }
        if (! $zip->close()) {
            File::delete($path);
            throw new RuntimeException('ZIP master tidak dapat diselesaikan.');
        }

        return $path;
    }

    /** @param array<string, string> $files
     * @return array{manifest: array<string, mixed>, files: array<string, string>}
     */
    public function prepare(array $files): array
    {
        $missing = array_diff(['template.manifest.json', 'invitation.config.json', 'renderer.json', 'renderer.js', 'renderer.css'], array_keys($files));
        if ($missing !== []) {
            $this->reject('File master belum lengkap: '.implode(', ', $missing).'. Unduh ZIP Master Siap Upload; folder source harus dibuild dahulu oleh pengembang.');
        }
        $manifest = $this->json($files['template.manifest.json'], 'template.manifest.json');
        $validator = Validator::make($manifest, [
            'format' => ['required', 'in:rimba-master'],
            'templateId' => ['required', 'string', 'max:80', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/'],
            'rendererId' => ['required', Rule::in(array_keys($this->catalog->choices()))],
            'version' => ['required', 'string', 'regex:/^\d+\.\d+\.\d+$/D'],
            'name' => ['required', 'string', 'max:100'],
            'category' => ['required', Rule::in(['Minimalis', 'Floral', 'Elegan', 'Adat'])],
            'design' => ['required', Rule::in(array_keys(config('rimba.base_designs')))],
            'thumbnail' => ['required', 'string', 'max:200'],
        ]);
        if ($validator->fails()) {
            $this->reject('template.manifest.json tidak valid. Gunakan identitas dan rendererId terdaftar dari ZIP master contoh.');
        }
        $identity = $validator->validated();
        $key = $identity['rendererId'];
        $renderer = $this->json($files['renderer.json'], 'renderer.json');
        if (($renderer['templateId'] ?? null) !== $key || ($renderer['kind'] ?? null) !== 'integrated') {
            $this->reject('renderer.json tidak cocok dengan rendererId master. Gunakan hasil build terintegrasi.');
        }
        foreach (['renderer.js', 'renderer.css'] as $filename) {
            $approved = public_path('assets/renderers/'.$key.'/'.$filename);
            if (! is_file($approved) || ! hash_equals(hash_file('sha256', $approved), hash('sha256', $files[$filename]))) {
                $this->reject($filename.' berbeda dari build master yang terdaftar. Pengembang perlu membuild dan mendaftarkan renderer baru sebelum ZIP diunggah.');
            }
        }
        $config = $this->json($files['invitation.config.json'], 'invitation.config.json');
        $rules = [
            'couple.bride.name' => ['required', 'string'], 'couple.groom.name' => ['required', 'string'],
            'sections.order' => ['required', 'array'], 'sections.order.*' => ['string'],
            'sections.enabled' => ['required', 'array'], 'sections.enabled.*' => ['boolean'],
            'theme.colors.*' => ['required', 'string', 'regex:/^#[a-fA-F0-9]{6}$/D'],
        ];
        foreach (['bg', 'surface', 'text', 'textMuted'] as $color) {
            $rules['theme.colors.'.$color] = ['required', 'regex:/^#[a-fA-F0-9]{6}$/D'];
        }
        if (Validator::make($config, $rules)->fails() || ! preg_match('/^#[a-fA-F0-9]{6}$/D', $config['theme']['colors']['accent'] ?? $config['theme']['colors']['gold'] ?? '')) {
            $this->reject('invitation.config.json harus memuat pasangan contoh, palet warna hex, dan sections seperti master acuan.');
        }
        $this->validateStructure($this->catalog->definition($key)['sample'], $config, 'invitation.config.json');
        foreach ($config['theme']['colors'] as $name => $value) {
            if (! preg_match('/^[a-z][a-zA-Z0-9]{0,30}$/D', $name) || ! is_string($value) || ! preg_match('/^#[a-fA-F0-9]{6}$/D', $value)) {
                $this->reject('Nama dan nilai theme.colors harus mengikuti master acuan dan memakai warna hex enam digit.');
            }
        }
        foreach ($config['theme']['typography'] ?? [] as $value) {
            if (! is_string($value) || ! preg_match('/^[a-zA-Z0-9 ,\x27"-]{1,160}$/D', $value)) {
                $this->reject('Nama font pada theme.typography tidak valid.');
            }
        }
        foreach ($files as $name => $bytes) {
            if (in_array($name, ['template.manifest.json', 'invitation.config.json', 'renderer.json', 'renderer.js', 'renderer.css'], true)) {
                continue;
            }
            if (! $this->isAsset($name)) {
                $this->reject('File tidak didukung: '.$name.'. ZIP master hanya berisi manifest, config, renderer hasil build, thumbnail, dan aset public/. Jangan sertakan src/, node_modules/, PHP, atau Blade.');
            }
            $this->validateAsset($name, $bytes, $key);
        }
        if (! isset($files[$identity['thumbnail']]) || ! preg_match('/\.(?:png|jpg|jpeg|webp)$/iD', $identity['thumbnail'])) {
            $this->reject('thumbnail pada template.manifest.json harus menunjuk gambar JPG, PNG, atau WebP di dalam ZIP.');
        }
        foreach (File::allFiles(public_path('assets/renderers/'.$key)) as $file) {
            $name = 'public/'.str_replace('\\', '/', $file->getRelativePathname());
            if ($this->isAsset($name) && ! isset($files[$name])) {
                $this->reject('Aset master belum lengkap: '.$name.'. Pertahankan aset dari ZIP acuan agar renderer dapat ditampilkan.');
            }
        }
        foreach (File::files(public_path('assets/fonts')) as $file) {
            $name = 'public/fonts/'.$file->getFilename();
            if ($this->isAsset($name) && ! isset($files[$name])) {
                $this->reject('Font master belum lengkap: '.$name.'. Pertahankan font dari ZIP acuan.');
            }
        }
        $this->validateReferences($config, $files, $key);

        return ['manifest' => [
            'name' => $identity['name'], 'slug' => $identity['templateId'], 'category' => $identity['category'],
            'design' => $identity['design'], 'thumbnail' => $identity['thumbnail'], 'source' => 'master', 'theme_id' => $key,
        ], 'files' => $files];
    }

    public function isAsset(string $name): bool
    {
        return (bool) preg_match('~\A(?:thumbnail\.(?:jpg|jpeg|png|webp)|public/(?:images|audio|video|fonts)/[a-zA-Z0-9_./-]+\.(?:jpg|jpeg|png|webp|svg|wav|mp3|webm|mp4|woff2?|ttf|otf))\z~i', $name);
    }

    public function rewrite(Theme $theme, string $contents): string
    {
        return strtr($contents, [
            '/assets/renderers/'.$theme->template_package['theme_id'] => route('templates.asset', [$theme, 'public']),
            '/assets/fonts/' => route('templates.asset', [$theme, 'public/fonts']).'/',
        ]);
    }

    /** @return array<string, mixed> */
    public function definition(Theme $theme): array
    {
        $package = $theme->template_package;
        $path = $this->paths->resolve($package['directory'], $package['directory'].'/invitation.config.json');
        abort_unless($path, 404);
        $config = json_decode(file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);
        array_walk_recursive($config, function (mixed &$value) use ($theme): void {
            if (is_string($value)) {
                $value = $this->rewrite($theme, $value);
            }
        });
        $definition = $this->catalog->definition($package['theme_id']);
        $definition['sample'] = $config;
        $definition['theme'] = $config['theme'];
        $definition['accent'] = $config['theme']['colors']['accent'] ?? $config['theme']['colors']['gold'];

        return $definition;
    }

    public function variables(Theme $theme): string
    {
        $themeConfig = $this->definition($theme)['theme'];
        $variables = [];
        foreach ($themeConfig['colors'] as $name => $value) {
            $variables[] = '--'.$name.':'.$value;
        }
        foreach (['displayFont' => 'display', 'bodyFont' => 'body', 'scriptFont' => 'script'] as $name => $variable) {
            if (isset($themeConfig['typography'][$name])) {
                $variables[] = '--font-'.$variable.':'.json_encode($themeConfig['typography'][$name], JSON_THROW_ON_ERROR).',serif';
            }
        }

        return ':root{'.implode(';', $variables).'}';
    }

    /** Executable motion follows the approved master; uploaded media stays with its owner. */
    public function runtimePath(Theme $theme, string $filename): ?string
    {
        if (! $theme->isWorkspace() || ($theme->template_package['source'] ?? null) !== 'master') {
            return null;
        }
        $renderer = app(BundledInvitationRenderer::class);
        $key = $theme->template_package['theme_id'];
        $current = $renderer->available($key);
        if ($current && in_array($filename, ['renderer.js', 'renderer.css'], true)) {
            return $renderer->assetPath($key, $filename);
        }
        $stored = app(TemplatePackage::class)->path($theme, $filename);
        if ($stored) {
            return $stored;
        }

        return $current && $this->isAsset($filename) && str_starts_with($filename, 'public/')
            ? $renderer->assetPath($key, substr($filename, 7)) : null;
    }

    public function rendererVersion(Theme $theme): string
    {
        $paths = [];
        foreach (['renderer.js', 'renderer.css'] as $filename) {
            $path = $this->runtimePath($theme, $filename);
            abort_unless($path, 503, 'Renderer master belum lengkap.');
            $paths[] = $path;
        }

        return app(InvitationAssetVersion::class)->files($paths, $this->variables($theme));
    }

    /** @param array<string|int, mixed> $reference
     * @param  array<string|int, mixed>  $value
     */
    private function validateStructure(array $reference, array $value, string $path): void
    {
        foreach ($reference as $key => $expected) {
            if (! array_key_exists($key, $value) || ($expected !== null && get_debug_type($expected) !== get_debug_type($value[$key]))) {
                $this->reject($path.'.'.$key.' harus mengikuti struktur master acuan.');
            }
            if (is_array($expected) && ! array_is_list($expected)) {
                $this->validateStructure($expected, $value[$key], $path.'.'.$key);
            }
            if (is_array($expected) && array_is_list($expected) && isset($expected[0])) {
                foreach ($value[$key] as $item) {
                    if (get_debug_type($item) !== get_debug_type($expected[0])) {
                        $this->reject($path.'.'.$key.' harus mengikuti struktur daftar master acuan.');
                    }
                    if (is_array($item)) {
                        $this->validateStructure($expected[0], $item, $path.'.'.$key);
                    }
                }
            }
        }
    }

    /** @param array<string, mixed> $config
     * @param  array<string, string>  $files
     */
    private function validateReferences(array $config, array $files, string $key): void
    {
        array_walk_recursive($config, function (mixed $value) use ($files, $key): void {
            $prefix = '/assets/renderers/'.$key.'/';
            if (is_string($value) && str_starts_with($value, $prefix)) {
                $asset = 'public/'.substr($value, strlen($prefix));
                if (! isset($files[$asset]) || ! $this->isAsset($asset)) {
                    $this->reject('Aset pada invitation.config.json tidak ditemukan di ZIP: '.$asset.'.');
                }
            }
        });
    }

    /** @return array<string, mixed> */
    private function json(string $contents, string $filename): array
    {
        if (strlen($contents) > 262144) {
            $this->reject($filename.' maksimal 256 KB.');
        }
        try {
            $value = json_decode($contents, true, 32, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            $this->reject($filename.' bukan JSON yang valid.');
        }
        if (! is_array($value)) {
            $this->reject($filename.' harus berupa objek JSON.');
        }

        return $value;
    }

    private function validateAsset(string $name, string $bytes, string $key): void
    {
        $extension = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
        $allowed = match ($extension) {
            'jpg', 'jpeg' => ['image/jpeg'], 'png' => ['image/png'], 'webp' => ['image/webp'],
            'wav' => ['audio/x-wav', 'audio/wav', 'audio/vnd.wave'], 'mp3' => ['audio/mpeg'],
            'webm' => ['video/webm', 'audio/webm'], 'mp4' => ['video/mp4'],
            'ttf' => ['font/sfnt', 'font/ttf', 'application/x-font-ttf'], 'otf' => ['font/otf', 'font/sfnt', 'application/vnd.ms-opentype'],
            'woff' => ['font/woff', 'application/font-woff'], 'woff2' => ['font/woff2'],
            'svg' => ['image/svg+xml', 'text/xml', 'text/plain'],
        };
        if (! in_array($mime, $allowed, true)) {
            $this->reject('Isi aset tidak sesuai jenis file: '.$name.'.');
        }
        if ($extension === 'svg') {
            $approved = public_path('assets/renderers/'.$key.'/'.substr($name, strlen('public/')));
            if (! is_file($approved) || ! hash_equals(hash_file('sha256', $approved), hash('sha256', $bytes))) {
                $this->reject('SVG harus berasal dari master terdaftar: '.$name.'. Gunakan WebP/PNG untuk gambar baru.');
            }
        }
        if (in_array($extension, ['jpg', 'jpeg', 'png', 'webp'], true)) {
            $dimensions = @getimagesizefromstring($bytes);
            if ($dimensions === false || $dimensions[0] > 6000 || $dimensions[1] > 6000) {
                $this->reject('Gambar tidak valid atau melebihi 6000 × 6000 piksel: '.$name.'.');
            }
        }
    }

    private function reject(string $message): never
    {
        throw ValidationException::withMessages(['template_zip' => $message]);
    }
}
