<?php

namespace App\Models;

use App\Services\ReactInvitationRenderer;
use App\Services\ThemeThumbnail;
use App\Services\WorkspaceThemeCatalog;
use Database\Factories\ThemeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['slug', 'name', 'category', 'design', 'is_popular', 'is_active', 'template_package'])]
class Theme extends Model
{
    /** @use HasFactory<ThemeFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return ['is_popular' => 'boolean', 'is_active' => 'boolean', 'template_package' => 'array', 'thumbnail_removed' => 'boolean'];
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(Invitation::class);
    }

    public function isImported(): bool
    {
        return is_array($this->template_package) && isset($this->template_package['directory']);
    }

    public function coverUrl(): ?string
    {
        if ($this->thumbnail_removed) {
            return null;
        }
        if ($this->thumbnail_path !== null) {
            return app(ThemeThumbnail::class)->url($this);
        }
        if ($this->isImported() && isset($this->template_package['thumbnail'])) {
            return route('templates.asset', [$this, $this->template_package['thumbnail']]);
        }
        if ($this->isWorkspace()) {
            if (app(ReactInvitationRenderer::class)->origin($this) !== null) {
                $original = 'assets/original-previews/'.$this->template_package['theme_id'].'.jpg';
                if (is_file(public_path($original))) {
                    return asset($original);
                }
            }

            return route('workspace-themes.cover', $this->template_package['theme_id']);
        }
        $slug = is_file(public_path('assets/themes/'.$this->slug.'.webp')) ? $this->slug : config('rimba.base_designs.'.$this->design.'.thumbnail');

        return $slug ? asset('assets/themes/'.$slug.'.webp') : null;
    }

    public function catalogCoverUrl(): ?string
    {
        if (! $this->isWorkspace() || $this->isImported()) {
            return null;
        }
        $filename = 'assets/renderers/'.$this->template_package['theme_id'].'/catalog-cover.html';

        return is_file(public_path($filename)) ? asset($filename).'?v='.filemtime(public_path($filename)) : null;
    }

    public function catalogPreviewUrl(): ?string
    {
        if ($this->usesMasterCatalogPreview()) {
            return $this->masterCatalogPreviewUrl();
        }
        if ($this->thumbnail_removed || $this->thumbnail_path !== null) {
            return $this->coverUrl();
        }

        return $this->masterCatalogPreviewUrl() ?? $this->coverUrl();
    }

    public function usesMasterCatalogPreview(): bool
    {
        $source = $this->template_package['catalog_image_source'] ?? ($this->thumbnail_path === null ? 'master' : 'upload');

        return ! $this->thumbnail_removed && $source === 'master' && $this->masterCatalogPreviewUrl() !== null;
    }

    public function masterCatalogPreviewUrl(): ?string
    {
        if ($this->isWorkspace() && ! $this->isImported()) {
            foreach (['catalog-thumbnail.jpg', 'catalog-square.jpg', 'catalog-landscape.jpg', 'catalog-preview.jpg'] as $image) {
                $filename = 'assets/renderers/'.$this->template_package['theme_id'].'/'.$image;
                if (is_file(public_path($filename))) {
                    return asset($filename).'?v='.filemtime(public_path($filename));
                }
            }
        }

        return null;
    }

    public function isWorkspace(): bool
    {
        return in_array($this->template_package['source'] ?? null, ['digitalrimba', 'master'], true)
            && is_string($this->template_package['theme_id'] ?? null)
            && app(WorkspaceThemeCatalog::class)->contains($this->template_package['theme_id']);
    }

    public function description(): string
    {
        if ($this->isWorkspace()) {
            return match ($this->template_package['theme_id']) {
                'jardin-reverie-scroll' => 'Taman floral berlapis, mawar lembut, gerbang romantis dan gerak dedaunan dalam undangan scroll yang personal.',
                'bleuet-jardin-scroll' => 'Bunga biru dan putih, dedaunan pinus serta kertas bertekstur dengan kalender dan susunan acara yang dapat digeser.',
                'pinto-seulanga-scroll' => 'Interpretasi Adat Aceh dengan Rumoh Aceh, bingkai Pinto, bunga seulanga dan palet marun emas ivory.',
                'clair-obscur-scroll' => 'Fotografi monokrom perkotaan, panel putih melengkung dan susunan acara editorial dalam undangan minimalis.',
                'perle-azure-scroll' => 'Draperi sutra, bunga biru mutiara, foto oval dan kalender pernikahan dalam undangan elegan.',
                'maison-monochrome-scroll' => 'Fotografi monokrom, kertas ivory, bingkai polaroid dan tepi perangko dalam undangan scroll elegan.',
                'villa-serene-scroll' => 'Fotografi tepian danau, kertas ivory bertepi sobek, linen taupe dan aksen olive dalam undangan scroll elegan.',
                'swan-reverie-scroll' => 'Lukisan danau angsa, taman olive, bingkai oval hijau dan kertas ivory dalam undangan scroll elegan.',
                'amour-lace-scroll' => 'Kertas dan renda ivory, sketsa manor, hati wine, dan foto editorial dalam undangan scroll elegan.',
                'elan-noir' => 'Monokrom sinematik, tipografi editorial, panel lengkung hitam-putih, dan inspirasi busana netral dalam undangan minimalis.',
                'jardin-soleil' => 'Kuning mentega, mawar coral dan pink, garis pastel, serta bingkai taman biru dalam undangan floral yang cerah.',
                'fleur-de-givre' => 'Biru es, anggrek ivory, pinus berkabut, dan detail kristal salju dalam undangan floral yang lembut.',
                'violette-lettre' => 'Plum gingham, kaligrafi, hydrangea biru, dan ilustrasi bunga bergaris dalam undangan floral yang hangat.',
                'celeste-amour' => 'Lavender dan ivory, renda, segel lilin, serta taman klasik dengan bunga clematis dalam undangan floral.',
                'sienna-tapestry' => 'Linen cokelat, sulaman emas antik, dan fotografi senja dalam undangan elegan yang hangat.',
                'linen-letter' => 'Amplop taupe, kertas ivory bertepi sobek, dan fotografi editorial dalam sepucuk surat pernikahan.',
                'linen-vow-scroll' => 'Kertas linen ivory, pita cocoa, dan foto editorial dalam undangan scroll yang hangat.',
                'melayu' => 'Hijau zamrud, songket emas, bunga putih, dan bingkai Melayu dalam undangan scroll.',
                'warm-narrative' => 'Kertas krem hangat dengan aksen tembaga.',
                'soft-bloom' => 'Putih lembut, bunga pastel, dan aksen lilac.',
                'prada-melati' => 'Cokelat klasik dengan garis keemasan.',
                'insang-kencana' => 'Hijau pekat dengan aksen emas.',
                'noir-vow' => 'Hitam putih dengan tipografi yang lapang.',
                'pavilion-romance' => 'Krem dengan aksen burgundy yang hangat.',
                'modern-editorial-slideshow' => 'Amplop burgundy, kertas ivory, dan foto cetak dalam undangan slideshow.',
                'minimalis-burgundy' => 'Surat ivory dengan amplop wine, bunga calla, segel lilin dan foto polaroid.',
                'ivory-bloom-scroll' => 'Undangan scroll ivory dan taupe, vas bunga putih, serta fotografi editorial.',
                'olive-vow-scroll' => 'Undangan scroll olive dan ivory, daun cat air, agenda vertikal, dan foto lengkung.',
                'roseraie-scroll' => 'Undangan floral scroll dengan taman mawar cat air, ivory, biru lembut, dan album kenangan interaktif.',
                'sage-amour-scroll' => 'Undangan scroll ivory, eucalyptus cat air, monogram besar, dan foto taman bertepi sobek.',
                'emerald-bloom-scroll' => 'Floral emerald dan ivory dengan mawar hijau, tepi kertas artistik, dan gerak botanikal.',
                'bleu-vow-scroll' => 'Undangan elegan ivory dan tinta biru, ilustrasi paviliun, bingkai sketsa, dan tulisan tangan.',
                'nusa-pranaya' => 'Foto alam yang hangat, motif tenun geometris dan ilustrasi palma di atas warna pasir, dengan kisah keluarga yang mengalir perlahan.',
                'sagara-pasundan' => 'Adat Sunda dalam nuansa indigo dan porselen, dengan bingkai lengkung berukir, lanskap danau berkabut dan ornamen merak.',
                'laras-pradipta' => 'Lukisan joglo Jawa di antara taman berkabut, bunga merlot dan ornamen gunungan, dengan cerita yang mengalir perlahan.',
                'arum-velours' => 'Elegan gading, emas dan sage: kertas bertekstur bersudut mawar gading, amplop bersegel lilin emas, bingkai lengkung dan oval emas, serta rangkaian mawar dan eukaliptus.',
                'timeless-romance' => 'Pintu gading berukir, bingkai emas antik, dan mawar putih dalam undangan bergaya editorial klasik.',
                'flower-garden' => 'Taman musim semi dengan gapura wisteria, danau berangsa, dan bunga yang bergoyang tertiup angin.',
                'conte-fleuri-scroll' => 'Taman dongeng sage dan krem: crest bermahkota, cermin emas, tirai merah muda, kalender kastel, dan bunga liar yang mekar per halaman.',
                'orangerie-scroll' => 'Pesta di taman kaca: lukisan jendela lengkung yang diam di belakang, foto kapsul berbingkai zaitun, lengkung teralis hijau, dan bunga lili serta dahlia yang tumbuh dari tepi layar.',
                'paon-bordeaux-scroll' => 'Taman merak dalam blok marun dan krem: foto dalam bingkai songket berkarangan protea, kapsul acara marun, dan bunga cat air di setiap sambungan warna.',
                'salvia-scroll' => 'Hijau sage yang tenang dan bertumpu pada foto: sampul foto penuh, potret bulat bermahkota daun zaitun, sulur willow yang menjuntai, dan blok warna sage yang berganti dari halaman ke halaman.',
                'joglo-sogan' => 'Adat Jawa vintage bernuansa sepia dan sogan, dengan panel lengkung berbingkai kayu, gebyok berukir, gunungan dan rangkaian mawar.',
                'serambi-kencana' => 'Adat Melayu bernuansa plum, ivory dan emas antik, dengan bingkai lengkung, songket dan lampion kuningan.',
                'aurea-vow-scroll' => 'Undangan minimalis ivory dan olive, dedaunan emas lembut, kaligrafi, dan galeri berbingkai.',
                'forma-vow-scroll' => 'Editorial monokrom, serif tinggi, tanggal bertumpuk, foto bersudut lengkung, dan garis hati.',
                'vellum-vow-scroll' => 'Surat pearl white, amplop ivory bersegel, monogram timbul, bingkai renda, dan foto monokrom.',
                'lentera-xi-scroll' => 'Undangan scroll merah dan ivory, lampion, bunga plum, serta foto gerbang bulan.',
                'eternal-harmony' => 'Warisan Tionghoa dalam merah imperial, emas antik dan ivory: pintu oriental dua daun, gerbang bulan, peony, jenjang dan hongbao.',
                'twilight-castle' => 'Ungu malam dengan aksen emas.',
            };
        }

        return config('rimba.theme_descriptions.'.$this->design, 'Jelajahi tampilan lengkap undangan ini.');
    }
}
