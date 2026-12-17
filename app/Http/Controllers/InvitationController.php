<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateInvitationRequest;
use App\Models\Invitation;
use App\Models\Theme;
use App\Services\InvitationEditorWorkspace;
use App\Services\InvitationPresentation;
use App\Services\InvitationSectionVisibility;
use App\Services\InvitationTemplateContent;
use App\Services\PhotoMetadata;
use App\Services\PrivateFilePath;
use Carbon\Carbon;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class InvitationController extends Controller
{
    public function __construct(private InvitationPresentation $presentation) {}

    public function updateTemplate(Request $request, Invitation $invitation, InvitationEditorWorkspace $workspace): RedirectResponse
    {
        Gate::authorize('update', $invitation);
        $data = $request->validate(['theme_id' => ['required', 'integer', Rule::exists('themes', 'id')->where('is_active', true)]], [
            'theme_id.required' => 'Pilih template undangan terlebih dahulu.',
            'theme_id.integer' => 'Pilihan template tidak valid. Silakan pilih kembali dari katalog.',
            'theme_id.exists' => 'Template ini sudah tidak tersedia. Pilih desain lain yang masih aktif.',
        ]);

        DB::transaction(function () use ($invitation, $data): void {
            $locked = Invitation::lockForUpdate()->findOrFail($invitation->id);
            Gate::authorize('update', $locked);
            $locked->update(['theme_id' => $data['theme_id']]);
        });

        return $workspace->afterChange($invitation, 'template', explicitEditorRoute: true)->with('status', 'Template undangan berhasil diperbarui.');
    }

    public function edit(Invitation $invitation, InvitationEditorWorkspace $workspace): View
    {
        return view('editor', $workspace->data($invitation));
    }

    public function update(UpdateInvitationRequest $request, Invitation $invitation, PrivateFilePath $files, PhotoMetadata $photos, InvitationEditorWorkspace $workspace): RedirectResponse
    {
        $stored = [];
        $retired = [];
        try {
            DB::transaction(function () use ($request, $invitation, &$stored, &$retired): void {
                $locked = Invitation::lockForUpdate()->findOrFail($invitation->id);
                $media = $locked->media ?? [];
                $photoCount = count(array_filter($media, fn (array $item): bool => $item['kind'] === 'photo' || in_array($item['kind'], InvitationTemplateContent::PHOTO_FIELDS, true)));
                $photoLimit = $locked->order->plan_snapshot['limits']['photos'] ?? null;
                $newSectionPhotos = count(array_filter(InvitationTemplateContent::PHOTO_FIELDS, fn (string $field): bool => $request->hasFile($field) && ! collect($media)->contains('kind', $field)));
                if ($photoLimit !== null && $photoCount + count($request->file('photos', [])) + $newSectionPhotos > $photoLimit) {
                    $photoField = count($request->file('photos', [])) > 0 ? 'photos' : collect(InvitationTemplateContent::PHOTO_FIELDS)->first(fn (string $field): bool => $request->hasFile($field), 'photos');
                    throw ValidationException::withMessages([$photoField => 'Jumlah foto melampaui batas paket Anda. Hapus foto yang tidak dipakai sebelum menambah foto baru.']);
                }
                $uploadFields = ['photos' => 'photo', 'music' => 'audio', 'bride_photo' => 'bride_photo', 'groom_photo' => 'groom_photo'] + array_combine(InvitationTemplateContent::PHOTO_FIELDS, InvitationTemplateContent::PHOTO_FIELDS);
                foreach ($uploadFields as $field => $kind) {
                    $uploads = $request->file($field, []);
                    foreach (is_array($uploads) ? $uploads : [$uploads] as $file) {
                        if (in_array($kind, ['bride_photo', 'groom_photo', ...InvitationTemplateContent::PHOTO_FIELDS], true)) {
                            foreach ($media as $index => $previous) {
                                if ($previous['kind'] === $kind) {
                                    $retired[] = $previous['path'];
                                    unset($media[$index]);
                                }
                            }
                        } elseif ($kind !== 'photo' && collect($media)->contains('kind', $kind)) {
                            throw ValidationException::withMessages([$field => 'File sudah tersedia. Hapus file lama sebelum menggantinya.']);
                        }
                        $path = $file->store('invitations/'.$locked->id, 'local');
                        if (! is_string($path)) {
                            throw new \RuntimeException('File undangan tidak dapat disimpan.');
                        }
                        $stored[] = $path;
                        $media[] = ['path' => $path, 'kind' => $kind];
                    }
                }
                $details = $request->safe()->except(['theme_id', 'photos', 'music', 'video', 'bride_photo', 'groom_photo', ...InvitationTemplateContent::PHOTO_FIELDS]);
                $changes = ['details' => app(InvitationSectionVisibility::class)->mergeDetails($locked->details, $details), 'media' => array_values($media)];
                if ($request->safe()->has('theme_id')) {
                    $changes['theme_id'] = $request->integer('theme_id');
                }
                $locked->update($changes);
                $retired = array_values(array_filter($retired, fn (string $path): bool => ! collect($media)->contains('path', $path)));
            });
        } catch (\Throwable $exception) {
            foreach ($stored as $path) {
                Storage::disk('local')->delete($path);
            }
            throw $exception;
        }
        foreach (array_unique($retired) as $path) {
            if ($resolved = $files->resolve('invitations/'.$invitation->id, $path)) {
                $photos->delete($resolved);
            }
        }

        return $workspace->afterChange($invitation, $workspace->requestedSection())->with('status', 'Perubahan undangan berhasil disimpan.');
    }

    public function publish(Invitation $invitation, InvitationEditorWorkspace $workspace): RedirectResponse
    {
        Gate::authorize('update', $invitation);
        DB::transaction(function () use ($invitation): void {
            $locked = Invitation::lockForUpdate()->findOrFail($invitation->id);
            Gate::authorize('update', $locked);
            if (! filled($locked->details['date'] ?? null) || ! filled($locked->details['venue'] ?? null)) {
                throw ValidationException::withMessages(['publication' => 'Isi tanggal dan lokasi acara sebelum menerbitkan undangan.']);
            }
            $changes = ['published_at' => now()];
            if (! $locked->first_published_at) {
                $years = $locked->order->plan_snapshot['duration_years'];
                $changes['first_published_at'] = now();
                $changes['expires_at'] = $years === null ? null : now()->addYearsNoOverflow($years);
            }
            $locked->update($changes);
        });

        return $workspace->afterChange($invitation, 'publication')->with('status', 'Undangan telah diterbitkan. Tautan siap dibagikan.');
    }

    public function unpublish(Invitation $invitation, InvitationEditorWorkspace $workspace): RedirectResponse
    {
        Gate::authorize('update', $invitation);
        $invitation->update(['published_at' => null]);

        return $workspace->afterChange($invitation, 'publication')->with('status', 'Undangan disimpan sebagai draf. Perhitungan masa aktif tetap berjalan.');
    }

    public function preview(Request $request, Invitation $invitation): View
    {
        Gate::authorize('update', $invitation);

        return $this->render($request, $invitation, true, $request->boolean('_rimba_editor'));
    }

    public function previewChanges(UpdateInvitationRequest $request, Invitation $invitation): View
    {
        $preview = clone $invitation;
        $preview->details = app(InvitationSectionVisibility::class)->mergeDetails($invitation->details, $request->safe()->except(['theme_id', 'photos', 'music', 'video', 'bride_photo', 'groom_photo', ...InvitationTemplateContent::PHOTO_FIELDS]));
        if ($request->safe()->has('theme_id')) {
            $preview->theme()->associate(Theme::findOrFail($request->integer('theme_id')));
        }

        return $this->render($request, $preview, true, true);
    }

    public function show(Request $request, Invitation $invitation): View
    {
        abort_unless($invitation->isPublic(), 404);

        return $this->render($request, $invitation, false);
    }

    private function render(Request $request, Invitation $invitation, bool $private, bool $embedded = false): View
    {
        $request->validate(['to' => ['nullable', 'string', 'max:100']]);

        return view('invitation', $this->presentation->data($invitation, public: ! $private) + [
            'invitation' => $invitation, 'theme' => $invitation->theme,
            'guest' => $request->query('to', 'Tamu Undangan'), 'demo' => false, 'privatePreview' => $private,
            'embeddedPreview' => $private && $embedded,
        ]);
    }

    public function media(Request $request, Invitation $invitation, int $index, PrivateFilePath $files, PhotoMetadata $photos): BinaryFileResponse
    {
        $public = $invitation->isPublic() && $this->presentation->publicMedia($invitation)->has($index);
        abort_unless($public || (auth()->check() && Gate::allows('update', $invitation)), 404);
        $media = $invitation->media[$index] ?? null;
        $path = $media && is_string($media['path'] ?? null) ? $files->resolve('invitations/'.$invitation->id, $media['path']) : null;
        abort_unless($path, 404);

        if ($media['kind'] === 'photo' || in_array($media['kind'], ['bride_photo', 'groom_photo', ...InvitationTemplateContent::PHOTO_FIELDS], true)) {
            try {
                $path = $photos->publicPath($path);
            } catch (\UnexpectedValueException $exception) {
                report($exception);
                abort(404);
            }

            $response = response()->file($path, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-cache, must-revalidate'])
                ->setPrivate()->setAutoEtag()->setLastModified(null);
            $response->isNotModified($request);
            $request->attributes->set('rimba_revalidated_photo', true);

            return $response;
        }

        return response()->file($path, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-store']);
    }

    public function destroyMedia(Invitation $invitation, string $mediaId, PrivateFilePath $files, PhotoMetadata $photos, InvitationEditorWorkspace $workspace): RedirectResponse
    {
        Gate::authorize('update', $invitation);
        $path = DB::transaction(function () use ($invitation, $mediaId, $files): ?string {
            $locked = Invitation::lockForUpdate()->findOrFail($invitation->id);
            Gate::authorize('update', $locked);
            $media = $locked->media ?? [];
            $index = collect($media)->search(fn (array $item): bool => is_string($item['path'] ?? null)
                && hash_equals(hash('sha256', $item['path']), $mediaId));
            abort_if($index === false, 404);
            $path = $media[$index]['path'];
            abort_unless(is_string($path) && str_starts_with($path, 'invitations/'.$locked->id.'/')
                && ! str_contains($path, '..') && ! str_contains($path, '\\') && ! preg_match('/[\x00-\x1F\x7F]/', $path), 404);
            $resolved = $files->resolve('invitations/'.$locked->id, $path);
            abort_if($resolved === null && Storage::disk('local')->exists($path), 404);
            unset($media[$index]);
            $locked->update(['media' => array_values($media)]);

            return $resolved;
        });
        if ($path !== null) {
            $photos->delete($path);
        }

        return $workspace->afterChange($invitation, $workspace->requestedSection('gallery'))->with('status', 'File dihapus dari undangan.');
    }

    public function calendar(Invitation $invitation): Response
    {
        abort_unless($invitation->isPublic() && filled($invitation->details['date'] ?? null), 404);
        $date = Carbon::parse($invitation->details['date']);
        $escape = fn (string $value): string => str_replace(['\\', "\r\n", "\n", "\r", ';', ','], ['\\\\', '\\n', '\\n', '\\n', '\\;', '\\,'], $value);
        $time = $invitation->details['time'] ?? null;
        if (in_array($invitation->theme->template_package['theme_id'] ?? null, ['timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll'], true) && is_string($time) && preg_match('/\A(?:[01]\d|2[0-3]):[0-5]\d\z/', $time)) {
            $start = Carbon::parse($invitation->details['date'].' '.$time, 'Asia/Jakarta')->utc();
            $calendarDate = 'DTSTART:'.$start->format('Ymd\THis\Z')."\r\n";
        } else {
            $calendarDate = 'DTSTART;VALUE=DATE:'.$date->format('Ymd')."\r\nDTEND;VALUE=DATE:".$date->addDay()->format('Ymd')."\r\n";
        }
        $body = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Rimba//Invitation//ID\r\nBEGIN:VEVENT\r\nUID:".$invitation->slug."@rimba\r\nDTSTAMP:".now()->utc()->format('Ymd\THis\Z')."\r\n".$calendarDate.'SUMMARY:'.$escape($invitation->details['title'])."\r\nLOCATION:".$escape($invitation->details['venue'] ?? '')."\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";

        return response($body)->header('Content-Type', 'text/calendar; charset=utf-8')->header('Content-Disposition', 'attachment; filename="undangan.ics"');
    }
}
