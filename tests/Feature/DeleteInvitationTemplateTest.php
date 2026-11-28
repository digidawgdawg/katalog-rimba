<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class DeleteInvitationTemplateTest extends TestCase
{
    use RefreshDatabase;

    public function test_deleted_builtin_templates_are_not_recreated_by_catalog_seeding(): void
    {
        $this->seed(CatalogSeeder::class);
        $theme = Theme::where('slug', 'puspa')->firstOrFail();
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->delete('/admin/themes/'.$theme->id)->assertSessionHasNoErrors();

        $this->seed(CatalogSeeder::class);

        $this->assertModelMissing($theme);
        $this->assertDatabaseMissing('themes', ['slug' => 'puspa']);
        $this->assertDatabaseCount('themes', 5);
    }

    public function test_hiding_a_used_template_removes_it_from_new_choices_without_breaking_the_invitation(): void
    {
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $theme = $invitation->theme;
        $theme->update(['is_active' => false]);

        $this->get('/katalog')->assertOk()->assertDontSee('/preview/'.$theme->slug, false);
        $this->get('/u/'.$invitation->slug)->assertOk();
        $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/edit')->assertOk();
        $this->assertSame($theme->id, $invitation->fresh()->theme_id);
    }

    #[TestWith([true])]
    #[TestWith([false])]
    public function test_admin_can_permanently_delete_an_unused_builtin_template(bool $active): void
    {
        $theme = Theme::factory()->create(['is_active' => $active]);
        $other = Theme::factory()->create();

        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->delete('/admin/themes/'.$theme->id)->assertRedirect('/admin/themes')->assertSessionHasNoErrors()
            ->assertSessionHas('status', 'Desain berhasil dihapus.');

        $this->assertModelMissing($theme);
        $this->assertModelExists($other);
        $this->get('/preview/'.$theme->slug)->assertNotFound();
        $this->get('/admin/themes/'.$theme->id.'/edit')->assertNotFound();
        $this->get('/katalog')->assertOk()->assertDontSee('/preview/'.$theme->slug, false);
    }

    public function test_admin_can_delete_an_imported_template_and_its_private_files(): void
    {
        Storage::fake('local');
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->post('/admin/themes/import', ['template_zip' => new UploadedFile(resource_path('template-starter/example.zip'), 'example.zip', null, null, true)])
            ->assertRedirect()->assertSessionHasNoErrors();
        $theme = Theme::firstOrFail();
        $directory = $theme->template_package['directory'];
        Storage::disk('local')->put('invitations/keep/photo.jpg', 'customer photo');

        $this->delete('/admin/themes/'.$theme->id)->assertRedirect('/admin/themes')->assertSessionHasNoErrors();

        $this->assertModelMissing($theme);
        Storage::disk('local')->assertMissing($directory.'/cover.html');
        Storage::disk('local')->assertMissing($directory.'/style.css');
        Storage::disk('local')->assertExists('invitations/keep/photo.jpg');
        $this->get(route('templates.asset', [$theme, 'style.css']))->assertNotFound();
    }

    #[TestWith([false])]
    #[TestWith([true])]
    public function test_templates_used_by_draft_or_published_invitations_cannot_be_deleted(bool $published): void
    {
        $invitation = Invitation::factory()->create(['published_at' => $published ? now() : null]);
        $theme = $invitation->theme;
        $details = $invitation->details;

        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->delete('/admin/themes/'.$theme->id)->assertRedirect('/admin/themes')
            ->assertSessionHasErrors(['theme' => 'Desain masih digunakan oleh undangan pelanggan. Sembunyikan dari katalog melalui Edit Desain.']);

        $this->assertModelExists($theme);
        $this->assertSame($details, $invitation->fresh()->details);
        $this->assertSame($theme->id, $invitation->fresh()->theme_id);
    }

    public function test_the_library_links_to_editors_and_only_unused_templates_have_delete_controls(): void
    {
        $unused = Theme::factory()->create();
        $used = Invitation::factory()->create()->theme;
        $this->asAdmin(User::factory()->create(['is_admin' => true]));

        $this->get('/admin/themes')->assertOk()
            ->assertSee(url('/admin/themes/'.$unused->id.'/edit'))
            ->assertSee(url('/admin/themes/'.$used->id.'/edit'))
            ->assertDontSee('Hapus Permanen');
        $this->get('/admin/themes/'.$unused->id.'/edit')->assertOk()->assertSee('Hapus Permanen')
            ->assertSee('action="'.url('/admin/themes/'.$unused->id).'"', false);
        $this->get('/admin/themes/'.$used->id.'/edit')->assertOk()->assertDontSee('Hapus Permanen')->assertSee('Digunakan 1 undangan');
    }

    public function test_guests_cannot_delete_templates(): void
    {
        $theme = Theme::factory()->create();

        $this->delete('/admin/themes/'.$theme->id)->assertRedirect('/admin/login');

        $this->assertModelExists($theme);
    }

    #[TestWith(['web', false])]
    #[TestWith(['web', true])]
    #[TestWith(['admin', false])]
    public function test_template_deletion_requires_an_administrator_session(string $guard, bool $admin): void
    {
        $theme = Theme::factory()->create();

        $this->actingAs(User::factory()->create(['is_admin' => $admin]), $guard)
            ->delete('/admin/themes/'.$theme->id)->assertRedirect('/admin/login');

        $this->assertModelExists($theme);
    }

    public function test_deleting_a_missing_template_returns_not_found(): void
    {
        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->delete('/admin/themes/99999')->assertNotFound();
    }

    public function test_files_shared_with_another_template_are_kept_until_both_templates_are_deleted(): void
    {
        Storage::fake('local');
        $directory = 'templates/11111111-1111-4111-8111-111111111111';
        $package = ['directory' => $directory, 'files' => ['cover.html', 'style.css']];
        $theme = Theme::factory()->create(['template_package' => $package]);
        $other = Theme::factory()->create(['template_package' => $package]);
        Storage::disk('local')->put($directory.'/cover.html', 'shared cover');
        $this->asAdmin(User::factory()->create(['is_admin' => true]));

        $this->delete('/admin/themes/'.$theme->id)->assertRedirect('/admin/themes')->assertSessionHasNoErrors();

        $this->assertModelMissing($theme);
        $this->assertModelExists($other);
        Storage::disk('local')->assertExists($directory.'/cover.html');

        $this->delete('/admin/themes/'.$other->id)->assertRedirect('/admin/themes')->assertSessionHasNoErrors();

        $this->assertModelMissing($other);
        Storage::disk('local')->assertMissing($directory.'/cover.html');
    }

    #[TestWith(['invitations/keep'])]
    #[TestWith(['templates/../invitations/keep'])]
    public function test_invalid_package_directories_do_not_delete_customer_files(string $directory): void
    {
        Storage::fake('local');
        $theme = Theme::factory()->create(['template_package' => ['directory' => $directory]]);
        Storage::disk('local')->put('invitations/keep/photo.jpg', 'customer photo');

        $this->asAdmin(User::factory()->create(['is_admin' => true]))
            ->delete('/admin/themes/'.$theme->id)->assertRedirect('/admin/themes')->assertSessionHasNoErrors();

        $this->assertModelMissing($theme);
        Storage::disk('local')->assertExists('invitations/keep/photo.jpg');
    }
}
