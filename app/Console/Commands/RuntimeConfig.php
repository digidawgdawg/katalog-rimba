<?php

namespace App\Console\Commands;

use App\Services\BundledInvitationRenderer;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('rimba:runtime-config {--host=127.0.0.1} {--port=8000}')]
#[Description('Ekspor konfigurasi proses lokal Rimba tanpa kredensial aplikasi')]
class RuntimeConfig extends Command
{
    public function handle(): int
    {
        if (! app()->environment(['local', 'testing'])) {
            $this->error('Pengelola pengembangan hanya tersedia pada lingkungan lokal.');

            return self::FAILURE;
        }
        $host = (string) $this->option('host');
        $port = filter_var($this->option('port'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1024, 'max_range' => 65535]]);
        if ($port === false || ($host !== 'localhost' && ! filter_var($host, FILTER_VALIDATE_IP))) {
            $this->error('Alamat atau port server lokal tidak valid.');

            return self::FAILURE;
        }
        $address = str_contains($host, ':') ? '['.$host.']' : $host;
        $probeHost = in_array($host, ['0.0.0.0', '::'], true) ? '127.0.0.1' : $address;
        $services = [[
            'id' => 'web', 'origin' => 'http://'.$probeHost.':'.$port,
            'command' => PHP_BINARY, 'cwd' => public_path(),
            'args' => ['-d', 'upload_max_filesize=25M', '-d', 'post_max_size=512M', '-d', 'max_file_uploads=24', '-S', $address.':'.$port, '-t', public_path(), base_path('vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php')],
            'health' => ['url' => 'http://'.$probeHost.':'.$port.'/up', 'header' => 'X-Rimba-Service', 'value' => 'catalog'],
        ]];
        $ports = [$port];
        $external = [];
        foreach (['warm-narrative', 'prada-melati', 'insang-kencana', 'twilight-castle', 'noir-vow'] as $theme) {
            if (app(BundledInvitationRenderer::class)->available($theme)) {
                continue;
            }
            $origin = config('rimba.react_renderers.'.$theme);
            if (! $origin) {
                continue;
            }
            $parts = is_string($origin) ? parse_url($origin) : false;
            if (! $parts || ! filter_var($origin, FILTER_VALIDATE_URL)
                || isset($parts['user']) || isset($parts['pass']) || isset($parts['query']) || isset($parts['fragment'])
                || ! in_array($parts['path'] ?? '', ['', '/'], true)) {
                $this->error('Origin renderer '.$theme.' tidak valid.');

                return self::FAILURE;
            }
            if ($parts['scheme'] === 'https') {
                $external[] = ['id' => $theme, 'origin' => rtrim($origin, '/')];

                continue;
            }
            $rendererPort = $parts['port'] ?? 80;
            if ($parts['scheme'] !== 'http' || ! in_array($parts['host'], ['127.0.0.1', 'localhost'], true)
                || $rendererPort < 1024 || in_array($rendererPort, $ports, true)) {
                $this->error('Renderer '.$theme.' harus memakai origin lokal dengan port yang berbeda.');

                return self::FAILURE;
            }
            $ports[] = $rendererPort;
            $args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', base_path('Start-OriginalTheme.ps1'), '-Theme', $theme, '-Port', (string) $rendererPort, '-Integrated'];
            $runtimePaths = ['prada-melati' => 'adat/kenangan/prada-melati', 'insang-kencana' => 'adat/kenangan/insang-kencana', 'twilight-castle' => 'dongeng/kisah/twilight-castle'];
            $runtime = isset($runtimePaths[$theme]) ? storage_path('app/private/theme-previews/npm-compatible-4dad614/invitation/themes/'.$runtimePaths[$theme]) : null;
            $origins = implode(',', array_unique([$services[0]['origin'], 'http://127.0.0.1:'.$port, 'http://localhost:'.$port]));
            $services[] = [
                'id' => $theme, 'origin' => rtrim($origin, '/'), 'cwd' => $runtime ?? base_path(),
                'command' => $runtime ? 'node' : 'powershell.exe',
                'args' => $runtime ? [$runtime.'/node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', (string) $rendererPort] : $args,
                'prepare' => ['command' => 'powershell.exe', 'args' => $runtime ? [...$args, '-PrepareOnly', '-Build', '-StudioOrigins', $origins] : [...$args, '-PrepareOnly']],
                'health' => ['url' => rtrim($origin, '/').'/rimba', 'marker' => 'data-rimba-renderer="'.$theme.'"'],
            ];
        }
        $this->line(json_encode(['version' => 1, 'workspace' => base_path(), 'services' => $services, 'external' => $external], JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES));

        return self::SUCCESS;
    }
}
