<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\User;
use App\Services\PhotoMetadata;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PhotoPrivacyTest extends TestCase
{
    use RefreshDatabase;

    private const JPEG = '/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAIDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAABf/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AJcAYff/2Q==';

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAD0lEQVR4nGPoCHXpCHUBAAh2AkMXW0O2AAAAAElFTkSuQmCC';

    private const WEBP = 'UklGRjIAAABXRUJQVlA4ICYAAACQAQCdASoCAAEAAUAmJZACdLoAA5gA/u7T36+AKfs/9wZn1df4AA==';

    private static function orientation(): string
    {
        return "II\x2a\0\x08\0\0\0".pack('v', 1).pack('vvVv', 0x112, 3, 1, 6)."\0\0".pack('V', 0);
    }

    private static function privateExif(): string
    {
        return "II\x2a\0\x08\0\0\0".pack('v', 2)
            .pack('vvVv', 0x112, 3, 1, 6)."\0\0".pack('vvVV', 0x8825, 4, 1, 38).pack('V', 0)
            .pack('v', 2).pack('vvV', 1, 2, 2)."N\0\0\0".pack('vvVV', 2, 5, 3, 68).pack('V', 0)
            .pack('V*', 6, 1, 10, 1, 15, 1);
    }

    private static function jpegSegment(int $marker, string $data): string
    {
        return "\xff".chr($marker).pack('n', strlen($data) + 2).$data;
    }

    private static function pngChunk(string $type, string $data): string
    {
        return pack('N', strlen($data)).$type.$data.pack('N', crc32($type.$data));
    }

    private static function webpChunk(string $type, string $data): string
    {
        return $type.pack('V', strlen($data)).$data.(strlen($data) % 2 ? "\0" : '');
    }

    private static function webp(string $chunks): string
    {
        return 'RIFF'.pack('V', strlen($chunks) + 4).'WEBP'.$chunks;
    }

    /** @return array<string, array{string, string, string}> */
    public static function photos(): array
    {
        $jpeg = base64_decode(self::JPEG);
        $jpegPrivate = self::jpegSegment(0xE1, "Exif\0\0".self::privateExif())
            .self::jpegSegment(0xE1, 'http://ns.adobe.com/xap/1.0/'."\0".'Private XMP address')
            .self::jpegSegment(0xED, 'Photoshop 3.0'."\0".'Private IPTC name').self::jpegSegment(0xFE, 'Private comment');
        $jpegClean = self::jpegSegment(0xE1, "Exif\0\0".self::orientation());
        $png = base64_decode(self::PNG);
        $pngPrivate = self::pngChunk('eXIf', self::privateExif()).self::pngChunk('tEXt', "Location\0Private GPS address")
            .self::pngChunk('iTXt', "XMP\0Private name").self::pngChunk('zTXt', "Author\0\0".gzcompress('Private author'));
        $webpPixels = substr(base64_decode(self::WEBP), 12);
        $extended = "\x0c\0\0\0\x01\0\0\0\0\0";
        $extendedClean = "\x08".substr($extended, 1);

        return [
            'jpeg' => ['jpg', substr_replace($jpeg, $jpegPrivate, 2, 0).'Private trailing data', substr_replace($jpeg, $jpegClean, 2, 0)],
            'png' => ['png', substr_replace($png, $pngPrivate, 33, 0).'Private trailing data', substr_replace($png, self::pngChunk('eXIf', self::orientation()), 33, 0)],
            'webp' => ['webp', self::webp(self::webpChunk('VP8X', $extended).$webpPixels.self::webpChunk('EXIF', self::privateExif()).self::webpChunk('XMP ', 'Private location')).'Private trailing data', self::webp(self::webpChunk('VP8X', $extendedClean).$webpPixels.self::webpChunk('EXIF', self::orientation()))],
        ];
    }

    #[DataProvider('photos')]
    public function test_metadata_is_removed_without_reencoding_pixels_or_losing_orientation(string $extension, string $original, string $expected): void
    {
        $clean = app(PhotoMetadata::class)->strip($original);
        $this->assertSame($expected, $clean);
        $this->assertSame(getimagesizefromstring($original)[0], getimagesizefromstring($clean)[0]);
        $this->assertSame(getimagesizefromstring($original)[1], getimagesizefromstring($clean)[1]);
        $this->assertSame($clean, app(PhotoMetadata::class)->strip($clean));
    }

    #[DataProvider('photos')]
    public function test_existing_public_photos_only_serve_a_clean_copy(string $extension, string $original, string $expected): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $path = 'invitations/'.$invitation->id.'/photo.'.$extension;
        Storage::disk('local')->put($path, $original);
        $invitation->update(['media' => [['kind' => 'photo', 'path' => $path]]]);
        $response = $this->get('/invitations/'.$invitation->id.'/media/0')->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
        $publicPath = $response->baseResponse->getFile()->getPathname();
        $this->assertSame($expected, file_get_contents($publicPath));
        $this->assertNotSame(Storage::disk('local')->path($path), $publicPath);
        $this->assertSame($original, Storage::disk('local')->get($path));
        $this->assertSame($publicPath, $this->get('/invitations/'.$invitation->id.'/media/0')->baseResponse->getFile()->getPathname());
        $this->actingAs($invitation->user)->delete(route('invitations.media.destroy', [$invitation, hash('sha256', $path)]))->assertRedirect();
        $this->assertFileDoesNotExist($publicPath);
        Storage::disk('local')->assertMissing($path);
    }

    public function test_hidden_gallery_removes_public_photo_links_and_keeps_owner_access(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $path = 'invitations/'.$invitation->id.'/gallery.png';
        Storage::disk('local')->put($path, base64_decode(self::PNG));
        $invitation->update(['media' => [['kind' => 'photo', 'path' => $path]]]);
        $photo = route('invitations.media', [$invitation, 0]);
        $publicData = route('api.v1.invitations.show', $invitation->slug);
        $this->getJson($publicData)->assertOk()->assertJsonPath('content.gallery.0.src', $photo);
        $this->get($photo)->assertOk();

        $invitation->update(['details' => $invitation->details + ['section_visibility' => ['gallery' => false]]]);
        $this->getJson($publicData)->assertOk()->assertJsonPath('content.gallery', [])->assertJsonPath('content.music.cover', '');
        $this->get(route('invitations.show', $invitation->slug))->assertOk()->assertDontSee($photo, false);
        $this->get($photo)->assertNotFound();
        $this->actingAs($invitation->user)->get($photo)->assertOk();
        Storage::disk('local')->assertExists($path);
    }

    public function test_clean_copies_do_not_bypass_ownership_or_publication(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $path = 'invitations/'.$invitation->id.'/photo.png';
        Storage::disk('local')->put($path, base64_decode(self::PNG));
        $invitation->update(['media' => [['kind' => 'bride_photo', 'path' => $path]]]);
        $this->get('/invitations/'.$invitation->id.'/media/0')->assertNotFound();
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/media/0')->assertNotFound();
        $this->actingAs($invitation->user)->get('/invitations/'.$invitation->id.'/media/0')->assertOk();
        $this->assertCount(2, Storage::disk('local')->allFiles());
        $this->actingAs(User::factory()->create())->get('/invitations/'.$invitation->id.'/media/0')->assertNotFound();
    }

    public function test_clean_photos_can_be_revalidated_without_retransferring_their_bytes(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $path = 'invitations/'.$invitation->id.'/photo.png';
        Storage::disk('local')->put($path, base64_decode(self::PNG));
        $invitation->update(['media' => [['kind' => 'photo', 'path' => $path]]]);
        $url = route('invitations.media', [$invitation, 0]);
        $first = $this->get($url)->assertOk();
        $etag = $first->headers->get('ETag');
        $this->assertNotNull($etag);
        $this->assertTrue($first->headers->hasCacheControlDirective('private'));
        $this->assertTrue($first->headers->hasCacheControlDirective('no-cache'));
        $this->assertFalse($first->headers->hasCacheControlDirective('no-store'));
        $this->get($url, ['If-None-Match' => $etag])->assertStatus(304);

        $replacement = 'invitations/'.$invitation->id.'/new-photo.jpg';
        Storage::disk('local')->put($replacement, base64_decode(self::JPEG));
        $invitation->update(['media' => [['kind' => 'photo', 'path' => $replacement]]]);
        $changed = $this->get($url, ['If-None-Match' => $etag])->assertOk();
        $this->assertNotSame($etag, $changed->headers->get('ETag'));
        $this->get($url, ['If-Modified-Since' => now()->addYear()->toRfc7231String()])->assertOk();
    }

    public function test_photo_revalidation_checks_publication_expiration_and_ownership_first(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $path = 'invitations/'.$invitation->id.'/photo.png';
        Storage::disk('local')->put($path, base64_decode(self::PNG));
        $invitation->update(['media' => [['kind' => 'photo', 'path' => $path]]]);
        $url = route('invitations.media', [$invitation, 0]);
        $etag = $this->get($url)->assertOk()->headers->get('ETag');
        $invitation->update(['published_at' => null]);
        $denied = $this->get($url, ['If-None-Match' => $etag])->assertNotFound();
        $this->assertTrue($denied->headers->hasCacheControlDirective('no-store'));
        $this->actingAs(User::factory()->create())->get($url, ['If-None-Match' => $etag])->assertNotFound();
        $this->actingAs($invitation->user)->get($url, ['If-None-Match' => $etag])->assertStatus(304);
        $invitation->update(['published_at' => now(), 'expires_at' => now()->subDay()]);
        $this->actingAs(User::factory()->create())->get($url, ['If-None-Match' => $etag])->assertNotFound();
    }

    public function test_replacing_a_portrait_removes_its_clean_copy_too(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create();
        $path = 'invitations/'.$invitation->id.'/bride.png';
        Storage::disk('local')->put($path, base64_decode(self::PNG));
        $invitation->update(['media' => [['kind' => 'bride_photo', 'path' => $path]]]);
        $this->actingAs($invitation->user);
        $publicPath = $this->get('/invitations/'.$invitation->id.'/media/0')->baseResponse->getFile()->getPathname();
        $this->put('/invitations/'.$invitation->id, [
            'bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Hari Kami', 'theme_id' => $invitation->theme_id,
            'bride_photo' => UploadedFile::fake()->createWithContent('bride.png', base64_decode(self::PNG)),
        ])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertFileDoesNotExist($publicPath);
        Storage::disk('local')->assertMissing($path);
        $this->assertCount(1, $invitation->fresh()->media);
    }

    public function test_generation_locks_the_original_and_deleted_photos_cannot_be_regenerated(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('invitations/test/photo.png', base64_decode(self::PNG));
        $source = realpath(Storage::disk('local')->path('invitations/test/photo.png'));
        $photos = new class($source) extends PhotoMetadata
        {
            public bool $observedLock = false;

            public function __construct(private string $source) {}

            public function strip(string $bytes): string
            {
                $other = fopen($this->source, 'rb');
                try {
                    $this->observedLock = ! flock($other, LOCK_EX | LOCK_NB);
                } finally {
                    fclose($other);
                }

                return parent::strip($bytes);
            }
        };
        $copy = $photos->publicPath($source);
        $this->assertTrue($photos->observedLock);
        $photos->delete($source);
        $this->assertFileDoesNotExist($copy);
        $this->assertFileDoesNotExist($source);
        $this->expectException(\UnexpectedValueException::class);
        $photos->publicPath($source);
    }

    public function test_color_profiles_are_preserved_and_big_endian_orientation_is_normalized(): void
    {
        $photos = app(PhotoMetadata::class);
        $jpeg = base64_decode(self::JPEG);
        $profile = self::jpegSegment(0xE2, "ICC_PROFILE\0\x01\x01".'Display profile');
        $bigEndian = "MM\0\x2a\0\0\0\x08".pack('n', 1).pack('nnNn', 0x112, 3, 1, 6)."\0\0".pack('N', 0);
        $this->assertSame(substr_replace($jpeg, $profile.self::jpegSegment(0xE1, "Exif\0\0".self::orientation()), 2, 0),
            $photos->strip(substr_replace($jpeg, $profile.self::jpegSegment(0xE1, "Exif\0\0".$bigEndian), 2, 0)));
        $png = substr_replace(base64_decode(self::PNG), self::pngChunk('iCCP', "Display\0\0".gzcompress('Display profile')), 33, 0);
        $this->assertSame($png, $photos->strip($png));
        $webp = self::webp(self::webpChunk('VP8X', "\x20\0\0\0\x01\0\0\0\0\0")
            .self::webpChunk('ICCP', 'Display profile').substr(base64_decode(self::WEBP), 12));
        $this->assertSame($webp, $photos->strip($webp));
    }

    /** @return array<string, array{string}> */
    public static function malformedPhotos(): array
    {
        return [
            'unsupported' => ['Not a photo'],
            'truncated jpeg' => ["\xff\xd8\xff\xe1\xff\xffabc"],
            'truncated png' => ["\x89PNG\r\n\x1a\n".pack('N', 0xFFFFFFFF).'IDAT'.'abc'],
            'truncated webp' => ['RIFF'.pack('V', 0xFFFFFFFF).'WEBP'],
        ];
    }

    #[DataProvider('malformedPhotos')]
    public function test_malformed_containers_are_rejected_instead_of_returning_the_original(string $bytes): void
    {
        $this->expectException(\UnexpectedValueException::class);
        app(PhotoMetadata::class)->strip($bytes);
    }

    public function test_a_malformed_legacy_photo_is_not_sent_to_the_guest(): void
    {
        Storage::fake('local');
        $invitation = Invitation::factory()->create(['published_at' => now()]);
        $path = 'invitations/'.$invitation->id.'/photo.jpg';
        Storage::disk('local')->put($path, "\xff\xd8\xff\xe1\xff\xffPrivate metadata");
        $invitation->update(['media' => [['kind' => 'photo', 'path' => $path]]]);
        $this->get('/invitations/'.$invitation->id.'/media/0')->assertNotFound();
        $this->assertCount(1, Storage::disk('local')->allFiles());
    }
}
