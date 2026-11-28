<?php

namespace App\Http\Controllers;

use App\Models\MusicTrack;
use App\Services\PrivateFilePath;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class MusicTrackController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('admin');
        $data = $request->validate(['name' => ['required', 'string', 'max:100'], 'music' => ['required', 'file', 'mimes:mp3,ogg,m4a', 'extensions:mp3,ogg,m4a', 'max:10240']]);
        $path = $request->file('music')->store('music', 'local');
        abort_unless(is_string($path), 500, 'File tidak dapat disimpan.');
        try {
            $track = MusicTrack::create(['name' => $data['name'], 'path' => $path, 'is_active' => true]);
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($path);

            throw $exception;
        }
        Log::info('rimba.music.created', ['admin_id' => $request->user('admin')->id, 'track_id' => $track->id]);

        return back()->with('status', 'Lagu ditambahkan ke katalog musik.');
    }

    public function update(Request $request, MusicTrack $track): RedirectResponse
    {
        Gate::authorize('admin');
        $data = $request->validate(['name' => ['required', 'string', 'max:100'], 'is_active' => ['nullable', 'boolean']]);
        $track->update(['name' => $data['name'], 'is_active' => $request->boolean('is_active')]);
        Log::info('rimba.music.updated', ['admin_id' => $request->user('admin')->id, 'track_id' => $track->id]);

        return back()->with('status', 'Katalog musik diperbarui.');
    }

    public function show(MusicTrack $track, PrivateFilePath $files): BinaryFileResponse
    {
        abort_unless($track->is_active, 404);
        $path = $files->resolve('music', $track->path);
        abort_unless($path, 404);

        return response()->file($path, ['X-Content-Type-Options' => 'nosniff']);
    }
}
