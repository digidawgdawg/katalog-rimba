<?php

namespace Tests\Feature;

use App\Models\SiteSetting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class WhatsappContactLinkTest extends TestCase
{
    use RefreshDatabase;

    #[TestWith(['0812-3456-7890'])]
    #[TestWith(['+62 812 3456 7890'])]
    #[TestWith(['6281234567890'])]
    public function test_whatsapp_links_use_the_international_number_wa_me_requires(string $storedNumber): void
    {
        SiteSetting::create(['key' => 'contacts', 'value' => ['whatsapp' => $storedNumber, 'instagram' => null, 'tiktok' => null]]);

        $this->get('/')->assertOk()
            ->assertSee('href="https://wa.me/6281234567890"', false)
            ->assertDontSee('https://wa.me/0', false);
    }

    public function test_no_whatsapp_link_is_shown_without_a_number(): void
    {
        SiteSetting::create(['key' => 'contacts', 'value' => ['whatsapp' => null, 'instagram' => null, 'tiktok' => null]]);

        $this->get('/')->assertOk()->assertDontSee('wa.me', false);
    }
}
