<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class CustomerGuidanceTest extends TestCase
{
    use RefreshDatabase;

    private function fixture(string $name, TestResponse $response): void
    {
        $phase = getenv('RIMBA_GUIDANCE_FIXTURE_PHASE') === 'before' ? 'before' : 'after';
        $this->writeVisualFixture(storage_path('framework/testing/customer-guidance/'.$phase.'/'.$name.'.html'), $response->getContent());
    }

    private function invitation(bool $published = false): Invitation
    {
        $invitation = Invitation::factory()->create(['published_at' => $published ? now() : null]);
        $details = $invitation->details;
        $details['venue'] = '';
        $invitation->update(['details' => $details]);

        return $invitation;
    }

    public function test_catalog_distinguishes_choosing_a_design_from_opening_its_example(): void
    {
        $theme = Theme::factory()->create(['name' => 'Pilihan Penguji', 'is_active' => true]);
        Theme::factory()->create(['name' => 'Desain tersembunyi', 'is_active' => false]);
        $response = $this->get('/katalog')->assertOk();
        $this->fixture('catalog', $response);
        $response->assertSee('Pilih desain')->assertSee('href="'.route('home', ['tema' => $theme->slug]).'#package"', false)
            ->assertSee('href="'.route('ordering-guide').'"', false)->assertDontSee('Desain tersembunyi');
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $this->assertSame(1, $xpath->query('//a[@data-catalog-choose and not(@target)]')->length);
        $this->assertGreaterThan(0, $xpath->query('//a[@data-catalog-preview and @target="_blank"]')->length);
        $this->get(route('home', ['tema' => $theme->slug]))->assertOk()->assertSee('Desain pilihan Anda')->assertSee($theme->name);
    }

    public function test_the_homepage_provides_a_visible_start_and_the_guide_remains_admin_editable(): void
    {
        Plan::factory()->create();
        Theme::factory()->create();
        $response = $this->get('/')->assertOk();
        $this->fixture('home', $response);
        $response->assertSee('Pilih desain undangan')->assertSee('Cara memesan');
        SiteSetting::create(['key' => 'ordering_guide', 'value' => ['title' => 'Panduan khusus Rimba', 'introduction' => 'Petunjuk dari pengelola.', 'steps_text' => "Langkah tambahan pemilik\nCatatan khusus pemilik"]]);
        $guide = $this->get('/panduan-pemesanan')->assertOk();
        $this->fixture('guide', $guide);
        $guide->assertSee('Panduan khusus Rimba')->assertSee('Langkah tambahan pemilik')->assertSee('Catatan khusus pemilik')
            ->assertSee('Simpan Perubahan')->assertSee('Terbitkan Undangan')->assertSee('tautan umum');
    }

    public function test_an_empty_dashboard_explains_how_to_start_and_keeps_help_within_reach(): void
    {
        $response = $this->actingAs(User::factory()->create(), 'web')->get('/dashboard')->assertOk();
        $this->fixture('dashboard-empty', $response);
        $response->assertSee('Cara memesan')->assertSee('Pilih desain')->assertSee('href="'.route('catalog').'"', false);
    }

    public function test_editor_and_draft_dashboard_offer_actionable_steps_using_real_section_anchors(): void
    {
        $invitation = $this->invitation();
        $dashboard = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk();
        $this->fixture('dashboard-draft', $dashboard);
        $dashboard->assertSee('Panduan isi & bagikan')->assertSee(route('invitations.edit', $invitation).'#publication');
        $editor = $this->get(route('invitations.edit', $invitation))->assertOk();
        $this->fixture('editor-draft', $editor);
        $this->fixture('editor-preview', $this->invitationDocument(route('invitations.preview', $invitation))->assertOk());
        $editor->assertSee('Panduan isi & bagikan')->assertSee('Langkah berikutnya')->assertSee('href="#event"', false)
            ->assertSee('Simpan Perubahan')->assertSee('Terbitkan Undangan')->assertSee('Pratinjau tersimpan');
        $document = new \DOMDocument;
        $document->loadHTML($editor->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        foreach ($xpath->query('//*[@data-invitation-guide]//a[starts-with(@href,"#")]') as $link) {
            $id = substr($link->getAttribute('href'), 1);
            $this->assertNotNull($document->getElementById($id), 'Guide destination must exist: '.$id);
        }
    }

    public function test_a_published_invitation_points_to_sharing_rather_than_republishing(): void
    {
        $invitation = $this->invitation(true);
        $editor = $this->actingAs($invitation->user, 'web')->get(route('invitations.edit', $invitation))->assertOk();
        $this->fixture('editor-published', $editor);
        $editor->assertSee('Undangan sudah terbit')->assertSee('href="#share"', false);
        $dashboard = $this->get('/dashboard')->assertOk();
        $this->fixture('dashboard-published', $dashboard);
        $dashboard->assertSee('Panduan isi & bagikan')->assertSee(route('invitations.edit', $invitation).'#share');
    }

    public function test_payment_pending_customers_receive_payment_instructions_without_an_editor_shortcut(): void
    {
        $invitation = $this->invitation();
        $invitation->order->update(['status' => 'pending', 'paid_at' => null, 'payment_type' => 'manual_transfer']);
        $response = $this->actingAs($invitation->user, 'web')->get('/dashboard')->assertOk();
        $this->fixture('dashboard-payment', $response);
        $response->assertSee('Lihat Pembayaran')->assertDontSee('data-invitation-guide', false)->assertSee(route('ordering-guide'));
        $this->get(route('invitations.edit', $invitation))->assertForbidden();
    }

    public function test_the_guide_explains_the_actual_payment_mode_and_english_actions(): void
    {
        config(['rimba.payments_enabled' => true, 'rimba.payment_method' => 'manual_transfer']);
        $guide = $this->get('/panduan-pemesanan')->assertOk()->assertSee('bukti transfer')->assertSee('Admin')->assertDontSee('QRIS');
        $this->fixture('guide-default', $guide);
        config(['rimba.payments_enabled' => false]);
        $this->get('/panduan-pemesanan')->assertOk()->assertSee('tanpa pembayaran');
        $theme = Theme::factory()->create();
        $this->get('/katalog?lang=en')->assertOk()->assertSee('Choose design')->assertSee(route('home', ['tema' => $theme->slug]));
    }

    public function test_design_and_package_choices_survive_login_and_email_verification(): void
    {
        Notification::fake();
        $plan = Plan::factory()->create();
        $theme = Theme::factory()->create();
        $checkout = route('checkout', ['paket' => $plan->slug, 'tema' => $theme->slug]);
        $user = User::factory()->unverified()->create();
        $this->get($checkout)->assertRedirect(route('login'));
        $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect($checkout);
        $this->get($checkout)->assertRedirect(route('verification.notice'));
        $url = URL::temporarySignedRoute('verification.verify', now()->addHour(), ['id' => $user->id, 'hash' => sha1($user->email)]);
        $this->get($url)->assertRedirect($checkout);
        $response = $this->get($checkout)->assertOk()->assertViewHas('selectedPlan', fn ($value) => $value->id === $plan->id)
            ->assertViewHas('selectedTheme', fn ($value) => $value->id === $theme->id);
        $this->fixture('checkout', $response);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_the_published_share_panel_renders_general_and_personal_links_without_raw_blade(): void
    {
        $invitation = $this->invitation(true);
        $invitation->forceFill(['guest_list' => [['id' => 'c96a6671-3ad0-4880-90fd-b9313e66f79c', 'name' => 'Ibu Sari & keluarga', 'special' => true]]])->save();
        $response = $this->actingAs($invitation->user, 'web')->get(route('invitations.edit', $invitation))->assertOk()
            ->assertSee('Ibu Sari & keluarga')->assertSee('Salin tautan')->assertSee('Tamu spesial')
            ->assertDontSee('@forelse', false)->assertDontSee('@if($public)', false);
        $this->fixture('editor-guests', $response);
        $this->assertStringContainsString(route('invitations.show', [$invitation->slug, 'to' => 'Ibu Sari & keluarga']), html_entity_decode($response->getContent()));
    }

    public function test_the_guide_links_resolve_for_a_master_with_template_specific_sections(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['pinto-seulanga-scroll']])->assertSuccessful();
        $theme = Theme::where('slug', 'pinto-seulanga-scroll')->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create();
        $response = $this->actingAs($invitation->user, 'web')->get(route('invitations.edit', $invitation))->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $links = $xpath->query('//*[@data-invitation-guide]//a[starts-with(@href,"#")]');
        $this->assertGreaterThan(4, $links->length);
        foreach ($links as $link) {
            $this->assertNotNull($document->getElementById(substr($link->getAttribute('href'), 1)), $link->getAttribute('href'));
        }
    }

    public function test_workflow_labels_are_readable_without_the_marketing_text_animation(): void
    {
        $invitation = $this->invitation();
        foreach (['/katalog', '/panduan-pemesanan'] as $url) {
            $this->get($url)->assertOk()->assertDontSee('data-text-morph-site', false)->assertDontSee('/assets/text-morph.js', false);
        }
        $this->actingAs($invitation->user, 'web');
        foreach (['/dashboard', '/checkout', route('invitations.edit', $invitation)] as $url) {
            $this->get($url)->assertOk()->assertDontSee('data-text-morph-site', false)->assertDontSee('/assets/text-morph.js', false);
        }
        $this->get('/')->assertOk()->assertDontSee('data-text-morph-site', false);
    }

    public function test_existing_customers_can_return_from_the_guide_to_their_dashboard(): void
    {
        $invitation = $this->invitation();
        $response = $this->actingAs($invitation->user, 'web')->get(route('ordering-guide', ['tema' => $invitation->theme->slug]))->assertOk();
        $document = new \DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NOERROR | LIBXML_NOWARNING);
        $links = (new \DOMXPath($document))->query('//div[contains(@class,"guide-actions-bottom")]/a[contains(@class,"button")]');
        $this->assertSame(1, $links->length);
        $this->assertSame(route('dashboard'), $links->item(0)->getAttribute('href'));
        $this->assertSame('Ke dashboard', trim($links->item(0)->textContent));
    }
}
