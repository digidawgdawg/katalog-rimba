<?php

namespace App\Services;

use App\Models\Theme;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ThemeDeletion
{
    public function __construct(private TemplateDeletionRegistry $deletions, private TemplatePackage $packages, private ThemeThumbnail $thumbnails) {}

    public function delete(Theme $theme): ?Theme
    {
        $deleted = DB::transaction(function () use ($theme): ?Theme {
            $locked = Theme::lockForUpdate()->findOrFail($theme->id);
            if ($locked->invitations()->exists()) {
                return null;
            }
            $this->deletions->record($locked);
            $locked->delete();

            return $locked;
        });
        if ($deleted?->isImported()) {
            try {
                $this->packages->discard($deleted->template_package);
            } catch (\Throwable $exception) {
                Log::warning('rimba.template.cleanup_failed', ['theme_id' => $deleted->id, 'exception' => $exception::class]);
            }
        }

        if ($deleted !== null) {
            $this->thumbnails->discard($deleted, $deleted->thumbnail_path);
            $this->thumbnails->clearPublished($deleted);
        }

        return $deleted;
    }
}
