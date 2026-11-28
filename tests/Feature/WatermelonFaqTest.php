<?php

namespace Tests\Feature;

use App\Models\SiteSetting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WatermelonFaqTest extends TestCase
{
    use RefreshDatabase;

    public function test_home_faq_uses_a_labelled_native_accordion_with_the_rimba_answers(): void
    {
        $response = $this->get('/')->assertOk();
        $xpath = $this->xpath($response->getContent());
        $section = $xpath->query('//section[@id="faq" and @aria-labelledby="faq-heading"]')->item(0);
        $this->assertNotNull($section);
        $items = $xpath->query('.//details[@name="rimba-faq"]', $section);
        $this->assertSame(8, $items->length);
        foreach ($items as $item) {
            $trigger = $xpath->query('./summary', $item)->item(0);
            $this->assertNotNull($trigger);
            $panel = $xpath->query('.//*[@id="'.$trigger->getAttribute('aria-controls').'"]', $item)->item(0);
            $this->assertNotNull($panel);
            $this->assertFalse($panel->hasAttribute('hidden'), 'Native details must remain usable without JavaScript.');
            $this->assertSame($trigger->getAttribute('id'), $panel->getAttribute('aria-labelledby'));
        }
        $response->assertSee('Paket ditetapkan saat pemesanan')->assertSee('Kenangan')->assertSee('Kisah')->assertSee('Warisan')->assertSee('RSVP');
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('framework/testing/watermelon-faq/home.html'), $response->getContent());
        }
    }

    public function test_faq_payment_copy_follows_the_payment_mode(): void
    {
        config(['rimba.payments_enabled' => true, 'rimba.payment_method' => 'manual_transfer']);
        $this->get('/')->assertOk()->assertSee('bukti transfer')->assertSee('pembayaran disetujui');
        config(['rimba.payments_enabled' => false]);
        $html = $this->get('/')->assertOk()->getContent();
        $xpath = $this->xpath($html);
        $section = $xpath->query('//section[@id="faq"]')->item(0);
        $this->assertStringNotContainsString('Bagaimana cara melakukan pembayaran?', $section->textContent);
        $this->assertStringNotContainsString('bukti transfer', $section->textContent);
    }

    public function test_admin_faq_content_is_preserved_and_escaped(): void
    {
        SiteSetting::create(['key' => 'homepage', 'value' => array_replace(config('rimba.copy'), ['faq' => [['question' => 'Pertanyaan pilihan admin?', 'answer' => 'Jawaban <script>tetap aman</script>.']]])]);
        $this->get('/')->assertOk()->assertSee('Pertanyaan pilihan admin?')->assertSee('Jawaban &lt;script&gt;tetap aman&lt;/script&gt;.', false)->assertDontSee('<script>tetap aman</script>', false);
    }

    public function test_english_faq_translates_the_new_questions_and_answers(): void
    {
        $response = $this->get('/en')->assertOk()->assertSee('What is included in each Rimba package?')->assertSee('How do I share my invitation and receive RSVPs?');
        if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
            $this->writeVisualFixture(storage_path('framework/testing/watermelon-faq/home-en.html'), $response->getContent());
        }
    }

    private function xpath(string $html): \DOMXPath
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);

        return new \DOMXPath($document);
    }
}
