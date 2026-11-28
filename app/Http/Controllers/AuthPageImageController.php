<?php

namespace App\Http\Controllers;

use App\Services\AuthPageImage;
use App\Services\PrivateFilePath;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use UnexpectedValueException;

class AuthPageImageController extends Controller
{
    public function show(string $page, string $filename, AuthPageImage $images, PrivateFilePath $files): BinaryFileResponse
    {
        $path = $images->currentPath($page);
        abort_unless($path && basename($path) === $filename, 404);
        $resolved = $files->resolve('auth-pages/'.$page, $path);
        abort_unless($resolved, 404);

        return response()->file($resolved, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'public, max-age=3600']);
    }

    public function update(Request $request, string $page, AuthPageImage $images): RedirectResponse
    {
        Gate::authorize('admin');
        $request->validateWithBag($page, ['photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'extensions:jpg,jpeg,png,webp', 'max:2048', 'dimensions:max_width=6000,max_height=6000']], [
            'photo.required' => 'Pilih foto baru sebelum menyimpan.',
            'photo.image' => 'Pilih foto JPG, PNG, atau WebP yang valid.',
            'photo.mimes' => 'Gunakan foto JPG, PNG, atau WebP.',
            'photo.extensions' => 'Gunakan foto dengan ekstensi JPG, PNG, atau WebP.',
            'photo.max' => 'Ukuran foto maksimal 2 MB.',
            'photo.dimensions' => 'Lebar dan tinggi foto maksimal 6000 piksel.',
            'photo.uploaded' => 'Foto gagal diunggah. Pilih kembali file dan coba lagi.',
        ]);
        try {
            $images->replace($page, $request->file('photo'));
        } catch (UnexpectedValueException) {
            throw ValidationException::withMessages(['photo' => 'Foto tidak dapat dibaca dengan lengkap. Pilih foto lain yang valid.'])->errorBag($page);
        }
        Log::info('rimba.auth_photo.updated', ['admin_id' => $request->user('admin')->id, 'page' => $page]);

        return redirect()->route('admin.section', 'auth-pages')->with('status', 'Foto halaman '.($page === 'login' ? 'login' : 'daftar').' berhasil diperbarui.');
    }

    public function destroy(Request $request, string $page, AuthPageImage $images): RedirectResponse
    {
        Gate::authorize('admin');
        $images->reset($page);
        Log::info('rimba.auth_photo.reset', ['admin_id' => $request->user('admin')->id, 'page' => $page]);

        return redirect()->route('admin.section', 'auth-pages')->with('status', 'Foto halaman '.($page === 'login' ? 'login' : 'daftar').' dikembalikan ke foto bawaan.');
    }
}
