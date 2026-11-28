<?php

namespace App\Console\Commands;

use App\Models\Theme;
use App\Services\ThemeThumbnail;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('rimba:thumbnails-cache {--theme=* : Slug desain yang dipilih} {--master-covers : Gunakan cover master hanya untuk desain aktif tanpa thumbnail unggahan}')]
#[Description('Siapkan salinan thumbnail statis tanpa mengubah kualitas gambar atau pengaturan desain')]
class CacheThemeThumbnails extends Command
{
    /**
     * Execute the console command.
     */
    public function handle(ThemeThumbnail $thumbnails): int
    {
        $published = 0;
        $checked = 0;
        $masterCovers = 0;
        Theme::query()->when($this->option('theme'), fn ($query, $slugs) => $query->whereIn('slug', $slugs))
            ->chunkById(50, function ($themes) use ($thumbnails, &$published, &$checked, &$masterCovers): void {
                foreach ($themes as $theme) {
                    $checked++;
                    if ($this->option('master-covers') && $theme->is_active && $theme->thumbnail_path === null && ! $theme->thumbnail_removed && $theme->masterCatalogPreviewUrl() !== null) {
                        $thumbnails->selectSource($theme, 'master');
                        $masterCovers++;

                        continue;
                    }
                    if ($thumbnails->refreshPublished($theme)) {
                        $published++;
                    }
                }
            });
        $this->info($checked.' desain diperiksa; '.$published.' thumbnail disiapkan sebagai gambar statis; '.$masterCovers.' memakai cover master. Gambar unggahan tetap disimpan.');

        return self::SUCCESS;
    }
}
