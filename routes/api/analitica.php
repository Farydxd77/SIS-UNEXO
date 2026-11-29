<?php

use App\Http\Controllers\Api\V1\AnaliticaController;
use App\Http\Controllers\Api\V1\BusquedaController;
use App\Http\Controllers\Api\V1\CuentaController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 - analitica
|--------------------------------------------------------------------------
| Se carga dentro de prefix('v1') + auth:sanctum (ver routes/api.php).
| Nombres de ruta: api.v1.<recurso>.<accion>. Proteger con 'permiso:clave'.
*/
Route::get('analitica/resumen', [AnaliticaController::class, 'resumen'])
    ->middleware('permiso:analitica.ver')
    ->name('api.v1.analitica.resumen');

// Cada grupo de resultados se filtra por permiso dentro del controlador.
Route::get('buscar', BusquedaController::class)
    ->middleware('throttle:60,1')
    ->name('api.v1.buscar.index');

Route::middleware('permiso:cuenta.gestionar')->group(function () {
    Route::get('cuenta', [CuentaController::class, 'show'])->name('api.v1.cuenta.show');
    Route::put('cuenta', [CuentaController::class, 'update'])->name('api.v1.cuenta.update');
    Route::put('cuenta/password', [CuentaController::class, 'actualizarPassword'])->name('api.v1.cuenta.password');
});
