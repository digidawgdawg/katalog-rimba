<?php

namespace App\Auth;

class BetterAuthUnavailable extends \RuntimeException
{
    public function __construct()
    {
        parent::__construct('Login sementara belum tersedia. Silakan coba lagi.');
    }
}
