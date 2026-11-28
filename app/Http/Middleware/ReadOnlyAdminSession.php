<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Session\SessionManager;
use Symfony\Component\HttpFoundation\Response;

/** Load the normal session for authentication without saving, aging flash, or renewing its cookie. */
class ReadOnlyAdminSession
{
    public function __construct(private readonly SessionManager $manager) {}

    public function handle(Request $request, Closure $next): Response
    {
        $session = $this->manager->driver();
        $session->setId($request->cookies->get($session->getName()));
        $session->setRequestOnHandler($request);
        $session->start();
        $request->setLaravelSession($session);

        return $next($request);
    }
}
