<?php

namespace Database\Seeders;

use App\Models\Plan;
use App\Models\Theme;
use App\Services\TemplateDeletionRegistry;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CatalogSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(TemplateDeletionRegistry $deletions): void
    {
        $base = ['Unlimited edit', 'Maps lokasi acara', '15 galeri foto', 'Countdown timer', 'Add to calendar', 'Musik pilihan katalog', 'Instagram mempelai', 'RSVP kehadiran', 'Amplop digital', 'Ucapan & doa', 'Link undangan personal', 'Bahasa Indonesia / Inggris', 'Semua pilihan tema', 'Dashboard pelanggan'];
        $kisah = ['Semua fitur Kenangan', 'Unggah lagu sendiri', 'Love story', '25 galeri foto', '1 video', 'Akad & resepsi terpisah', 'Dresscode', 'Personalized loading screen'];
        $warisan = ['Semua fitur Kisah', 'Galeri foto unlimited', 'Ganti warna & font', 'Informasi rekening kado', 'Turut mengundang', 'Custom teks WhatsApp', 'Fitur animasi', 'Rundown acara'];

        foreach ([
            ['slug' => 'kenangan', 'name' => 'Kenangan', 'price' => 149000, 'original_price' => 300000, 'duration_years' => 1, 'features' => $base, 'limits' => ['photos' => 15, 'video' => false, 'custom_music' => false, 'story' => false, 'custom_style' => false]],
            ['slug' => 'kisah', 'name' => 'Kisah', 'price' => 299000, 'original_price' => 500000, 'duration_years' => 2, 'features' => $kisah, 'limits' => ['photos' => 25, 'video' => true, 'custom_music' => true, 'story' => true, 'custom_style' => false]],
            ['slug' => 'warisan', 'name' => 'Warisan', 'price' => 499000, 'original_price' => 700000, 'duration_years' => null, 'features' => $warisan, 'limits' => ['photos' => null, 'video' => true, 'custom_music' => true, 'story' => true, 'custom_style' => true]],
        ] as $plan) {
            Plan::firstOrCreate(['slug' => $plan['slug']], $plan);
        }

        foreach ([
            ['senandung', 'Senandung', 'Minimalis', 'botanical', true],
            ['puspa', 'Puspa', 'Floral', 'floral', true],
            ['aksara', 'Aksara', 'Adat', 'traditional', false],
            ['arunika', 'Arunika', 'Elegan', 'terracotta', true],
            ['harsa', 'Harsa', 'Minimalis', 'minimal', false],
            ['renjana', 'Renjana', 'Floral', 'rose', false],
        ] as [$slug, $name, $category, $design, $popular]) {
            DB::transaction(function () use ($slug, $name, $category, $design, $popular, $deletions): void {
                $existing = Theme::where('slug', $slug)->lockForUpdate()->first();
                if (! $existing && ! $deletions->contains('slug:'.$slug)) {
                    Theme::create(['slug' => $slug, 'name' => $name, 'category' => $category, 'design' => $design, 'is_popular' => $popular]);
                }
            });
        }
    }
}
