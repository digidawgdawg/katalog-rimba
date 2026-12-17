<?php

namespace App\Http\Controllers;

use App\Models\CustomerReview;
use App\Models\Invitation;
use App\Models\MusicTrack;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\Theme;
use App\Models\User;
use App\Services\AdminOrderFeed;
use App\Services\AdminThemeNavigation;
use App\Services\AuthPageImage;
use App\Services\HomepageHeroImage;
use App\Services\ManualTransferPayments;
use App\Services\PackageCatalog;
use App\Services\ThemeThumbnail;
use Illuminate\Contracts\View\View;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Throwable;

class AdminController extends Controller
{
    public function index(Request $request, HomepageHeroImage $heroImage, AuthPageImage $authPhotos, ?string $section = null): View|RedirectResponse
    {
        Gate::authorize('admin');
        $section ??= 'overview';
        if ($section === 'content' && $request->query('bagian') === 'reviews') {
            return redirect()->route('admin.section', 'reviews');
        }
        $feed = app(AdminOrderFeed::class);
        $filters = in_array($section, ['orders', 'customers'], true) ? $feed->filters($request) : ['q' => '', 'publication' => '', 'payment' => ''];
        if ($section === 'customers') {
            $customerInput = $request->validate([
                'verification' => ['nullable', Rule::in(['pending', 'verified'])],
                'customer' => ['nullable', 'integer', 'min:1'],
            ]);
            $filters['verification'] = $customerInput['verification'] ?? '';
            $filters['customer'] = $customerInput['customer'] ?? null;
        }
        if ($section === 'reviews') {
            $reviewInput = $request->validate(['q' => ['nullable', 'string', 'max:100'], 'status' => ['nullable', Rule::in(array_keys(CustomerReview::STATUSES))]]);
            $filters = array_replace($filters, ['q' => trim($reviewInput['q'] ?? ''), 'status' => $reviewInput['status'] ?? ($request->has('status') ? '' : 'pending')]);
        }
        if ($section === 'themes') {
            $themeInput = $request->validate([
                'q' => ['nullable', 'string', 'max:100'],
                'category' => ['nullable', Rule::in(['Minimalis', 'Floral', 'Elegan', 'Adat'])],
                'visibility' => ['nullable', Rule::in(['visible', 'hidden'])],
            ]);
            $filters = array_replace($filters, ['q' => trim($themeInput['q'] ?? ''), 'category' => $themeInput['category'] ?? '', 'visibility' => $themeInput['visibility'] ?? '']);
        }
        $contentSection = $section === 'content'
            ? ($request->validate(['bagian' => ['nullable', Rule::in(array_keys(config('rimba.admin_content_sections')))]])['bagian'] ?? 'hero')
            : null;
        $data = match ($section) {
            'overview' => $feed->overview(),
            'orders' => ['orders' => $feed->orders($filters), 'presetCounts' => $feed->presetCounts()],
            'plans' => ['plans' => Plan::orderBy('price')->get(), 'orderingGuide' => array_replace(config('rimba.ordering_guide'), SiteSetting::getValue('ordering_guide'))],
            'themes' => ['themes' => Theme::withCount('invitations')
                ->when($filters['q'] !== '', fn (Builder $query) => $query->where(fn (Builder $query) => $query->where('name', 'like', '%'.$filters['q'].'%')->orWhere('slug', 'like', '%'.$filters['q'].'%')))
                ->when($filters['category'] !== '', fn (Builder $query) => $query->where('category', $filters['category']))
                ->when($filters['visibility'] !== '', fn (Builder $query) => $query->where('is_active', $filters['visibility'] === 'visible'))
                ->orderBy('id')->paginate(8)->withQueryString()],
            'music' => ['tracks' => MusicTrack::orderBy('name')->paginate(10)->withQueryString()],
            'content' => ['copy' => array_replace(config('rimba.copy'), SiteSetting::getValue('homepage', config('rimba.copy'))), 'contentSection' => $contentSection, 'heroImageUrl' => $contentSection === 'hero' ? $heroImage->url() : null],
            'auth-pages' => ['authPhotoUrls' => ['login' => $authPhotos->url('login'), 'register' => $authPhotos->url('register')]],
            'contacts' => ['contacts' => SiteSetting::getValue('contacts', ['whatsapp' => config('rimba.whatsapp'), 'instagram' => config('rimba.instagram'), 'tiktok' => config('rimba.tiktok')])],
            'payments' => ['account' => app(ManualTransferPayments::class)->account()],
            'reviews' => ['reviews' => CustomerReview::with('user', 'invitation.order')
                ->when($filters['status'] !== '', fn (Builder $query) => $query->where('status', $filters['status']))
                ->when($filters['q'] !== '', fn (Builder $query) => $query->where(fn (Builder $query) => $query->where('display_name', 'like', '%'.$filters['q'].'%')->orWhere('text', 'like', '%'.$filters['q'].'%')))
                ->latest('updated_at')->orderByDesc('id')->paginate(15)->withQueryString()],
            'customers' => ['customers' => User::where('is_admin', false)->withCount('orders')
                ->when($filters['customer'], fn (Builder $query, $customer) => $query->whereKey($customer))
                ->when($filters['verification'] === 'pending', fn (Builder $query) => $query->whereNull('email_verified_at'))
                ->when($filters['verification'] === 'verified', fn (Builder $query) => $query->whereNotNull('email_verified_at'))
                ->when($filters['q'] !== '', fn (Builder $query) => $query->where(fn (Builder $customer) => $customer->where('name', 'like', '%'.$filters['q'].'%')->orWhere('email', 'like', '%'.$filters['q'].'%')))
                ->latest('id')->paginate(20)->withQueryString()],
            default => abort(404),
        };

        return view('admin.index', $data + [
            'section' => $section, 'filters' => $filters,
            'heading' => config('rimba.admin_sections.'.$section, 'Ringkasan'),
            'description' => config('rimba.admin_descriptions.'.$section),
        ]);
    }

    public function verifyCustomerEmail(Request $request, User $customer): RedirectResponse
    {
        Gate::authorize('admin');
        abort_unless(app()->environment(['local', 'testing']), 404);
        $changed = DB::transaction(function () use ($customer): bool {
            $locked = User::whereKey($customer->id)->where('is_admin', false)->lockForUpdate()->firstOrFail();
            if ($locked->hasVerifiedEmail()) {
                return false;
            }

            return $locked->markEmailAsVerified();
        });
        if ($changed) {
            Log::info('rimba.customer.email_verified_by_admin', ['admin_id' => $request->user('admin')->id, 'customer_id' => $customer->id]);
        }

        return back()->with('status', $changed ? 'Email pelanggan berhasil diverifikasi.' : 'Email pelanggan sudah terverifikasi.');
    }

    public function updatePlan(Request $request, Plan $plan): RedirectResponse
    {
        Gate::authorize('admin');
        $data = $request->validate(['name' => ['required', 'string', 'max:100'], 'price' => ['required', 'integer', 'between:1000,100000000'], 'original_price' => ['nullable', 'integer', 'between:1000,100000000', 'gt:price'], 'duration_years' => ['nullable', 'integer', 'between:1,100'], 'features_text' => ['required', 'string', 'max:5000'], 'photos' => ['nullable', 'integer', 'between:1,100000'], 'is_active' => ['nullable', 'boolean'], 'story' => ['nullable', 'boolean'], 'custom_music' => ['nullable', 'boolean'], 'video' => ['nullable', 'boolean'], 'custom_style' => ['nullable', 'boolean']], ['original_price.gt' => 'Harga sebelum diskon harus lebih besar dari harga jual. Kosongkan jika tidak ada diskon.']);
        $features = array_values(array_filter(array_map('trim', preg_split('/\r?\n/', $data['features_text']))));
        $availableFeatures = app(PackageCatalog::class)->availableFeatures($features);
        $plan->update(['name' => $data['name'], 'price' => $data['price'], 'original_price' => $data['original_price'] ?? null, 'duration_years' => $data['duration_years'] ?? null, 'features' => $availableFeatures, 'limits' => ['photos' => $data['photos'] ?? null, 'story' => $request->boolean('story'), 'custom_music' => $request->boolean('custom_music'), 'video' => $request->boolean('video'), 'custom_style' => $request->boolean('custom_style')], 'is_active' => $request->boolean('is_active')]);
        Log::info('rimba.plan.updated', ['admin_id' => $request->user()->id, 'plan_id' => $plan->id, 'price' => $plan->price, 'duration_years' => $plan->duration_years]);

        return back()->with('status', $features === $availableFeatures
            ? 'Paket diperbarui. Pesanan lama tetap memakai ketentuan saat pembelian.'
            : 'Paket diperbarui. RSVP reminder dan WhatsApp blast belum tersedia sehingga tidak dicantumkan. Pesanan lama tetap memakai ketentuan saat pembelian.');
    }

    public function updateOrderingGuide(Request $request): RedirectResponse
    {
        Gate::authorize('admin');
        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'introduction' => ['required', 'string', 'max:1000'],
            'steps_text' => ['required', 'string', 'max:5000', 'regex:/\S/u'],
        ], ['steps_text.regex' => 'Tuliskan setidaknya satu langkah pemesanan.']);
        SiteSetting::updateOrCreate(['key' => 'ordering_guide'], ['value' => $data]);
        Log::info('rimba.ordering_guide.updated', ['admin_id' => $request->user('admin')->id]);

        return redirect()->route('admin.section', 'plans')->with('status', 'Panduan pemesanan berhasil diperbarui.');
    }

    public function saveTheme(Request $request, AdminThemeNavigation $navigation, ThemeThumbnail $thumbnails, ?Theme $theme = null): RedirectResponse
    {
        Gate::authorize('admin');
        $data = $request->validate(['name' => ['required', 'string', 'max:100'], 'slug' => ['required', 'string', 'max:80', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('themes')->ignore($theme?->id)], 'category' => ['required', Rule::in(['Minimalis', 'Floral', 'Elegan', 'Adat'])], 'design' => ['required', Rule::in(['botanical', 'floral', 'traditional', 'terracotta', 'minimal', 'rose'])], 'is_active' => ['nullable', 'boolean'], 'is_popular' => ['nullable', 'boolean']]);
        $data['is_active'] = $request->boolean('is_active');
        $data['is_popular'] = $request->boolean('is_popular');
        if ($theme) {
            $theme->update($data);
        } else {
            $theme = Theme::create($data);
        }
        Log::info('rimba.theme.updated', ['admin_id' => $request->user('admin')->id, 'theme_id' => $theme->id]);
        $thumbnails->refreshPublished($theme);

        return redirect()->route('admin.themes.edit', $navigation->editorParameters($request, $theme))->with('status', 'Desain berhasil disimpan.');
    }

    public function contacts(Request $request): RedirectResponse
    {
        Gate::authorize('admin');
        $data = $request->validate(['whatsapp' => ['nullable', 'string', 'regex:/^[0-9]{9,16}$/'], 'instagram' => ['nullable', 'string', 'regex:/^[a-zA-Z0-9._]{1,64}$/'], 'tiktok' => ['nullable', 'string', 'regex:/^[a-zA-Z0-9._]{1,64}$/']]);
        SiteSetting::updateOrCreate(['key' => 'contacts'], ['value' => $data]);
        Log::info('rimba.contacts.updated', ['admin_id' => $request->user('admin')->id]);

        return back()->with('status', 'Kontak dan media sosial diperbarui.');
    }

    public function content(Request $request, HomepageHeroImage $heroImage): RedirectResponse
    {
        Gate::authorize('admin');
        $contentSection = $request->validate(['_content_section' => ['nullable', Rule::in(array_keys(config('rimba.admin_content_sections')))]])['_content_section'] ?? null;
        $rules = ['content' => ['required', 'array']];
        foreach (array_keys(config('rimba.copy')) as $key) {
            if (! in_array($key, ['benefits', 'process', 'faq', 'reviews'])) {
                $rules['content.'.$key] = ['required', 'string', 'max:2000'];
            }
        }
        foreach (['benefits', 'process'] as $key) {
            $rules['content.'.$key] = ['required', 'array', 'size:3'];
            $rules['content.'.$key.'.*.title'] = ['required', 'string', 'max:150'];
            $rules['content.'.$key.'.*.text'] = ['required', 'string', 'max:1000'];
        }
        $rules['content.faq'] = ['required', 'array', 'min:1', 'max:15'];
        $rules['content.faq.*'] = ['array'];
        $rules['content.faq.*.question'] = ['required', 'string', 'max:200'];
        $rules['content.faq.*.answer'] = ['required', 'string', 'max:2000'];
        $fields = $contentSection ? config('rimba.admin_content_sections.'.$contentSection.'.fields') : array_values(array_diff(array_keys(config('rimba.copy')), ['reviews']));
        if ($contentSection !== null) {
            foreach (array_keys($rules) as $path) {
                if ($path === 'content') {
                    continue;
                }
                $belongsToSection = false;
                foreach ($fields as $field) {
                    if ($path === 'content.'.$field || str_starts_with($path, 'content.'.$field.'.')) {
                        $belongsToSection = true;
                        break;
                    }
                }
                if (! $belongsToSection) {
                    unset($rules[$path]);
                }
            }
        }
        $rules['content.reviews'] = ['prohibited'];
        $rules['hero_image'] = $contentSection === 'hero'
            ? ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'extensions:jpg,jpeg,png,webp', 'max:2048', 'dimensions:max_width=6000,max_height=6000']
            : ['prohibited'];
        $data = $request->validate($rules, [
            'hero_image.image' => 'Pilih file gambar JPG, PNG, atau WebP yang valid.',
            'hero_image.mimes' => 'Gunakan gambar JPG, PNG, atau WebP.',
            'hero_image.max' => 'Ukuran gambar maksimal 2 MB.',
            'hero_image.dimensions' => 'Lebar dan tinggi gambar maksimal 6000 piksel.',
            'hero_image.uploaded' => 'Gambar gagal diunggah. Pilih kembali gambar dan coba lagi.',
            'hero_image.prohibited' => 'Gambar pembuka hanya dapat diganti melalui bagian Pembuka.',
            'required' => 'Kolom :attribute wajib diisi.', 'max.string' => 'Kolom :attribute maksimal :max karakter.',
            'string' => 'Kolom :attribute harus berupa teks.', 'array' => 'Data :attribute tidak sesuai.',
            'min.array' => 'Tambahkan setidaknya satu :attribute.', 'max.array' => 'Jumlah :attribute maksimal :max.',
            'integer' => 'Kolom :attribute harus berupa angka.', 'between.numeric' => 'Penilaian harus antara 1 dan 5 bintang.',
        ], [
            'content.hero_title' => 'judul pembuka', 'content.benefit_title' => 'judul manfaat', 'content.benefit_description' => 'deskripsi manfaat',
            'content.faq' => 'pertanyaan', 'content.faq.*.question' => 'pertanyaan', 'content.faq.*.answer' => 'jawaban',
            'content.reviews' => 'ulasan manual',
        ])['content'];
        $data = array_intersect_key($data, array_flip($fields));
        foreach (['faq', 'benefits', 'process'] as $field) {
            if (isset($data[$field])) {
                $data[$field] = array_values($data[$field]);
            }
        }
        $newHeroPath = $request->hasFile('hero_image') ? $heroImage->store($request->file('hero_image')) : null;
        try {
            $oldHeroPath = DB::transaction(function () use ($data, $newHeroPath): ?string {
                $setting = SiteSetting::firstOrCreate(['key' => 'homepage'], ['value' => config('rimba.copy')]);
                $setting = SiteSetting::whereKey($setting->id)->lockForUpdate()->firstOrFail();
                $setting->update(['value' => array_replace(config('rimba.copy'), $setting->value, $data)]);
                if ($newHeroPath === null) {
                    return null;
                }
                $imageSetting = SiteSetting::firstOrCreate(['key' => 'homepage_hero'], ['value' => []]);
                $imageSetting = SiteSetting::whereKey($imageSetting->id)->lockForUpdate()->firstOrFail();
                $oldPath = $imageSetting->value['path'] ?? null;
                $imageSetting->update(['value' => ['path' => $newHeroPath]]);

                return is_string($oldPath) ? $oldPath : null;
            });
        } catch (Throwable $exception) {
            $heroImage->delete($newHeroPath);
            throw $exception;
        }
        $heroImage->delete($oldHeroPath);
        Log::info('rimba.content.updated', ['admin_id' => $request->user()->id, 'section' => $contentSection ?? 'all']);

        if ($contentSection !== null) {
            return redirect()->route('admin.section', ['section' => 'content', 'bagian' => $contentSection])->with('status', config('rimba.admin_content_sections.'.$contentSection.'.label').' berhasil disimpan.');
        }

        return back()->with('status', 'Konten website diperbarui.');
    }

    public function unpublish(Request $request, Invitation $invitation): RedirectResponse
    {
        Gate::authorize('admin');
        $invitation->update(['published_at' => null]);
        Log::info('rimba.invitation.hidden', ['admin_id' => $request->user()->id, 'invitation_id' => $invitation->id]);

        return back()->with('status', 'Undangan disembunyikan.');
    }
}
