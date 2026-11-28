<?php

namespace Tests\Feature;

use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class AdminContentEditorTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_the_selected_content_section_is_rendered(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/content')->assertOk()
            ->assertViewHas('contentSection', 'hero')->assertSee('name="content[hero_title]"', false)
            ->assertDontSee('name="content[hero_description]"', false)->assertDontSee('name="content[benefit_title]"', false)
            ->assertDontSee('Semua bagian beranda disimpan bersama.');
        $this->get('/admin/content?bagian=benefits')->assertOk()->assertViewHas('contentSection', 'benefits')
            ->assertSee('name="content[benefit_title]"', false)->assertDontSee('name="content[hero_title]"', false);
    }

    public function test_saving_one_section_keeps_other_current_content_and_ignores_unrelated_fields(): void
    {
        $copy = config('rimba.copy');
        $copy['footer_description'] = 'Footer yang sudah disimpan';
        SiteSetting::create(['key' => 'homepage', 'value' => $copy]);

        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/content', [
            '_content_section' => 'hero', 'content' => ['hero_title' => 'Judul baru Rimba', 'footer_description' => 'Tidak boleh mengganti footer'],
        ])->assertRedirect('/admin/content?bagian=hero')->assertSessionHasNoErrors();

        $saved = SiteSetting::getValue('homepage');
        $this->assertSame('Judul baru Rimba', $saved['hero_title']);
        $this->assertSame('Footer yang sudah disimpan', $saved['footer_description']);
        $this->assertSame($copy['benefits'], $saved['benefits']);
    }

    public function test_invalid_section_input_keeps_edits_and_focuses_the_correct_editor(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->from('/admin/content?bagian=hero')
            ->put('/admin/content', ['_content_section' => 'hero', 'content' => ['hero_title' => str_repeat('a', 2001)]])
            ->assertRedirect('/admin/content?bagian=hero')->assertSessionHasErrors('content.hero_title');
        $this->withCookie(config('session.cookie'), session()->getId())->get('/admin/content?bagian=hero')->assertOk()
            ->assertSee(str_repeat('a', 2001))->assertSee('id="content-hero_title-error"', false)
            ->assertSee('aria-invalid="true"', false)->assertDontSee('name="content[faq]', false);
        $this->assertDatabaseMissing('site_settings', ['key' => 'homepage']);
    }

    public function test_faq_can_be_replaced_without_requiring_the_other_homepage_sections(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/content', [
            '_content_section' => 'faq', 'content' => ['faq' => [['question' => 'Bagaimana cara mengedit?', 'answer' => 'Melalui dashboard Anda.']]],
        ])->assertRedirect('/admin/content?bagian=faq')->assertSessionHasNoErrors();
        $copy = SiteSetting::getValue('homepage');
        $this->assertCount(1, $copy['faq']);
        $this->assertSame(config('rimba.copy.hero_title'), $copy['hero_title']);
    }

    public function test_old_manual_review_settings_are_read_only_and_preserve_saved_data(): void
    {
        $copy = config('rimba.copy');
        $copy['reviews'] = [['name' => 'Sari & Liber', 'text' => 'Sangat membantu', 'rating' => 5]];
        SiteSetting::create(['key' => 'homepage', 'value' => $copy]);

        $this->asAdmin(User::factory()->create(['is_admin' => true]))->put('/admin/content', [
            '_content_section' => 'reviews', 'content' => ['reviews' => null],
        ])->assertSessionHasErrors('_content_section');
        $saved = SiteSetting::getValue('homepage');
        $this->assertSame($copy['reviews'], $saved['reviews']);
        $this->assertSame($copy['faq'], $saved['faq']);
    }

    public function test_unknown_content_sections_are_rejected(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->getJson('/admin/content?bagian=unknown')
            ->assertUnprocessable()->assertJsonValidationErrors('bagian');
        $this->putJson('/admin/content', ['_content_section' => 'unknown', 'content' => ['hero_title' => 'Invalid']])
            ->assertUnprocessable()->assertJsonValidationErrors('_content_section');
    }

    public function test_malformed_review_rows_are_rejected_without_saving_content(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->putJson('/admin/content', [
            '_content_section' => 'reviews', 'content' => ['reviews' => ['invalid row']],
        ])->assertUnprocessable()->assertJsonValidationErrors('_content_section');

        $this->assertDatabaseMissing('site_settings', ['key' => 'homepage']);
    }

    public function test_invalid_faq_values_render_readable_errors_without_overwriting_content(): void
    {
        $copy = config('rimba.copy');
        SiteSetting::create(['key' => 'homepage', 'value' => $copy]);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->from('/admin/content?bagian=faq')
            ->put('/admin/content', [
                '_content_section' => 'faq', 'content' => ['faq' => [['question' => ['invalid'], 'answer' => 'Jawaban yang belum disimpan']]],
            ])->assertRedirect('/admin/content?bagian=faq')->assertSessionHasErrors('content.faq.0.question');

        $this->withCookie(config('session.cookie'), session()->getId())->get('/admin/content?bagian=faq')->assertOk()
            ->assertSee('Jawaban yang belum disimpan')->assertSee('Kolom pertanyaan harus berupa teks.')
            ->assertSee('aria-describedby="content-faq-0-question-error"', false);
        $this->assertSame($copy, SiteSetting::getValue('homepage'));
    }

    public function test_process_editor_explains_the_text_controlled_by_direct_access_mode(): void
    {
        config(['rimba.payments_enabled' => false]);
        $this->asAdmin(User::factory()->create(['is_admin' => true]))->get('/admin/content?bagian=process')->assertOk()
            ->assertSee(config('rimba.direct_process_text.1'))->assertSee(config('rimba.direct_process_text.2'))
            ->assertSee('type="hidden" name="content[process][1][text]"', false)
            ->assertDontSee('id="content-process-1-text"', false);

        config(['rimba.payments_enabled' => true]);
        $this->get('/admin/content?bagian=process')->assertOk()->assertSee('id="content-process-1-text"', false);
    }

    public function test_every_content_section_has_one_editor_and_native_navigation(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true, 'name' => 'Pengelola Rimba']));

        foreach (config('rimba.admin_content_sections') as $key => $section) {
            $response = $this->get('/admin/content?bagian='.$key)->assertOk()
                ->assertViewHas('contentSection', $key)->assertSee('Simpan '.$section['label']);
            $document = new \DOMDocument;
            $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
            $xpath = new \DOMXPath($document);
            $this->assertSame(1, $xpath->query('//form[@data-admin-content-form]')->length);
            $this->assertSame(1, $xpath->query('//nav[@aria-label="Bagian beranda"]//a[@aria-current="page"]')->length);
            $this->assertSame(7, $xpath->query('//select[@name="bagian"]/option')->length);
            $this->assertSame(1, $xpath->query('//h1')->length);

            if (getenv('RIMBA_VISUAL_FIXTURES') === '1') {
                File::ensureDirectoryExists(storage_path('screenshots'));
                File::put(storage_path('screenshots/admin-content-'.$key.'-fixture.html'), $response->getContent());
            }
        }
    }
}
