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
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class CatalogController extends Controller
{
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
            ->map(fn (CustomerReview $review): array => ['name' => $review->display_name, 'text' => $review->text, 'rating' => $review->rating, 'theme' => $review->invitation?->theme?->name])->all();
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

        return view('home', [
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

    public function index(Request $request): View
    {
        $filter = $request->validate(['kategori' => ['nullable', 'in:Semua,Populer,Minimalis,Floral,Elegan,Adat']])['kategori'] ?? 'Semua';
        $themes = Theme::where('is_active', true)
            ->when($filter === 'Populer', fn ($query) => $query->where('is_popular', true))
            ->when(! in_array($filter, ['Semua', 'Populer']), fn ($query) => $query->where('category', $filter))
            ->orderBy('id')->paginate(8)->withQueryString();

        $catalogContext = array_filter(['kategori' => $filter === 'Semua' ? null : $filter, 'page' => $themes->currentPage() > 1 ? $themes->currentPage() : null]);

        $hasPopularThemes = Theme::where('is_active', true)->where('is_popular', true)->exists();

        return view('catalog', compact('themes', 'filter', 'catalogContext', 'hasPopularThemes'));
    }

    public function preview(Request $request, Theme $theme): View
    {
        abort_unless($theme->is_active || ($request->routeIs('admin.themes.preview') && Gate::allows('admin')), 404);
        $request->validate([
            'to' => ['nullable', 'string', 'max:100'],
            'kategori' => ['nullable', 'in:Semua,Populer,Minimalis,Floral,Elegan,Adat'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        return view('invitation', ['theme' => $theme, 'guest' => $request->query('to', 'Tamu Undangan'), 'demo' => true, 'details' => ['bride' => 'Sari', 'groom' => 'Liber', 'title' => 'The Wedding of', 'date' => '2027-06-20', 'venue' => 'Taman Rimba, Jakarta', 'time' => '09:00', 'story' => 'Dari sebuah pertemuan sederhana, tumbuh sebuah cerita yang ingin kami jalani bersama. Kini, kami mengundang Anda menjadi bagian dari awal perjalanan kami.']]);
    }
}
