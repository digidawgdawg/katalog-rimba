<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\Order;
use App\Models\Plan;
use App\Models\Theme;
use App\Services\TemplateDeletionRegistry;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class MasterCustomerLifecycleTest extends TestCase
{
    use RefreshDatabase;

    public static function mastersAndPackages(): iterable
    {
        $catalog = new WorkspaceThemeCatalog(new TemplateDeletionRegistry);
        foreach (array_keys($catalog->choices()) as $key) {
            foreach (['kenangan', 'kisah', 'warisan'] as $package) {
                yield $key.' / '.$package => [$key, $package];
            }
        }
    }

    #[DataProvider('mastersAndPackages')]
    public function test_customer_form_edits_publish_and_keep_package_rights_for_each_master(string $key, string $package): void
    {
        Storage::fake('local');
        $this->freezeTime();
        $this->artisan('rimba:themes-sync', ['--theme' => [$key]])->assertSuccessful();
        $theme = Theme::where('slug', $key)->firstOrFail();
        $master = app(WorkspaceThemeCatalog::class)->definition($key);
        $story = $package !== 'kenangan';
        $premium = $package === 'warisan';
        $limits = ['photos' => $premium ? null : ($story ? '25' : '15'), 'story' => $story, 'video' => $story, 'custom_music' => $story, 'custom_style' => $premium];
        $plan = Plan::factory()->create(['name' => ucfirst($package), 'slug' => $package, 'duration_years' => $premium ? null : ($story ? 2 : 1), 'limits' => $limits]);
        $snapshot = $plan->only(['name', 'price', 'duration_years', 'features', 'limits']);
        $order = Order::factory()->for($plan)->create(['plan_snapshot' => $snapshot]);
        $invitation = Invitation::factory()->for($order)->for($theme)->create();
        $originalDetails = $invitation->details;

        $editor = $this->actingAs($invitation->user)->get(route('invitations.edit', $invitation))->assertOk();
        $input = array_replace($this->formInput($editor->getContent()), [
            'bride' => 'Nadia Pelanggan', 'groom' => 'Raka Pelanggan', 'title' => 'Perayaan Pelanggan',
            'bride_full_name' => 'Nadia Pelanggan Lengkap', 'groom_full_name' => 'Raka Pelanggan Lengkap',
            'date' => '2030-09-21', 'time' => '08:30', 'venue' => 'Gedung Keluarga Pelanggan',
            'greeting_heading' => 'Salam dari keluarga kami', 'greeting_text' => 'Kami menantikan kehadiran Anda.',
            'closing_heading' => 'Sampai berjumpa', 'closing_text' => 'Terima kasih atas doa Anda.',
            'bank_name' => 'Bank Pelanggan', 'bank_holder' => 'Nadia Pelanggan', 'bank_number' => '1234567890',
        ]);
        if ($story) {
            $input = array_replace($input, [
                'story_chapters' => [['chapter' => 'Pertemuan Pelanggan', 'year' => '2028', 'description' => 'Cerita yang ditulis pelanggan.', 'visible' => '1']],
                'dresscode_theme' => 'Busana Keluarga', 'dresscode' => 'Kenakan busana yang nyaman.',
                'dresscode_colors' => [['hex' => '#456789', 'name' => 'Biru Keluarga']],
                'reception_venue' => 'Taman Resepsi Pelanggan', 'reception_time' => '11:30',
                'video_url' => 'https://youtu.be/M7lc1UVf-VE',
            ]);
        }
        if ($premium) {
            $input = array_replace($input, [
                'rundown_items' => ['akad' => [['time' => '08:30', 'title' => 'Upacara Keluarga']], 'resepsi' => [['time' => '11:30', 'title' => 'Ramah Tamah Keluarga']]],
                'inviting' => 'Keluarga Nadia dan Raka', 'accent' => '#456789', 'animation' => '1',
                'gift_recipient' => 'Nadia', 'gift_address' => 'Alamat kado keluarga',
            ]);
        }

        $live = $this->settings($this->post(route('invitations.preview.live', $invitation), $input)->assertOk()->getContent());
        $this->assertSame($originalDetails, $invitation->fresh()->details);
        $this->put(route('invitations.update', $invitation), $input + [
            'photos' => [$this->photo('galeri.png')], 'bride_photo' => $this->photo('mempelai.png'),
        ])->assertRedirect()->assertSessionHasNoErrors();
        $this->post(route('invitations.publish', $invitation))->assertRedirect()->assertSessionHasNoErrors();
        $this->post(route('logout'))->assertRedirect();
        $published = $this->get(route('invitations.show', $invitation->slug))->assertOk();
        $this->assertGuest();
        $public = $this->settings($published->getContent());
        $config = $public['config'];
        $this->assertSame($key, $config['templateId']);
        $this->assertSame('Nadia Pelanggan', $config['couple']['bride']['name']);
        $this->assertSame('Raka Pelanggan', $config['couple']['groom']['name']);
        $this->assertSame('Perayaan Pelanggan', $config['coverTitle']);
        $this->assertSame('Gedung Keluarga Pelanggan', $config['events']['akad']['venue']);
        $this->assertSame('Salam dari keluarga kami', $config['greeting']['heading']);
        $this->assertSame('Sampai berjumpa', $config['closing']['heading']);
        $this->assertSame($master['sample']['sections']['order'], array_values(array_intersect($config['sections']['order'], $master['sample']['sections']['order'])));
        $this->assertSame($premium, $public['style']['decorations']);
        if (array_key_exists('photos', $config['entitlements'] ?? [])) {
            $this->assertSame($premium ? null : ($story ? 25 : 15), $config['entitlements']['photos']);
        }
        $this->assertSame('public', $public['mode']);
        $this->assertSame(route('rsvp.store', $invitation->slug), $public['rsvpEndpoint']);
        $this->assertSame('private', $live['mode']);
        $this->assertNull($live['rsvpEndpoint']);
        $this->assertCount(1, $config['gallery']);
        $this->assertSame(route('invitations.media', [$invitation, 0]), $config['gallery'][0]['src']);
        $this->assertSame(route('invitations.media', [$invitation, 1]), $config['couple']['bride']['photo']);
        $this->get($config['gallery'][0]['src'])->assertOk();
        foreach (['coverTitle', 'greeting', 'closing', 'events', 'dressCode', 'rundown', 'turutMengundang'] as $field) {
            $this->assertSame($live['config'][$field], $config[$field], $field);
        }
        foreach (['chapter', 'year', 'description'] as $field) {
            $this->assertSame(array_column($live['config']['loveStory'], $field), array_column($config['loveStory'], $field));
        }
        if ($story) {
            $this->assertSame('Pertemuan Pelanggan', $config['loveStory'][0]['chapter']);
            $this->assertSame('Busana Keluarga', $config['dressCode']['theme']);
            $this->assertSame('Taman Resepsi Pelanggan', $config['events']['resepsi']['venue']);
            $this->assertStringContainsString('M7lc1UVf-VE', $public['videoUrl']);
        } else {
            $this->assertSame([], $config['loveStory']);
            $this->assertFalse($config['sections']['enabled']['resepsi']);
            $this->assertFalse($config['sections']['enabled']['dresscode']);
            $this->assertNull($public['videoUrl']);
        }
        if ($premium) {
            $this->assertSame('Upacara Keluarga', $config['rundown']['akad'][0]['title']);
            $this->assertSame('Keluarga Nadia dan Raka', $config['turutMengundang'][0]['name']);
        } else {
            $this->assertSame(['akad' => [], 'resepsi' => []], $config['rundown']);
            $this->assertSame([], $config['turutMengundang']);
        }

        $expires = $invitation->fresh()->expires_at;
        $input['bride'] = 'Nadia Setelah Terbit';
        $input['bride_full_name'] = 'Nadia Setelah Terbit Lengkap';
        $input['section_visibility']['gallery'] = '0';
        $this->actingAs($invitation->user)->put(route('invitations.update', $invitation), $input)->assertRedirect()->assertSessionHasNoErrors();
        $updated = $this->settings($this->get(route('invitations.show', $invitation->slug))->assertOk()->getContent());
        $this->assertSame('Nadia Setelah Terbit', $updated['config']['couple']['bride']['name']);
        $this->assertFalse($updated['config']['sections']['enabled']['gallery']);
        $input['section_visibility']['gallery'] = '1';
        $this->put(route('invitations.update', $invitation), $input)->assertRedirect()->assertSessionHasNoErrors();
        $restored = $this->settings($this->get(route('invitations.show', $invitation->slug))->assertOk()->getContent());
        $this->assertTrue($restored['config']['sections']['enabled']['gallery']);
        $this->assertCount(1, $restored['config']['gallery']);
        $this->assertEquals($expires, $invitation->fresh()->expires_at);
        $this->assertSame($snapshot, $invitation->fresh()->order->plan_snapshot);
        $this->assertSame($master, app(WorkspaceThemeCatalog::class)->definition($key));

        if (getenv('RIMBA_MASTER_LIFECYCLE_FIXTURES') === '1') {
            $directory = storage_path('framework/testing/master-customer-lifecycle/'.$key);
            File::ensureDirectoryExists($directory);
            File::put($directory.'/'.$package.'.json', json_encode(['public' => $public, 'live' => $live, 'updated' => $updated, 'restored' => $restored], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR));
            if ($premium) {
                File::put($directory.'/public.html', $published->getContent());
            }
        }
    }

    private function photo(string $name): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='));
    }

    private function settings(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $script = $document->getElementById('rimba-renderer-config');
        $this->assertNotNull($script);

        return json_decode($script->textContent, true, flags: JSON_THROW_ON_ERROR);
    }

    private function formInput(string $html): array
    {
        $document = new \DOMDocument;
        $document->loadHTML($html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new \DOMXPath($document);
        $pairs = [];
        foreach ($xpath->query('//form[@data-invitation-form]//*[self::input or self::textarea or self::select][@name and not(@disabled)]') as $field) {
            $name = $field->getAttribute('name');
            $type = $field->getAttribute('type');
            if (in_array($name, ['_token', '_method'], true) || in_array($type, ['file', 'submit', 'button'], true)
                || (in_array($type, ['checkbox', 'radio'], true) && ! $field->hasAttribute('checked'))) {
                continue;
            }
            $value = $field->nodeName === 'textarea' ? $field->textContent : $field->getAttribute('value');
            if ($field->nodeName === 'select') {
                $option = $xpath->query('.//option[@selected]', $field)->item(0) ?? $xpath->query('.//option', $field)->item(0);
                $value = $option?->getAttribute('value') ?? '';
            }
            $pairs[] = rawurlencode($name).'='.rawurlencode($value);
        }
        parse_str(implode('&', $pairs), $input);

        return $input;
    }
}
