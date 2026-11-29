<?php

use App\Http\Controllers\Api\V1\AreaPersonalController;
use App\Http\Controllers\Api\V1\PanelGeneralController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 - inicio
|--------------------------------------------------------------------------
| Area personal y panel general. Se carga dentro de prefix('v1') + auth:sanctum.
*/

// Area personal: cada rol ve sus propios cursos (o el aviso de "sin rol").
Route::get('area-personal', AreaPersonalController::class)->name('api.v1.area-personal');

// Panel general del administrador.
Route::get('panel-general', PanelGeneralController::class)
    ->middleware('permiso:analitica.ver')
    ->name('api.v1.panel-general');
