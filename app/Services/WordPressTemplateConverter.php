<?php

namespace App\Services;

use DOMDocument;
use DOMElement;
use DOMXPath;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class WordPressTemplateConverter
{
    /** @param array<string, string> $files
     * @return array<string, string>
     */
    public function convert(array $files): array
    {
        $manifest = json_decode($files['template.json'], true);
        $validation = Validator::make($manifest, [
            'version' => ['required', 'integer', 'in:1'],
            'entry' => ['required', 'string', 'max:200', 'ends_with:.html'],
            'styles' => ['required', 'array', 'min:1', 'max:8'],
            'styles.*' => ['required', 'string', 'max:200', 'ends_with:.css', 'distinct'],
            'thumbnail' => ['required', 'string', 'max:200'],
        ]);
        if ($validation->fails()) {
            $this->reject('Ekspor WordPress membutuhkan entry HTML, daftar styles CSS, dan thumbnail. Ikuti Contoh WordPress.');
        }
        $settings = $validation->validated();
        $textFiles = array_merge(['template.json', $settings['entry']], $settings['styles']);
        foreach ($textFiles as $name) {
            if (! isset($files[$name]) || strlen($files[$name]) > ($name === 'template.json' ? 16384 : 65536) || ! mb_check_encoding($files[$name], 'UTF-8')) {
                $this->reject('File ekspor belum lengkap atau terlalu besar. HTML/CSS maksimal 64 KB per file dan harus UTF-8.');
            }
            $files[$name] = preg_replace('/^\xEF\xBB\xBF/', '', $files[$name]);
        }
        $assets = [];
        $converted = [];
        foreach ($files as $name => $bytes) {
            if (in_array($name, $textFiles, true)) {
                continue;
            }
            if (! preg_match('~^(?:wp-content/|assets/).+\.(png|jpe?g|webp)$~i', $name, $match)) {
                $this->reject('Ekspor WordPress hanya menerima HTML, CSS, dan gambar lokal. PHP, plugin, JavaScript, dan cadangan database tidak dapat diimpor.');
            }
            $target = 'assets/wordpress/'.hash('sha256', $name).'.'.strtolower($match[1]);
            $assets[$name] = $target;
            $converted[$target] = $bytes;
        }
        if (! isset($assets[$settings['thumbnail']])) {
            $this->reject('Thumbnail WordPress harus menunjuk gambar yang disertakan di dalam ZIP.');
        }
        $html = preg_replace('~<!DOCTYPE\s+html\s*>~i', '', $files[$settings['entry']]);
        if (preg_match('~<\?|<!\s*(?:DOCTYPE|ENTITY)~i', $html)) {
            $this->reject('Gunakan ekspor HTML statis tanpa PHP atau deklarasi dokumen eksternal.');
        }
        $document = new DOMDocument('1.0', 'UTF-8');
        $previous = libxml_use_internal_errors(true);
        try {
            $loaded = $document->loadHTML('<?xml encoding="UTF-8">'.$html, LIBXML_NONET);
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }
        $body = $document->getElementsByTagName('body')->item(0);
        if (! $loaded || ! $body instanceof DOMElement) {
            $this->reject('Halaman HTML WordPress tidak dapat dibaca.');
        }
        $xpath = new DOMXPath($document);
        if ($xpath->query('//script|//iframe|//object|//embed|//form|//style')->length > 0) {
            $this->reject('Ekspor masih bergantung pada script, form, iframe, atau style tertanam. Gunakan HTML statis dan pindahkan gaya ke CSS lokal.');
        }
        foreach ($xpath->query('//link[contains(concat(" ", normalize-space(@rel), " "), " stylesheet ")]') as $link) {
            $path = $this->localPath($link->getAttribute('href'), $settings['entry']);
            if (! in_array($path, $settings['styles'], true)) {
                $this->reject('Semua stylesheet HTML harus disertakan pada daftar styles di template.json.');
            }
        }
        $css = '';
        foreach ($settings['styles'] as $stylesheet) {
            $css .= $this->rewriteCss($files[$stylesheet], $stylesheet, $assets)."\n";
        }
        if ($body->hasAttribute('style')) {
            $css .= '.wordpress-cover{'.$this->rewriteCss($body->getAttribute('style'), $settings['entry'], $assets).'}';
        }
        foreach ($xpath->query('.//*[@data-rimba-field]', $body) as $element) {
            $field = $element->getAttribute('data-rimba-field');
            if (! in_array($field, ['bride', 'groom', 'guest', 'title', 'date', 'open_label'], true)) {
                $this->reject('Penanda data WordPress tidak didukung. Gunakan data-rimba-field dari contoh.');
            }
            $element->textContent = '[['.$field.']]';
            $element->removeAttribute('data-rimba-field');
        }
        foreach ($xpath->query('.//*', $body) as $index => $element) {
            if ($element->hasAttribute('data-rimba-open')) {
                if ($element->tagName !== 'a') {
                    $this->reject('Penanda data-rimba-open harus dipasang pada tautan a.');
                }
                $element->setAttribute('href', '#invitation-content');
                $element->setAttribute('data-open-invitation', '');
                $element->removeAttribute('data-rimba-open');
            }
            if ($element->tagName === 'img' && $element->hasAttribute('src')) {
                $element->setAttribute('src', $this->assetToken($element->getAttribute('src'), $settings['entry'], $assets));
                foreach (['srcset', 'sizes', 'decoding', 'fetchpriority'] as $attribute) {
                    $element->removeAttribute($attribute);
                }
            }
            if ($element->hasAttribute('style')) {
                $class = 'rimba-wp-inline-'.$index;
                $css .= '.'.$class.'{'.$this->rewriteCss($element->getAttribute('style'), $settings['entry'], $assets).'}';
                $element->setAttribute('class', trim($element->getAttribute('class').' '.$class));
                $element->removeAttribute('style');
            }
        }
        $wrapper = $document->createElement('section');
        $wrapper->setAttribute('class', trim('wordpress-cover '.$body->getAttribute('class')));
        if ($body->hasAttribute('id')) {
            $wrapper->setAttribute('id', $body->getAttribute('id'));
        }
        while ($body->firstChild) {
            $wrapper->appendChild($body->firstChild);
        }
        $manifest = array_intersect_key($manifest, array_flip(['name', 'slug', 'category', 'design', 'version']));
        $manifest += ['format' => 'rimba-template', 'source' => 'wordpress', 'thumbnail' => $assets[$settings['thumbnail']]];
        $converted['template.json'] = json_encode($manifest, JSON_THROW_ON_ERROR);
        $converted['cover.html'] = $document->saveHTML($wrapper);
        $converted['style.css'] = $css;

        return $converted;
    }

    /** @param array<string, string> $assets */
    private function rewriteCss(string $css, string $base, array $assets): string
    {
        $css = preg_replace('~/\*.*?\*/~s', '', $css);
        $css = preg_replace_callback('~url\s*\(\s*([\'"]?)(.*?)\1\s*\)~is', fn (array $match): string => 'url("'.$this->assetToken(trim($match[2]), $base, $assets).'")', $css);

        return preg_replace('~(^[ \t]*|[{},]\s*)(?:html\s+)?(?:body|html|:root)(?=$|[\s.:#\[>+\~{,])~mi', '$1.wordpress-cover', $css);
    }

    /** @param array<string, string> $assets */
    private function assetToken(string $url, string $base, array $assets): string
    {
        $path = $this->localPath($url, $base);
        if (! isset($assets[$path])) {
            $this->reject('Gambar yang dirujuk HTML/CSS tidak ditemukan di ZIP. Sertakan seluruh gambar lokal; aset tidak diunduh dari internet.');
        }

        return '[[asset:'.$assets[$path].']]';
    }

    private function localPath(string $url, string $base): string
    {
        $parts = parse_url($url);
        if ($parts === false || (isset($parts['scheme']) && ! in_array(strtolower($parts['scheme']), ['http', 'https'], true))) {
            $this->reject('Tautan aset WordPress tidak valid.');
        }
        $path = rawurldecode($parts['path'] ?? '');
        if ($path === '' || str_contains($path, '\\') || preg_match('/[\x00-\x1F\x7F]/', $path)) {
            $this->reject('Jalur aset WordPress tidak valid.');
        }
        $prefix = strpos($path, 'wp-content/');
        if ($prefix !== false) {
            $path = substr($path, $prefix);
        } elseif (! str_starts_with($path, '/') && ! isset($parts['host'])) {
            $path = (dirname($base) === '.' ? '' : dirname($base).'/').$path;
        }
        $segments = [];
        foreach (explode('/', $path) as $segment) {
            if ($segment === '' || $segment === '.') {
                continue;
            }
            if ($segment === '..') {
                if ($segments === []) {
                    $this->reject('Jalur aset keluar dari folder ZIP.');
                }
                array_pop($segments);
            } else {
                $segments[] = $segment;
            }
        }

        return implode('/', $segments);
    }

    private function reject(string $message): never
    {
        throw ValidationException::withMessages(['template_zip' => $message]);
    }
}
