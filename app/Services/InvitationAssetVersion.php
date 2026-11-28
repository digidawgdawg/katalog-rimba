<?php

namespace App\Services;

use RuntimeException;

/** Content revisions survive deploys that preserve timestamps and file sizes. */
class InvitationAssetVersion
{
    public function file(string $path): string
    {
        return $this->files([$path]);
    }

    /** @param list<string> $paths */
    public function files(array $paths, string $context = ''): string
    {
        $revision = hash_init('sha256');
        foreach ($paths as $path) {
            $digest = is_file($path) ? hash_file('sha256', $path) : false;
            if ($digest === false) {
                throw new RuntimeException('Aset undangan belum tersedia: '.basename($path));
            }
            hash_update($revision, $digest);
        }
        hash_update($revision, $context);

        return substr(hash_final($revision), 0, 20);
    }
}
