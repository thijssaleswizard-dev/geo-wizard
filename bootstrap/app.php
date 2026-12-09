<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

$storagePath = dirname(__DIR__).'/storage';
if (! is_link($storagePath)) {
    foreach ([
        '/app/private',
        '/app/public',
        '/framework/cache/data',
        '/framework/sessions',
        '/framework/testing',
        '/framework/views',
        '/logs',
    ] as $subDir) {
        if (! is_dir($storagePath.$subDir)) {
            @mkdir($storagePath.$subDir, 0775, true);
        }
    }
}

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            \App\Http\Middleware\HandleInertiaRequests::class,
            \Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets::class,
            \App\Http\Middleware\NoIndexHeaders::class,
        ]);

        //
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
