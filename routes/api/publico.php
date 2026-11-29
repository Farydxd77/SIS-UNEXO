<?php

use App\Http\Controllers\Api\V1\PaginaPrincipalController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 - publico
|--------------------------------------------------------------------------
| Sin sesion (pagina principal publica). Se carga dentro de prefix('v1'),
| FUERA de auth:sanctum. Usar throttle.
*/

// Pagina principal: programas abiertos y proximas cohortes.
Route::get('publico/inicio', PaginaPrincipalController::class)
    ->middleware('throttle:60,1')
    ->name('api.v1.publico.inicio');
