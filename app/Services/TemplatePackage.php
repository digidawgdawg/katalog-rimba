<?php

namespace App\Services;

use App\Models\Theme;
use DOMDocument;
use DOMElement;
use DOMNode;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;
use ZipArchive;

class TemplatePackage
{
    private const MaxEntryBytes = 2097152;

    private const MaxTotalBytes = 20971520;

    public function __construct(private PrivateFilePath $paths, private WordPressTemplateConverter $wordpress, private MasterTemplatePackage $masters) {}

    /** @return array{manifest: array<string, mixed>, files: array<string, string>} */
    public function prepare(UploadedFile $upload): array
    {
        $zip = new ZipArchive;
        if ($zip->open($upload->getRealPath(), ZipArchive::CHECKCONS) !== true) {
            $this->reject('File ZIP tidak dapat dibaca atau rusak.');
        }
        $files = [];
        $seen = [];
        $total = 0;
        $master = false;
        for ($index = 0; $index < $zip->numFiles; $index++) {
            if (basename($zip->getNameIndex($index)) === 'template.manifest.json') {
                $master = true;
                break;
            }
        }
        $entryLimit = $master ? 20971520 : self::MaxEntryBytes;
        $totalLimit = $master ? 62914560 : self::MaxTotalBytes;
        try {
            if ($zip->numFiles > ($master ? 512 : 64)) {
                $this->reject('ZIP maksimal berisi '.($master ? 512 : 64).' file dan folder.');
            }
            for ($index = 0; $index < $zip->numFiles; $index++) {
                $stat = $zip->statIndex($index);
                if ($stat === false) {
                    $this->reject('Daftar file ZIP tidak dapat dibaca.');
                }
                $name = $stat['name'];
                if (! preg_match('~\A[a-zA-Z0-9][a-zA-Z0-9_./-]{0,199}\z~', $name) || str_contains($name, '..') || isset($seen[strtolower($name)])) {
                    $this->reject('Nama file di ZIP tidak aman atau berulang. Gunakan huruf, angka, garis bawah, dan tanda hubung.');
                }
                $seen[strtolower($name)] = true;
                $zip->getExternalAttributesIndex($index, $system, $attributes);
                if ((($attributes >> 16) & 0xF000) === 0xA000 || ($stat['encryption_method'] ?? 0) !== 0) {
                    $this->reject('ZIP tidak boleh berisi symbolic link atau file terenkripsi.');
                }
                if (str_ends_with($name, '/')) {
                    continue;
                }
                if ($stat['size'] > $entryLimit || $total + $stat['size'] > $totalLimit) {
                    $this->reject($master ? 'Isi ZIP master maksimal 60 MB, dengan setiap file maksimal 20 MB.' : 'Isi ZIP maksimal 20 MB, dengan setiap file maksimal 2 MB.');
                }
                $stream = $zip->getStream($name);
                if ($stream === false) {
                    $this->reject('Salah satu file di dalam ZIP tidak dapat dibaca.');
                }
                try {
                    $bytes = stream_get_contents($stream, $entryLimit + 1);
                } finally {
                    fclose($stream);
                }
                if ($bytes === false || strlen($bytes) !== (int) $stat['size']) {
                    $this->reject('Ukuran isi ZIP tidak sesuai atau melampaui batas.');
                }
                $total += strlen($bytes);
                $files[$name] = $bytes;
            }
        } finally {
            $zip->close();
        }
        $manifestName = $master ? 'template.manifest.json' : 'template.json';
        if (! isset($files[$manifestName])) {
            $manifests = array_values(array_filter(array_keys($files), fn (string $name): bool => str_ends_with($name, '/'.$manifestName)));
            if (count($manifests) === 1) {
                $prefix = substr($manifests[0], 0, -strlen($manifestName));
                if (count(array_filter(array_keys($files), fn (string $name): bool => ! str_starts_with($name, $prefix))) === 0) {
                    $files = array_combine(array_map(fn (string $name): string => substr($name, strlen($prefix)), array_keys($files)), array_values($files));
                }
            }
        }
        if ($master) {
            return $this->masters->prepare($files);
        }
        if (! isset($files['template.json']) && count(array_filter(array_keys($files), fn (string $name): bool => str_contains($name, 'wp-content/') || in_array(strtolower(basename($name)), ['functions.php', 'index.php', 'theme.json'], true))) > 0) {
            $this->reject('ZIP masih berupa sumber WordPress. Siapkan ekspor HTML statis beserta template.json sesuai Contoh WordPress sebelum mengimpor.');
        }
        if (isset($files['template.json']) && strlen($files['template.json']) <= 16384) {
            $files['template.json'] = preg_replace('/^\xEF\xBB\xBF/', '', $files['template.json']);
            $metadata = json_decode($files['template.json'], true);
            if (is_array($metadata) && ($metadata['format'] ?? '') === 'rimba-wordpress-export') {
                $files = $this->wordpress->convert($files);
            }
        }
        $requiredFiles = ['template.json', 'cover.html', 'style.css'];
        $missingFiles = array_diff($requiredFiles, array_keys($files));
        if ($missingFiles !== []) {
            $this->reject('File wajib belum ditemukan: '.implode(', ', $missingFiles).'. Gunakan Contoh ZIP dan pertahankan struktur filenya.');
        }
        foreach ($requiredFiles as $required) {
            $limitKb = $required === 'template.json' ? 16 : 64;
            if (strlen($files[$required]) > $limitKb * 1024) {
                $this->reject($required.' melebihi '.$limitKb.' KB. Kurangi ukuran file, lalu unggah kembali.');
            }
        }
        foreach ($files as $name => $bytes) {
            if (in_array($name, ['template.json', 'cover.html', 'style.css'], true)) {
                if (! mb_check_encoding($bytes, 'UTF-8')) {
                    $this->reject('File teks template harus menggunakan UTF-8.');
                }
                $files[$name] = preg_replace('/^\xEF\xBB\xBF/', '', $bytes);

                continue;
            }
            if (! str_starts_with($name, 'assets/') || ! $this->isImage($name)) {
                $this->reject('Aset hanya mendukung JPG, PNG, atau WebP di folder assets. PHP, Blade, JavaScript, dan SVG tidak didukung.');
            }
            $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
            $expected = match (strtolower(pathinfo($name, PATHINFO_EXTENSION))) {
                'jpg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp',
            };
            try {
                $dimensions = getimagesizefromstring($bytes);
            } catch (Throwable) {
                $dimensions = false;
            }
            if ($mime !== $expected || $dimensions === false || $dimensions[0] > 6000 || $dimensions[1] > 6000) {
                $this->reject('Gambar aset tidak valid atau melebihi 6000 × 6000 piksel.');
            }
        }
        try {
            $manifest = json_decode($files['template.json'], true, 32, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            $this->reject('template.json tidak valid. Gunakan struktur dari contoh ZIP.');
        }
        $validator = Validator::make(is_array($manifest) ? $manifest : [], [
            'format' => ['required', 'in:rimba-template'], 'version' => ['required', 'integer', 'in:1'],
            'name' => ['required', 'string', 'max:100'],
            'slug' => ['required', 'string', 'max:80', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/'],
            'category' => ['required', 'in:Minimalis,Floral,Elegan,Adat'],
            'design' => ['required', 'in:'.implode(',', array_keys(config('rimba.base_designs')))],
            'thumbnail' => ['required', 'string', 'max:200'],
            'source' => ['sometimes', 'in:rimba,wordpress'],
        ]);
        if ($validator->fails()) {
            $this->reject('Identitas di template.json belum lengkap atau bukan format Rimba versi 1.');
        }
        $manifest = $validator->validated();
        if (! isset($files[$manifest['thumbnail']]) || ! $this->isImage($manifest['thumbnail'])) {
            $this->reject('Gambar thumbnail pada template.json harus menunjuk ke aset gambar di dalam ZIP.');
        }
        $files['cover.html'] = $this->sanitizeCover($files['cover.html'], $files);
        $files['style.css'] = $this->sanitizeCss($files['style.css'], $files);

        return ['manifest' => $manifest, 'files' => $files];
    }

    /** @param array{manifest: array<string, mixed>, files: array<string, string>} $prepared
     * @return array{version: int, directory: string, thumbnail: string, files: list<string>}
     */
    public function store(array $prepared): array
    {
        $package = ['version' => 1, 'directory' => 'templates/'.Str::uuid(), 'thumbnail' => $prepared['manifest']['thumbnail'], 'files' => array_keys($prepared['files']), 'source' => $prepared['manifest']['source'] ?? 'rimba'];
        if ($package['source'] === 'master') {
            $package['theme_id'] = $prepared['manifest']['theme_id'];
        }
        try {
            foreach ($prepared['files'] as $name => $bytes) {
                if (! Storage::disk('local')->put($package['directory'].'/'.$name, $bytes)) {
                    throw new RuntimeException('Template tidak dapat disimpan.');
                }
            }
        } catch (Throwable $exception) {
            $this->discard($package);
            throw $exception;
        }

        return $package;
    }

    /** Only call for a package from a failed import or a deleted owning theme.
     * @param  array<string, mixed>  $package
     */
    public function discard(array $package): void
    {
        $directory = $package['directory'] ?? '';
        if (is_string($directory) && preg_match('~\Atemplates/[a-f0-9-]{36}\z~', $directory)) {
            if (Theme::where('template_package->directory', $directory)->exists()) {
                return;
            }
            $root = realpath(Storage::disk('local')->path(''));
            $target = realpath(Storage::disk('local')->path($directory));
            if ($root !== false && $target !== false && str_replace('\\', '/', $target) === rtrim(str_replace('\\', '/', $root), '/').'/'.$directory) {
                Storage::disk('local')->deleteDirectory($directory);
            }
        }
    }

    public function path(Theme $theme, string $filename): ?string
    {
        $package = $theme->template_package;
        if (! is_array($package) || ! preg_match('~\Atemplates/[a-f0-9-]{36}\z~', $package['directory'] ?? '') || ! in_array($filename, $package['files'] ?? [], true)) {
            return null;
        }

        return $this->paths->resolve($package['directory'], $package['directory'].'/'.$filename);
    }

    /** @return array<string, string> */
    public function assetUrls(Theme $theme): array
    {
        $urls = [];
        foreach ($theme->template_package['files'] ?? [] as $filename) {
            if (str_starts_with($filename, 'assets/') && $this->isImage($filename)) {
                $urls['[[asset:'.$filename.']]'] = route('templates.asset', [$theme, $filename]);
            }
        }

        return $urls;
    }

    public function isImage(string $name): bool
    {
        return in_array(strtolower(pathinfo($name, PATHINFO_EXTENSION)), ['png', 'jpg', 'jpeg', 'webp'], true);
    }

    /** @param array<string, string> $files */
    private function sanitizeCover(string $html, array $files): string
    {
        if (preg_match('/<\?|<\s*!\s*(?:DOCTYPE|ENTITY)|\{\{|\{!!|@(php|include|extends|component)\b/i', $html)) {
            $this->reject('HTML tidak boleh berisi PHP, Blade, atau deklarasi dokumen.');
        }
        $document = new DOMDocument('1.0', 'UTF-8');
        $previous = libxml_use_internal_errors(true);
        try {
            $loaded = $document->loadHTML('<?xml encoding="UTF-8"><div id="rimba-import-root">'.$html.'</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }
        $root = $document->getElementById('rimba-import-root');
        if (! $loaded || ! $root) {
            $this->reject('Sampul HTML tidak dapat dibaca.');
        }
        $walk = function (DOMNode $parent) use (&$walk, $files): void {
            foreach (iterator_to_array($parent->childNodes) as $node) {
                if ($node->nodeType === XML_COMMENT_NODE) {
                    $parent->removeChild($node);

                    continue;
                }
                if (! $node instanceof DOMElement) {
                    continue;
                }
                if (! in_array(strtolower($node->tagName), ['main', 'section', 'div', 'header', 'footer', 'article', 'h1', 'h2', 'h3', 'h4', 'p', 'span', 'strong', 'em', 'b', 'i', 'small', 'br', 'hr', 'a', 'img', 'figure', 'figcaption', 'ul', 'ol', 'li'], true)) {
                    $this->reject('Sampul hanya mendukung HTML tampilan. Script, form, iframe, dan SVG tidak diizinkan.');
                }
                foreach (iterator_to_array($node->attributes) as $attribute) {
                    if (! in_array($attribute->name, ['class', 'id', 'aria-label', 'aria-hidden', 'role', 'alt', 'width', 'height', 'loading', 'href', 'src', 'data-open-invitation'], true)) {
                        $this->reject('Atribut HTML tidak didukung. Hindari event JavaScript dan style inline.');
                    }
                    if ($attribute->name === 'href' && ! preg_match('/^#[a-zA-Z][a-zA-Z0-9_-]*$/', $attribute->value)) {
                        $this->reject('Tautan pada sampul harus mengarah ke bagian undangan, misalnya #invitation-content.');
                    }
                    if ($attribute->name === 'src' && (! preg_match('~^\[\[asset:([a-zA-Z0-9_/.-]+)\]\]$~', $attribute->value, $match) || ! isset($files[$match[1]]) || ! $this->isImage($match[1]))) {
                        $this->reject('Gambar sampul harus memakai penanda [[asset:assets/nama-file]].');
                    }
                }
                $walk($node);
            }
        };
        $walk($root);
        $safe = '';
        foreach ($root->childNodes as $node) {
            $safe .= $document->saveHTML($node);
        }
        foreach (['[[bride]]', '[[groom]]', '[[guest]]'] as $required) {
            if (! str_contains($safe, $required)) {
                $this->reject('Sampul wajib memakai [[bride]], [[groom]], dan [[guest]] agar bisa diedit pelanggan.');
            }
        }
        if (! str_contains($safe, 'href="#invitation-content"')) {
            $this->reject('Tambahkan tautan href="#invitation-content" untuk membuka undangan.');
        }
        preg_match_all('~\[\[([^\[\]]+)\]\]~', $safe, $tokens);
        foreach ($tokens[1] as $token) {
            if (in_array($token, ['bride', 'groom', 'guest', 'title', 'date', 'open_label'], true)) {
                continue;
            }
            if (! str_starts_with($token, 'asset:') || ! isset($files[substr($token, 6)]) || ! $this->isImage(substr($token, 6))) {
                $this->reject('Sampul berisi penanda data yang tidak didukung.');
            }
        }

        return $safe;
    }

    /** @param array<string, string> $files */
    private function sanitizeCss(string $css, array $files): string
    {
        $css = preg_replace('~/\*.*?\*/~s', '', $css);
        if (str_contains($css, '\\') || preg_match('~//|(?:https?|data|javascript|vbscript|file|blob)\s*:|expression\s*\(|behavior\s*:|-moz-binding|image-set\s*\(|@(?!media\b)~i', $css)) {
            $this->reject('CSS hanya mendukung gaya lokal dan @media, tanpa impor font, script, atau URL eksternal.');
        }
        $css = preg_replace_callback('~url\s*\(\s*([\'"]?)(.*?)\1\s*\)~is', function (array $match) use ($files): string {
            if (! preg_match('~^\[\[asset:([a-zA-Z0-9_/.-]+)\]\]$~', trim($match[2]), $asset) || ! isset($files[$asset[1]]) || ! $this->isImage($asset[1])) {
                $this->reject('URL gambar CSS harus memakai [[asset:assets/nama-file]].');
            }

            return 'url("[[asset:'.$asset[1].']]")';
        }, $css);

        return $this->scopeCss($css);
    }

    private function scopeCss(string $css): string
    {
        $output = '';
        $position = 0;
        $length = strlen($css);
        while (trim(substr($css, $position)) !== '') {
            $open = strpos($css, '{', $position);
            if ($open === false) {
                $this->reject('Struktur CSS tidak valid. Gunakan aturan CSS biasa dan @media.');
            }
            $header = trim(substr($css, $position, $open - $position));
            $depth = 1;
            for ($end = $open + 1; $end < $length && $depth > 0; $end++) {
                $depth += $css[$end] === '{' ? 1 : ($css[$end] === '}' ? -1 : 0);
            }
            if ($depth !== 0) {
                $this->reject('Kurung CSS belum berpasangan.');
            }
            $body = substr($css, $open + 1, $end - $open - 2);
            if (preg_match('/^@media\b/i', $header)) {
                if (! preg_match('/^@media[ a-zA-Z0-9():.,\/_%<>=-]+$/', $header)) {
                    $this->reject('Aturan media CSS tidak valid.');
                }
                $output .= $header.'{'.$this->scopeCss($body).'}';
            } else {
                if ($header === '' || str_contains($header, '@') || str_contains($body, '{') || str_contains($header, ';')) {
                    $this->reject('CSS bertingkat, @keyframes, dan at-rule selain @media belum didukung.');
                }
                $selectors = preg_split('/,(?![^(]*\))/', $header);
                $selectors = array_map(fn (string $selector): string => preg_match('/^(?:html|body|:root|\.invitation)(?=$|[\s.:\[#>+~])/', trim($selector))
                    ? preg_replace('/^(?:html|body|:root|\.invitation)/', '.imported-template', trim($selector))
                    : '.imported-template '.trim($selector), $selectors);
                $output .= implode(', ', $selectors).'{'.$body.'}';
            }
            $position = $end;
        }

        return $output;
    }

    private function reject(string $message): never
    {
        throw ValidationException::withMessages(['template_zip' => $message]);
    }
}
