<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\File;
use Illuminate\Testing\TestResponse;

abstract class TestCase extends BaseTestCase
{
    /** Exercise the real admin password login when a test depends on its session lifecycle. */
    protected function completeAdminLogin(User $admin): void
    {
        $this->post('/admin/login', ['email' => $admin->email, 'password' => 'password'])->assertRedirect('/admin');
        $this->assertAuthenticatedAs($admin, 'admin');
    }

    /** Business fixtures represent an authenticated administrator. */
    protected function asAdmin(User $user): static
    {
        return $this->actingAs($user, 'admin');
    }

    protected function writeVisualFixture(string $path, string $html): void
    {
        $publicRoot = realpath(public_path()).DIRECTORY_SEPARATOR;
        $html = preg_replace_callback('/<link\b[^>]*rel="stylesheet"[^>]*>/i', function (array $match) use ($publicRoot): string {
            if (! preg_match('/href="([^"]+)"/', $match[0], $href)) {
                return $match[0];
            }
            $assetPath = parse_url(html_entity_decode($href[1]), PHP_URL_PATH);
            $stylesheet = realpath(public_path(ltrim($assetPath ?? '', '/')));
            if (! $stylesheet || ! str_starts_with($stylesheet, $publicRoot) || ! str_ends_with($stylesheet, '.css')) {
                return $match[0];
            }

            return '<style data-fixture-styles>'.File::get($stylesheet).'</style>';
        }, $html);

        File::ensureDirectoryExists(dirname($path));
        File::put($path, $html);
    }

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Accept-Language', 'id-ID,id;q=0.9');
    }

    /** Loads the native reader document as a browser does, while retaining its authorization checks. */
    protected function invitationDocument(string $uri): TestResponse
    {
        $response = $this->get($uri);
        if ($response->getStatusCode() !== 200) {
            return $response;
        }
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $frame = (new \DOMXPath($document))->query('//iframe[@data-native-reader]')->item(0);

        return $frame ? $this->get($frame->getAttribute('src')) : $response;
    }
}
