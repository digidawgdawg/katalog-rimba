<?php

namespace App\Http\Controllers;

use App\Models\Theme;
use App\Services\AdminThemeNavigation;
use App\Services\MasterTemplatePackage;
use App\Services\TemplatePackage;
use App\Services\ThemeDeletion;
use App\Services\ThemeThumbnail;
use App\Services\WorkspaceThemeCatalog;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AdminThemeController extends Controller
{
    public function __construct(private readonly AdminThemeNavigation $navigation) {}

    public function create(Request $request): View
    {
        Gate::authorize('admin');
        $input = $request->validate(['source' => ['nullable', 'in:builtin,zip']]);

        return view('admin.theme-editor', ['theme' => null, 'source' => $input['source'] ?? 'builtin', 'maxZipMb' => min(10, round(UploadedFile::getMaxFilesize() / 1048576, 1)), 'masterChoices' => app(WorkspaceThemeCatalog::class)->choices(), 'themeReturnUrl' => $this->navigation->returnUrl($request)]);
    }

    public function edit(Request $request, Theme $theme): View
    {
        Gate::authorize('admin');

        return view('admin.theme-editor', ['theme' => $theme->loadCount('invitations'), 'source' => $theme->isImported() ? 'zip' : 'builtin', 'themeReturnUrl' => $this->navigation->returnUrl($request)]);
    }

    public function thumbnail(Request $request, Theme $theme, ThemeThumbnail $thumbnails): RedirectResponse
    {
        Gate::authorize('admin');
        $request->validate(['thumbnail' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'extensions:jpg,jpeg,png,webp', 'max:2048', 'dimensions:max_width=6000,max_height=6000']], [
            'thumbnail.required' => 'Pilih gambar thumbnail yang ingin diunggah.',
            'thumbnail.image' => 'Thumbnail harus berupa gambar JPG, PNG, atau WebP yang valid.',
            'thumbnail.mimes' => 'Thumbnail hanya mendukung JPG, PNG, atau WebP.',
            'thumbnail.extensions' => 'Ekstensi thumbnail harus JPG, PNG, atau WebP.',
            'thumbnail.max' => 'Thumbnail maksimal 2 MB.',
            'thumbnail.dimensions' => 'Ukuran thumbnail maksimal 6000 × 6000 piksel.',
            'thumbnail.uploaded' => 'Thumbnail belum berhasil diunggah. Periksa ukuran gambar dan pilih kembali filenya.',
        ]);
        $thumbnails->store($theme, $request->file('thumbnail'));
        Log::info('rimba.theme_thumbnail.updated', ['admin_id' => $request->user('admin')->id, 'theme_id' => $theme->id]);

        return redirect()->route('admin.themes.edit', $this->navigation->editorParameters($request, $theme))->with('status', 'Thumbnail berhasil disimpan dan diperbarui di katalog.');
    }

    public function thumbnailSource(Request $request, Theme $theme, ThemeThumbnail $thumbnails): RedirectResponse
    {
        Gate::authorize('admin');
        $sources = $theme->masterCatalogPreviewUrl() !== null ? ['master'] : [];
        if ($thumbnails->path($theme) !== null) {
            $sources[] = 'upload';
        }
        $input = $request->validate(['thumbnail_source' => ['required', 'string', Rule::in($sources)]], ['thumbnail_source.in' => 'Sumber gambar ini belum tersedia. Pilih gambar lain atau unggah thumbnail.']);
        $thumbnails->selectSource($theme, $input['thumbnail_source']);

        return redirect()->route('admin.themes.edit', $this->navigation->editorParameters($request, $theme))->with('status', 'Tampilan katalog diperbarui. Gambar unggahan tetap tersimpan.');
    }

    public function removeThumbnail(Request $request, Theme $theme, ThemeThumbnail $thumbnails): RedirectResponse
    {
        Gate::authorize('admin');
        $thumbnails->remove($theme);
        Log::info('rimba.theme_thumbnail.removed', ['admin_id' => $request->user('admin')->id, 'theme_id' => $theme->id]);

        return redirect()->route('admin.themes.edit', $this->navigation->editorParameters($request, $theme))->with('status', 'Thumbnail dihapus. Katalog menampilkan penanda gambar belum tersedia.');
    }

    public function restoreThumbnail(Request $request, Theme $theme, ThemeThumbnail $thumbnails): RedirectResponse
    {
        Gate::authorize('admin');
        $thumbnails->restore($theme);
        Log::info('rimba.theme_thumbnail.restored', ['admin_id' => $request->user('admin')->id, 'theme_id' => $theme->id]);

        return redirect()->route('admin.themes.edit', $this->navigation->editorParameters($request, $theme))->with('status', 'Thumbnail bawaan master berhasil dipulihkan.');
    }

    public function destroy(Request $request, Theme $theme, ThemeDeletion $deletion): RedirectResponse
    {
        Gate::authorize('admin');
        $deleted = $deletion->delete($theme);
        if ($deleted === null) {
            return redirect($this->navigation->returnUrl($request))->withErrors(['theme' => 'Desain masih digunakan oleh undangan pelanggan. Sembunyikan dari katalog melalui Edit Desain.']);
        }
        Log::info('rimba.template.deleted', ['admin_id' => $request->user('admin')->id, 'theme_id' => $deleted->id, 'slug' => $deleted->slug, 'name' => $deleted->name]);

        return redirect($this->navigation->returnUrl($request))->with('status', 'Desain berhasil dihapus.');
    }

    public function preview(Request $request, Theme $theme, CatalogController $catalog): View
    {
        Gate::authorize('admin');
        $request->validate(['embedded' => ['nullable', 'boolean']]);

        return $catalog->preview($request, $theme)->with([
            'adminPreview' => true, 'embeddedPreview' => $request->boolean('embedded'),
            'themeReturnUrl' => $this->navigation->returnUrl($request),
            'themeEditorUrl' => route('admin.themes.edit', $this->navigation->editorParameters($request, $theme)),
        ]);
    }

    public function example(Request $request): BinaryFileResponse
    {
        Gate::authorize('admin');
        $input = $request->validate(['format' => ['nullable', 'in:master,rimba,wordpress'], 'theme' => ['nullable', Rule::in(array_keys(app(WorkspaceThemeCatalog::class)->choices()))]]);
        if (($input['format'] ?? null) === 'master') {
            $key = $input['theme'] ?? 'minimalis-burgundy';

            return response()->download(app(MasterTemplatePackage::class)->example($key), 'rimba-master-'.$key.'.zip')->deleteFileAfterSend(true);
        }
        $wordpress = ($input['format'] ?? 'rimba') === 'wordpress';
        $path = resource_path('template-starter/'.($wordpress ? 'wordpress-example.zip' : 'example.zip'));
        abort_unless(is_file($path), 503, 'Contoh template belum tersedia.');

        return response()->download($path, $wordpress ? 'rimba-wordpress-contoh.zip' : 'rimba-template-contoh.zip');
    }

    public function import(Request $request, TemplatePackage $packages): RedirectResponse
    {
        Gate::authorize('admin');
        $input = $request->validate([
            'template_zip' => ['required', 'file', 'extensions:zip', 'mimes:zip', 'max:10240'],
            'name' => ['nullable', 'string', 'max:100'],
            'slug' => ['nullable', 'string', 'max:80', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/'],
            'category' => ['nullable', Rule::in(['Minimalis', 'Floral', 'Elegan', 'Adat'])],
        ], [
            'template_zip.required' => 'Pilih file ZIP yang ingin diimpor.',
            'template_zip.file' => 'Pilih file ZIP yang valid.',
            'template_zip.extensions' => 'File template harus berekstensi .zip.',
            'template_zip.mimes' => 'File template harus berupa arsip ZIP.',
            'template_zip.max' => 'File ZIP maksimal 10 MB. Periksa juga batas server yang tercantum pada form.',
            'template_zip.uploaded' => 'File belum berhasil diunggah. Periksa ukuran file dan pilih kembali ZIP Anda.',
        ]);
        $prepared = $packages->prepare($request->file('template_zip'));
        $identity = array_replace($prepared['manifest'], array_filter(array_intersect_key($input, array_flip(['name', 'slug', 'category'])), fn (mixed $value): bool => filled($value)));
        $identity = Validator::make($identity, [
            'name' => ['required', 'string', 'max:100'],
            'slug' => ['required', 'string', 'max:80', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('themes')],
            'category' => ['required', Rule::in(['Minimalis', 'Floral', 'Elegan', 'Adat'])],
            'design' => ['required', Rule::in(array_keys(config('rimba.base_designs')))],
        ], ['slug.unique' => 'Alamat desain sudah digunakan. Isi alamat lain pada bagian nama atau kategori.'])->validate();
        $package = $packages->store($prepared);
        try {
            $theme = DB::transaction(fn (): Theme => Theme::create($identity + ['template_package' => $package, 'is_active' => false, 'is_popular' => false]));
        } catch (\Throwable $exception) {
            $packages->discard($package);
            throw $exception;
        }
        Log::info('rimba.template.imported', ['admin_id' => $request->user('admin')->id, 'theme_id' => $theme->id]);

        return redirect()->route('admin.themes.edit', $this->navigation->editorParameters($request, $theme))->with('status', 'Template berhasil diimpor. Periksa pratinjau sebelum menampilkannya di katalog.');
    }
}
