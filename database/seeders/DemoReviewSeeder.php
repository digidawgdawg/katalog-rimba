<?php

namespace Database\Seeders;

use App\Models\CustomerReview;
use App\Models\Invitation;
use App\Models\Order;
use App\Models\Plan;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds approved homepage reviews for previewing the review section locally.
 *
 * Every record hangs off a user whose email ends in DemoReviewSeeder::EMAIL_DOMAIN, uses existing
 * themes and plans, and is replaced on each run. Remove everything with DemoReviewSeeder::purge().
 */
class DemoReviewSeeder extends Seeder
{
    public const EMAIL_DOMAIN = '@ulasan-demo.rimba.test';

    /**
     * @var list<array{name: string, rating: int, text: string}>
     */
    private const REVIEWS = [
        ['name' => 'Nadia & Raka', 'rating' => 5, 'text' => 'Tamu-tamu kami terus memuji undangannya. Musiknya pas sekali dengan suasana hari itu.'],
        ['name' => 'Salsa & Dimas', 'rating' => 5, 'text' => 'Cuma butuh satu sore untuk mengisi semuanya, lalu tinggal dibagikan ke grup keluarga.'],
        ['name' => 'Ayu & Bagas', 'rating' => 4, 'text' => 'RSVP-nya sangat membantu menghitung katering. Tidak ada lagi tebak-tebakan jumlah tamu.'],
        ['name' => 'Laras & Fikri', 'rating' => 5, 'text' => 'Desainnya terasa mewah tapi tetap hangat, persis seperti yang kami bayangkan.'],
        ['name' => 'Citra & Yoga', 'rating' => 5, 'text' => 'Orang tua kami yang tidak terbiasa dengan ponsel pun bisa membukanya dengan mudah.'],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $themes = Theme::where('is_active', true)->get()->filter(fn (Theme $theme): bool => (bool) $theme->catalogPreviewUrl())->values();
        $plan = Plan::query()->orderBy('price')->first();
        if ($themes->isEmpty() || $plan === null) {
            $this->command?->warn('Needs at least one active theme with a preview image and one plan.');

            return;
        }

        DB::transaction(function () use ($themes, $plan): void {
            self::purge();
            foreach (self::REVIEWS as $index => $review) {
                $user = User::factory()->create(['email' => 'pasangan-'.($index + 1).self::EMAIL_DOMAIN, 'is_admin' => false]);
                $order = Order::factory()->create(['user_id' => $user->id, 'plan_id' => $plan->id, 'total' => $plan->price, 'status' => 'paid', 'is_demo' => false]);
                $invitation = Invitation::factory()->create(['order_id' => $order->id, 'user_id' => $user->id, 'theme_id' => $themes[$index % $themes->count()]->id, 'first_published_at' => now(), 'published_at' => now()]);
                CustomerReview::factory()->create([
                    'invitation_id' => $invitation->id,
                    'user_id' => $user->id,
                    'display_name' => $review['name'],
                    'rating' => $review['rating'],
                    'text' => $review['text'],
                    'status' => 'approved',
                    'reviewed_at' => now()->subDays($index + 1),
                ]);
            }
        });
    }

    /**
     * Delete every record this seeder created.
     */
    public static function purge(): void
    {
        $userIds = User::where('email', 'like', '%'.self::EMAIL_DOMAIN)->pluck('id');
        if ($userIds->isEmpty()) {
            return;
        }
        CustomerReview::whereIn('user_id', $userIds)->delete();
        Invitation::whereIn('user_id', $userIds)->delete();
        Order::whereIn('user_id', $userIds)->delete();
        User::whereIn('id', $userIds)->delete();
    }
}
