<?php

use App\Http\Controllers\Api\V1\ModuloController;
use App\Http\Controllers\Api\V1\ProgramaController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 - catalogo
|--------------------------------------------------------------------------
| Se carga dentro de prefix('v1') + auth:sanctum (ver routes/api.php).
| Nombres de ruta: api.v1.<recurso>.<accion>. Proteger con 'permiso:clave'.
| GET /catalogo es del CRM: aqui se usan /programas y /modulos.
*/
Route::middleware('permiso:catalogo.gestionar')->group(function () {
    Route::get('programas', [ProgramaController::class, 'index'])->name('api.v1.programas.index');
    Route::post('programas', [ProgramaController::class, 'store'])->name('api.v1.programas.store');
    Route::get('programas/{programa}', [ProgramaController::class, 'show'])->whereNumber('programa')->name('api.v1.programas.show');
    Route::put('programas/{programa}', [ProgramaController::class, 'update'])->whereNumber('programa')->name('api.v1.programas.update');
    Route::put('programas/{programa}/modulos', [ProgramaController::class, 'estructura'])->whereNumber('programa')->name('api.v1.programas.estructura');
    Route::patch('programas/{programa}/estado', [ProgramaController::class, 'cambiarEstado'])->whereNumber('programa')->name('api.v1.programas.estado');

    Route::get('modulos', [ModuloController::class, 'index'])->name('api.v1.modulos.index');
    Route::get('modulos/opciones', [ModuloController::class, 'opciones'])->name('api.v1.modulos.opciones');
    Route::post('modulos', [ModuloController::class, 'store'])->name('api.v1.modulos.store');
    Route::get('modulos/{modulo}', [ModuloController::class, 'show'])->whereNumber('modulo')->name('api.v1.modulos.show');
    Route::put('modulos/{modulo}', [ModuloController::class, 'update'])->whereNumber('modulo')->name('api.v1.modulos.update');
    Route::patch('modulos/{modulo}/estado', [ModuloController::class, 'cambiarEstado'])->whereNumber('modulo')->name('api.v1.modulos.estado');
});
