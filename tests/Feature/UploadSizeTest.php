<?php

namespace Tests\Feature;

use App\Services\UploadLimits;
use Tests\TestCase;

class UploadSizeTest extends TestCase
{
    public function test_oversized_upload_has_a_clear_error_and_an_internal_return_link(): void
    {
        $this->withHeader('Referer', 'https://outside.example/unsafe')
            ->withServerVariables(['CONTENT_LENGTH' => (string) PHP_INT_MAX])
            ->post('/invitations/123')
            ->assertStatus(413)
            ->assertSee('Ukuran unggahan terlalu besar')
            ->assertSee('/invitations/123/edit')
            ->assertDontSee('outside.example')
            ->assertHeader('X-Content-Type-Options', 'nosniff');
    }

    public function test_oversized_api_upload_returns_json_instead_of_an_html_page(): void
    {
        $this->withServerVariables(['CONTENT_LENGTH' => (string) PHP_INT_MAX])
            ->postJson('/api/v1/invitations/example/rsvp')
            ->assertStatus(413)
            ->assertJsonPath('message', 'Ukuran unggahan terlalu besar. Kurangi jumlah atau ukuran file, lalu coba lagi.');
    }

    public function test_oversized_admin_upload_returns_to_the_admin_dashboard(): void
    {
        $this->withServerVariables(['CONTENT_LENGTH' => (string) PHP_INT_MAX])
            ->post('/admin/themes/import')
            ->assertStatus(413)
            ->assertSee('href="/admin"', false);
    }

    public function test_php_upload_sizes_handle_units_and_unlimited_values(): void
    {
        $limits = new UploadLimits;
        foreach (['8M' => 8388608, '140M' => 146800640, '1G' => 1073741824, '512K' => 524288, '2048' => 2048, '0' => null, '-1' => null] as $value => $expected) {
            $this->assertSame($expected, $limits->bytes((string) $value));
        }
    }
}
