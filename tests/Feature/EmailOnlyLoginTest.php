<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class EmailOnlyLoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_disabled_google_keeps_password_authentication_even_when_credentials_exist(): void
    {
        config(['services.google.enabled' => false, 'services.google.client_id' => 'test', 'services.google.client_secret' => 'test']);
        foreach (['/login' => 'Kata sandi', '/register' => 'Buat Akun'] as $url => $label) {
            $response = $this->get($url)->assertOk()->assertSee($label)->assertSee('Lanjutkan dengan Google')
                ->assertDontSee('href="'.route('google.redirect').'"', false)
                ->assertDontSee('href="https://fonts.googleapis.com', false);
            $this->assertStringNotContainsString('fonts.googleapis.com', $response->headers->get('Content-Security-Policy'));
            $document = new \DOMDocument;
            $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
            $this->assertSame(1, (new \DOMXPath($document))->query('//button[@data-google-login and @disabled and @type="button"]')->length);
        }
        $this->get('/admin/login')->assertOk()->assertSee('Kata sandi')->assertDontSee('Lanjutkan dengan Google');
    }

    public function test_google_font_stylesheet_is_loaded_only_when_the_csp_allows_it(): void
    {
        config(['services.google.enabled' => true, 'services.google.client_id' => 'test', 'services.google.client_secret' => 'test']);
        foreach (['/login', '/register'] as $url) {
            $response = $this->get($url)->assertOk()->assertSee('href="https://fonts.googleapis.com/css2?family=Google+Sans', false);
            $this->assertStringContainsString('https://fonts.googleapis.com', $response->headers->get('Content-Security-Policy'));
        }
    }

    public function test_google_endpoints_are_disabled_without_contacting_the_provider(): void
    {
        Http::preventStrayRequests();
        config(['services.google.enabled' => false, 'services.google.client_id' => 'test', 'services.google.client_secret' => 'test']);
        $this->get('/auth/google')->assertNotFound();
        $this->withSession(['google_state' => 'valid-state'])->get('/auth/google/callback?state=valid-state&code=example')->assertNotFound();
        Http::assertNothingSent();
        $this->assertGuest('web');
        $this->assertGuest('admin');
        $this->assertDatabaseCount('users', 0);
    }
}
