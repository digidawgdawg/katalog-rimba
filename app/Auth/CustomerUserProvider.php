<?php

namespace App\Auth;

use Illuminate\Auth\EloquentUserProvider;

class CustomerUserProvider extends EloquentUserProvider
{
    protected function newModelQuery($model = null)
    {
        // Apply the role boundary to credentials, session IDs and remember cookies.
        return parent::newModelQuery($model)->where('is_admin', false);
    }
}
