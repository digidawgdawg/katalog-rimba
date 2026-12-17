<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Plan;
use App\Models\Theme;
use App\Models\User;
use App\Services\InvitationEditorNavigation;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Walks the real customer journey for every master template: order it, open the editor, fill in the couple's own
 * content, preview it, publish it and open the guest link. One report lists every template that falls short.
 */
class CustomerTemplateCustomizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_master_template_can_be_ordered_customised_previewed_and_published(): void
    {
        config(['rimba.payments_enabled' => false, 'rimba.bundled_noir_vow' => false, 'rimba.bundled_renderers' => false]);
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $plan = Plan::factory()->create(['is_active' => true, 'limits' => ['photos' => null, 'video' => true, 'custom_music' => true, 'story' => true, 'custom_style' => true]]);
        $problems = [];

        foreach (array_keys(app(WorkspaceThemeCatalog::class)->choices()) as $key) {
            $theme = Theme::whereJsonContains('template_package->theme_id', $key)->first();
            if (! $theme) {
                $problems[$key][] = 'tidak tersinkron ke tabel themes';

                continue;
            }
            $theme->update(['is_active' => true]);
            $problems[$key] = $this->journeyProblems($theme, $plan, $key);
        }

        $problems = array_filter($problems);
        $this->assertSame([], $problems, "Template yang belum bisa disesuaikan pelanggan:\n".json_encode($problems, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    }

    /** @return list<string> */
    private function journeyProblems(Theme $theme, Plan $plan, string $key): array
    {
        $problems = [];
        $customer = User::factory()->create();
        $this->actingAs($customer, 'web');
        $slug = 'uji-'.substr(md5($key), 0, 10);

        $checkout = $this->post('/checkout', ['plan_id' => $plan->id, 'theme_id' => $theme->id, 'bride' => 'Nadia', 'groom' => 'Raka', 'title' => 'Hari Nadia dan Raka', 'slug' => $slug, 'date' => now()->addMonths(3)->format('Y-m-d'), 'whatsapp' => '6281234567890']);
        $invitation = Invitation::where('slug', $slug)->first();
        if (! $invitation || $checkout->getSession()->get('errors')?->any()) {
            return ['checkout gagal: '.json_encode($checkout->getSession()->get('errors')?->all())];
        }
        if ($invitation->theme_id !== $theme->id) {
            $problems[] = 'template pesanan tidak sama dengan pilihan pelanggan';
        }

        $editor = $this->get(route('invitations.edit', $invitation));
        if ($editor->getStatusCode() !== 200) {
            return [...$problems, 'editor tidak bisa dibuka ('.$editor->getStatusCode().')'];
        }
        $document = new \DOMDocument;
        $document->loadHTML($editor->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        foreach (array_keys(app(InvitationEditorNavigation::class)->sections($invitation->fresh())) as $section) {
            if ($xpath->query('//*[@data-invitation-section and @id="'.$section.'"]')->length === 0) {
                $problems[] = 'menu "'.$section.'" tidak punya bagian di editor';
            }
        }

        $custom = [
            'bride' => 'Nadia', 'groom' => 'Raka', 'title' => 'Hari Nadia dan Raka',
            'venue' => 'Pendopo Kencana Sari', 'time' => '10:30',
            'closing_text' => 'Terima kasih dari keluarga Nadia dan Raka.',
            'rsvp_deadline' => now()->addMonth()->format('Y-m-d'),
        ];
        $saved = $this->put(route('invitations.update', $invitation), array_replace($invitation->fresh()->details, $custom));
        if ($saved->getSession()->get('errors')?->any()) {
            return [...$problems, 'simpan gagal: '.json_encode($saved->getSession()->get('errors')->all(), JSON_UNESCAPED_UNICODE)];
        }
        foreach (['venue', 'closing_text', 'rsvp_deadline'] as $field) {
            if (($invitation->fresh()->details[$field] ?? null) !== $custom[$field]) {
                $problems[] = $field.' tidak tersimpan';
            }
        }

        $preview = $this->get(route('invitations.preview', $invitation));
        if ($preview->getStatusCode() !== 200) {
            return [...$problems, 'pratinjau gagal ('.$preview->getStatusCode().')'];
        }
        foreach (['Nadia', 'Raka', 'Pendopo Kencana Sari'] as $text) {
            if (! str_contains($preview->getContent(), $text)) {
                $problems[] = 'pratinjau tidak menampilkan "'.$text.'"';
            }
        }

        $published = $this->post(route('invitations.publish', $invitation));
        if ($published->getSession()->get('errors')?->any()) {
            return [...$problems, 'terbit gagal: '.json_encode($published->getSession()->get('errors')->all(), JSON_UNESCAPED_UNICODE)];
        }
        $guest = $this->invitationDocument('/u/'.$slug.'?to=Budi');
        if ($guest->getStatusCode() !== 200) {
            return [...$problems, 'halaman tamu gagal ('.$guest->getStatusCode().')'];
        }
        foreach (['Nadia', 'Pendopo Kencana Sari', 'data-workspace-theme="'.$key.'"'] as $text) {
            if (! str_contains($guest->getContent(), $text)) {
                $problems[] = 'halaman tamu tidak menampilkan '.$text;
            }
        }

        return $problems;
    }
}
