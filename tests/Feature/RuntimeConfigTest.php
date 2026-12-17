<?php

namespace Tests\Feature;

use App\Models\Theme;
use App\Services\ReactInvitationRenderer;
use App\Services\UploadLimits;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class RuntimeConfigTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['rimba.bundled_renderers' => false]);
    }

    public function test_exports_only_the_local_services_needed_by_the_configured_renderers(): void
    {
        config(['rimba.react_renderers' => ['prada-melati' => 'http://127.0.0.1:3102', 'warm-narrative' => 'http://localhost:3101']]);
        $this->assertSame(0, Artisan::call('rimba:runtime-config'));
        $profile = json_decode(Artisan::output(), true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame(['web', 'warm-narrative', 'prada-melati'], array_column($profile['services'], 'id'));
        $this->assertSame(PHP_BINARY, $profile['services'][0]['command']);
        $this->assertContains('post_max_size=512M', $profile['services'][0]['args']);
        $this->assertContains('3102', $profile['services'][2]['args']);
        $this->assertStringContainsString('/rimba', $profile['services'][2]['health']['url']);
        $this->assertArrayNotHasKey('app_key', $profile);
        $this->assertArrayNotHasKey('database', $profile);
    }

    public function test_remote_and_disabled_renderers_are_not_started_as_local_processes(): void
    {
        config(['rimba.react_renderers' => ['prada-melati' => 'https://invitations.example.test', 'warm-narrative' => null]]);
        $this->assertSame(0, Artisan::call('rimba:runtime-config'));
        $profile = json_decode(Artisan::output(), true, flags: JSON_THROW_ON_ERROR);
        $this->assertCount(1, $profile['services']);
        $this->assertSame('https://invitations.example.test', $profile['external'][0]['origin']);
    }

    public function test_rejects_conflicting_ports_and_unsafe_renderer_origins(): void
    {
        config(['rimba.react_renderers' => ['prada-melati' => 'http://127.0.0.1:8000']]);
        $this->assertSame(1, Artisan::call('rimba:runtime-config'));
        config(['rimba.react_renderers' => ['prada-melati' => 'http://user:password@127.0.0.1:3102']]);
        $this->assertSame(1, Artisan::call('rimba:runtime-config'));
    }

    public function test_cannot_run_a_development_supervisor_in_production(): void
    {
        $this->app->detectEnvironment(fn (): string => 'production');
        $this->assertSame(1, Artisan::call('rimba:runtime-config'));
    }

    public function test_production_uses_local_renderers_unless_external_previews_are_enabled(): void
    {
        $this->app->detectEnvironment(fn (): string => 'production');
        config(['rimba.react_renderers' => ['warm-narrative' => 'https://preview.example.test']]);
        $theme = Theme::factory()->make(['template_package' => ['source' => 'digitalrimba', 'theme_id' => 'warm-narrative']]);
        $renderer = app(ReactInvitationRenderer::class);

        $this->assertNull($renderer->origin($theme));

        config(['rimba.allow_external_renderers' => true]);
        $this->assertSame('https://preview.example.test', $renderer->origin($theme));
    }

    public function test_mail_failover_cannot_write_account_email_bodies_to_application_logs(): void
    {
        $this->assertSame('array', config('mail.mailers.log.transport'));
        $this->assertNotContains('log', config('mail.mailers.failover.mailers'));
    }

    public function test_health_check_identifies_the_rimba_application(): void
    {
        $this->get('/up')->assertOk()->assertHeader('X-Rimba-Service', 'catalog');
    }

    public function test_local_health_reports_effective_upload_limits_without_exposing_them_in_production(): void
    {
        $this->app->detectEnvironment(fn (): string => 'local');
        $this->get('/up')->assertOk()->assertHeader('X-Rimba-Upload-Max-Bytes', (string) (app(UploadLimits::class)->fileMaxBytes() ?? 0));
        $this->app->detectEnvironment(fn (): string => 'production');
        $this->get('/up')->assertOk()->assertHeaderMissing('X-Rimba-Upload-Max-Bytes')->assertHeaderMissing('X-Rimba-Post-Max-Bytes');
    }
}
