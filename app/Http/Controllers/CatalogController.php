<?php

namespace App\Http\Controllers;

use App\Models\CustomerReview;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\Theme;
use App\Services\HomepageHeroImage;
use App\Services\PackageCatalog;
use App\Services\PrivateFilePath;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class CatalogController extends Controller
{
    public const CATALOG_DENSITY_COOKIE = 'rimba_catalog_density';

    public function orderingGuide(Request $request): View
    {
        $selection = $request->validate(['tema' => ['nullable', 'string', 'max:80']]);
        $selectedTheme = isset($selection['tema']) ? Theme::where('is_active', true)->where('slug', $selection['tema'])->first() : null;
        $guide = array_replace(config('rimba.ordering_guide'), SiteSetting::getValue('ordering_guide'));
        $steps = array_values(array_filter(array_map('trim', preg_split('/\r\n|\r|\n/', $guide['steps_text']))));

        return view('ordering-guide', compact('guide', 'steps', 'selectedTheme'));
    }

    public function home(Request $request, PackageCatalog $packageCatalog, HomepageHeroImage $heroImage): View
    {
        $selection = $request->validate(['tema' => ['nullable', 'string', 'max:80']]);
        $selectedTheme = isset($selection['tema']) ? Theme::where('is_active', true)->where('slug', $selection['tema'])->first() : null;
        $copy = SiteSetting::getValue('homepage', config('rimba.copy'));
        $copy['reviews'] = CustomerReview::visibleOnHomepage()->with('invitation.theme')->orderByDesc('reviewed_at')->orderByDesc('id')->limit(10)->get()
            ->map(fn (CustomerReview $review): array => ['name' => $review->display_name, 'text' => $review->text, 'rating' => $review->rating, 'theme' => $review->invitation?->theme?->name, 'theme_slug' => $review->invitation?->theme?->slug, 'theme_image' => $review->invitation?->theme?->catalogPreviewUrl()])->all();
        if (config('rimba.payments_enabled') && config('rimba.payment_method') === 'manual_transfer') {
            $copy['process'][1]['text'] = config('rimba.manual_payment_copy.process');
            foreach ($copy['faq'] as &$faq) {
                if ($faq['question'] === 'Bagaimana cara melakukan pembayaran?') {
                    $faq['answer'] = config('rimba.manual_payment_copy.faq');
                }
            }
            unset($faq);
        }
        if (app()->getLocale() === 'en') {
            foreach ($copy as $key => &$value) {
                if ($key === 'reviews') {
                    continue;
                }
                if (is_array($value)) {
                    array_walk_recursive($value, function (string &$text): void {
                        $text = __(str_replace(["\r\n", "\r"], "\n", $text));
                    });
                } else {
                    $value = __(str_replace(["\r\n", "\r"], "\n", $value));
                }
            }
            unset($value);
        }
        if (! config('rimba.payments_enabled')) {
            $copy['process'][1]['text'] = __(config('rimba.direct_process_text.1'));
            $copy['process'][2]['text'] = __(config('rimba.direct_process_text.2'));
            $copy['faq'] = array_values(array_filter($copy['faq'], fn (array $item): bool => ! preg_match('/pembayaran|qris|payment/i', $item['question'].' '.$item['answer'])));
        }

        $catalogPlans = Plan::orderBy('price')->get();
        $featuredThemes = Theme::where('is_active', true)->orderByDesc('is_popular')->orderBy('id')->limit(4)->get();

        return view('home', [
            'featuredThemes' => $featuredThemes,
            'plans' => $catalogPlans->where('is_active', true)->values(),
            'packageFeatures' => $packageCatalog->present($catalogPlans),
            'selectedTheme' => $selectedTheme,
            'copy' => $copy,
            'heroImageUrl' => $heroImage->url(),
        ]);
    }

    public function heroImage(string $filename, HomepageHeroImage $heroImage, PrivateFilePath $files): BinaryFileResponse
    {
        $path = $heroImage->currentPath();
        abort_unless($path && basename($path) === $filename && Storage::disk('local')->exists($path), 404);
        $resolved = $files->resolve('homepage/hero', $path);
        abort_unless($resolved, 404);

        return response()->file($resolved, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'public, max-age=3600']);
    }

    public function index(Request $request): View|RedirectResponse
    {
        $filter = $request->validate(['kategori' => ['nullable', 'in:Semua,Populer,Minimalis,Floral,Elegan,Adat']])['kategori'] ?? 'Semua';
        $themes = Theme::where('is_active', true)
            ->when($filter === 'Populer', fn ($query) => $query->where('is_popular', true))
            ->when(! in_array($filter, ['Semua', 'Populer']), fn ($query) => $query->where('category', $filter))
            ->orderBy('id')->paginate($this->catalogPageSize($request))->withQueryString();

        if ($themes->currentPage() > $themes->lastPage()) {
            return redirect($themes->url($themes->lastPage()));
        }

        $catalogContext = array_filter(['kategori' => $filter === 'Semua' ? null : $filter, 'page' => $themes->currentPage() > 1 ? $themes->currentPage() : null]);

        $hasPopularThemes = Theme::where('is_active', true)->where('is_popular', true)->exists();

        return view('catalog', compact('themes', 'filter', 'catalogContext', 'hasPopularThemes'));
    }

    /**
     * Phones and tablets show the catalog as two columns of three rows; desktops as four columns of two rows.
     * The browser reports which layout it is drawing through the catalog density cookie.
     */
    private function catalogPageSize(Request $request): int
    {
        return $request->cookie(self::CATALOG_DENSITY_COOKIE) === 'compact' ? 6 : 8;
    }

    public function preview(Request $request, Theme $theme): View
    {
        abort_unless($theme->is_active || ($request->routeIs('admin.themes.preview') && Gate::allows('admin')), 404);
        $request->validate([
            'to' => ['nullable', 'string', 'max:100'],
            'kategori' => ['nullable', 'in:Semua,Populer,Minimalis,Floral,Elegan,Adat'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        return view('invitation', ['theme' => $theme, 'guest' => $request->query('to', 'Tamu Undangan'), 'demo' => true, 'showroom' => $this->previewShowroom($request, $theme), 'details' => ['bride' => 'Hawa', 'groom' => 'Adam', 'title' => 'The Wedding of', 'date' => '2027-06-20', 'venue' => 'Taman Rimba, Jakarta', 'time' => '09:00', 'story' => 'Dari sebuah pertemuan sederhana, tumbuh sebuah cerita yang ingin kami jalani bersama. Kini, kami mengundang Anda menjadi bagian dari awal perjalanan kami.']]);
    }

    /**
     * The desktop showroom beside the phone preview: the way back to the catalog, the way to order, and the neighbouring designs in the same catalog filter.
     *
     * @return array{context: array<string, string|int>, catalogUrl: string, chooseUrl: string, previous: ?Theme, next: ?Theme}
     */
    private function previewShowroom(Request $request, Theme $theme): array
    {
        $filter = $request->query('kategori', 'Semua');
        $context = array_filter(['kategori' => $filter === 'Semua' ? null : $filter, 'page' => $request->integer('page') > 1 ? $request->integer('page') : null]);
        $neighbours = Theme::where('is_active', true)
            ->when($filter === 'Populer', fn ($query) => $query->where('is_popular', true))
            ->when(! in_array($filter, ['Semua', 'Populer'], true), fn ($query) => $query->where('category', $filter));

        return [
            'context' => $context,
            'catalogUrl' => route('catalog', $context).'#theme-'.$theme->slug,
            'chooseUrl' => route('home', ['tema' => $theme->slug]).'#package',
            'previous' => (clone $neighbours)->where('id', '<', $theme->id)->orderByDesc('id')->first(['id', 'slug', 'name']),
            'next' => (clone $neighbours)->where('id', '>', $theme->id)->orderBy('id')->first(['id', 'slug', 'name']),
        ];
    }
}
