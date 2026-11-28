<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Theme;
use App\Models\User;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogPreviewProfileTest extends TestCase
{
    use RefreshDatabase;

    /** @return array<string, mixed> */
    private function bridge(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);

        return json_decode($document->getElementById('rimba-renderer-config')->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_twilight_preview_adds_the_existing_rendered_photos_after_its_current_gallery(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['twilight-castle']])->assertSuccessful();
        $gallery = $this->bridge($this->get('/preview/twilight-castle')->assertOk()->getContent())['config']['gallery'];
        $original = app(WorkspaceThemeCatalog::class)->definition('minimalis-burgundy')['sample']['gallery'];
        $renders = app(WorkspaceThemeCatalog::class)->definition('sage-amour-scroll')['sample']['gallery'];

        $this->assertSame([...$original, ...$renders], $gallery);
        $this->assertCount(count($gallery), array_unique(array_column($gallery, 'src')));
        foreach ($gallery as $photo) {
            $this->assertStringStartsWith('/assets/renderers/', $photo['src']);
            $this->assertFileExists(public_path(ltrim($photo['src'], '/')));
            $this->assertNotEmpty($photo['alt']);
        }
    }

    public function test_twilight_demo_photos_never_appear_in_an_empty_customer_gallery(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['twilight-castle']])->assertSuccessful();
        $theme = Theme::where('slug', 'twilight-castle')->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create(['published_at' => now()]);
        $this->get('/preview/twilight-castle')->assertOk();

        $private = $this->bridge($this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/preview')->assertOk()->getContent());
        $public = $this->bridge($this->get('/u/'.$invitation->slug)->assertOk()->getContent());

        foreach ([$private, $public] as $bridge) {
            $this->assertSame([], $bridge['config']['gallery']);
            $this->assertArrayNotHasKey('previewPackage', $bridge['config']);
        }
    }

    public function test_every_catalog_and_admin_preview_has_all_supported_warisan_sections_and_local_media(): void
    {
        $this->artisan('rimba:themes-sync')->assertSuccessful();
        $admin = User::factory()->create(['is_admin' => true]);
        foreach (Theme::all() as $theme) {
            $catalog = $this->bridge($this->get('/preview/'.$theme->slug)->assertOk()->getContent());
            $content = $catalog['config'];
            $this->assertSame(['closing'], array_slice($content['sections']['order'], -1), $theme->name.': penutup harus paling akhir');
            $this->assertSame('warisan', $content['previewPackage']);
            $this->assertNull($content['entitlements']['photos']);
            foreach (['story', 'video', 'customStyle', 'customMusic', 'shipping'] as $capability) {
                $this->assertTrue($content['entitlements'][$capability], $theme->name.': '.$capability);
            }
            foreach ($content['sections']['order'] as $id) {
                $this->assertTrue($content['sections']['enabled'][$id], $theme->name.': '.$id);
            }
            $this->assertNotEmpty($content['loveStory']);
            $this->assertNotEmpty($content['rundown']['akad']);
            $this->assertNotEmpty($content['turutMengundang']);
            $this->assertStringContainsString('DEMO', $content['bankAccounts'][0]['name']);
            foreach ([$content['music']['src'], $catalog['videoUrl'], ...array_column($content['gallery'], 'src')] as $url) {
                $this->assertStringStartsWith('/assets/renderers/', $url);
                $this->assertFileExists(public_path(ltrim($url, '/')));
            }
            $this->assertNull($catalog['rsvpEndpoint']);
            $this->asAdmin($admin);
            $adminPreview = $this->bridge($this->get('/admin/themes/'.$theme->id.'/preview')->assertOk()->getContent());
            $this->assertSame($content, $adminPreview['config']);
        }
    }

    public function test_catalog_warisan_does_not_unlock_a_customers_purchased_package_or_insert_demo_media(): void
    {
        $this->artisan('rimba:themes-sync', ['--theme' => ['lentera-xi-scroll']])->assertSuccessful();
        $theme = Theme::where('slug', 'lentera-xi-scroll')->firstOrFail();
        $invitation = Invitation::factory()->for($theme)->create();
        $this->get('/preview/'.$theme->slug)->assertOk();
        $saved = $this->bridge($this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/preview?plan=warisan')->assertOk()->getContent());

        $this->assertFalse($saved['config']['entitlements']['customStyle']);
        $this->assertSame([], $saved['config']['gallery']);
        $this->assertArrayNotHasKey('previewPackage', $saved['config']);
        $this->assertSame('', $saved['config']['music']['src']);
    }
}
