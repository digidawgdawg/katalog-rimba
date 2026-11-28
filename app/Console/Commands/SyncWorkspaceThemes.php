<?php

namespace App\Console\Commands;

use App\Services\WorkspaceThemeCatalog;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use RuntimeException;

#[Signature('rimba:themes-sync {--theme=* : ID tema yang dipilih} {--restore : Pulihkan hanya tema yang dipilih}')]
#[Description('Daftarkan master undangan Rimba tanpa menimpa pengaturan admin')]
class SyncWorkspaceThemes extends Command
{
    /**
     * Execute the console command.
     */
    public function handle(WorkspaceThemeCatalog $catalog): int
    {
        try {
            $result = $catalog->synchronize($this->option('theme'), (bool) $this->option('restore'));
        } catch (RuntimeException $exception) {
            $this->error($exception->getMessage());

            return self::FAILURE;
        }
        $this->info($result['created'].' desain ditambahkan; '.$result['existing'].' desain sudah terhubung; '.$result['skipped'].' desain yang dihapus tetap dikecualikan.');

        return self::SUCCESS;
    }
}
