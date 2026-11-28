<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class CustomerTemplatePickerTest extends TestCase
{
    use RefreshDatabase;

    public function test_picker_uses_catalog_images_and_separates_selection_from_live_preview(): void
    {
        Storage::fake('local');
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $theme = Theme::where('slug', 'warm-narrative')->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create();
        $inactive = Theme::factory()->create(['is_active' => false]);
        $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();
        if (getenv('RIMBA_PICKER_FIXTURES') === '1') {
            $directory = storage_path('framework/testing/template-picker');
            File::ensureDirectoryExists($directory);
            $this->writeVisualFixture($directory.'/editor.html', $response->getContent());
            if (! str_contains($response->getContent(), 'data-template-picker')) {
                $this->writeVisualFixture($directory.'/before.html', $response->getContent());
            }
        }
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(1, $xpath->query('//*[@data-template-picker]')->length);
        $this->assertSame(0, $xpath->query('//select[@name="theme_id"]')->length);
        $this->assertSame(Theme::where('is_active', true)->count(), $xpath->query('//input[@type="radio" and @name="theme_id"]')->length);
        $this->assertSame(1, $xpath->query('//input[@name="theme_id" and @value="'.$theme->id.'" and @checked]')->length);
        $this->assertSame(0, $xpath->query('//input[@name="theme_id" and @value="'.$inactive->id.'"]')->length);
        $this->assertSame(0, $xpath->query('//label//a')->length);
        $this->assertSame(0, $xpath->query('//form//form')->length);
        $response->assertSee($theme->catalogPreviewUrl(), false)->assertSee('data-template-search', false)
            ->assertSee('data-template-category', false)->assertSee('data-template-apply', false)
            ->assertSee(route('preview', $theme->slug), false);
    }

    public function test_changing_design_preserves_customer_content_media_package_and_publication(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now(), 'first_published_at' => now(), 'media' => [['kind' => 'photo', 'path' => 'invitations/example/photo.jpg']]]);
        $before = $invitation->getAttributes();
        $snapshot = $invitation->order->plan_snapshot;
        $next = Theme::factory()->create();
        $this->actingAs($invitation->user)->put(route('invitations.template', $invitation), ['theme_id' => $next->id])
            ->assertRedirect(route('invitations.edit', $invitation).'#template')->assertSessionHasNoErrors();
        $invitation->refresh();
        $this->assertSame($next->id, $invitation->theme_id);
        foreach (['details', 'media', 'slug', 'published_at', 'first_published_at', 'order_id'] as $field) {
            $this->assertSame($before[$field], $invitation->getAttributes()[$field], $field);
        }
        $this->assertSame($snapshot, $invitation->order->plan_snapshot);
    }

    public function test_inactive_designs_and_other_customers_cannot_be_applied(): void
    {
        $invitation = Invitation::factory()->create();
        $inactive = Theme::factory()->create(['is_active' => false]);
        $this->actingAs($invitation->user)->from(route('invitations.edit', $invitation).'#template')
            ->put(route('invitations.template', $invitation), ['theme_id' => $inactive->id])->assertSessionHasErrors(['theme_id' => 'Template ini sudah tidak tersedia. Pilih desain lain yang masih aktif.']);
        $this->withCookie(config('session.cookie'), session()->getId())->get(route('invitations.edit', $invitation))->assertOk()->assertSee('data-template-validation', false);
        $this->actingAs(User::factory()->create())->put(route('invitations.template', $invitation), ['theme_id' => Theme::factory()->create()->id])->assertNotFound();
        $this->assertSame($invitation->theme_id, $invitation->fresh()->theme_id);
    }

    public function test_an_inactive_current_template_is_identified_but_cannot_be_selected_again(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->theme->update(['is_active' => false]);
        Theme::factory()->create();
        $response = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk()
            ->assertSee('Template saat ini')->assertSee('Template ini tidak tersedia untuk dipilih kembali.');
        $this->assertStringNotContainsString('value="'.$invitation->theme_id.'" data-template-choice', $response->getContent());
    }

    #[TestWith([null, 'Pilih template undangan terlebih dahulu.'])]
    #[TestWith(['not-an-id', 'Pilihan template tidak valid. Silakan pilih kembali dari katalog.'])]
    #[TestWith([[99], 'Pilihan template tidak valid. Silakan pilih kembali dari katalog.'])]
    public function test_invalid_choices_have_recoverable_messages_and_do_not_break_the_picker(mixed $value, string $message): void
    {
        $invitation = Invitation::factory()->create();
        $this->actingAs($invitation->user)->from(route('invitations.edit', $invitation))
            ->put(route('invitations.template', $invitation), ['theme_id' => $value])->assertSessionHasErrors(['theme_id' => $message]);
        $this->withCookie(config('session.cookie'), session()->getId())->get(route('invitations.edit', $invitation))
            ->assertOk()->assertSee($message)->assertSee('data-template-choice', false);
    }

    public function test_no_active_replacements_has_an_honest_empty_state(): void
    {
        $invitation = Invitation::factory()->create();
        $invitation->theme->update(['is_active' => false]);
        $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk()
            ->assertSee('Belum ada template pengganti yang tersedia. Template Anda saat ini tetap digunakan.')
            ->assertDontSee('data-template-choice', false);
    }
}
