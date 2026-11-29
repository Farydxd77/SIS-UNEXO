<?php

use App\Http\Controllers\Api\V1\RolController;
use App\Http\Controllers\Api\V1\UsuarioController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 - usuarios
|--------------------------------------------------------------------------
| Se carga dentro de prefix('v1') + auth:sanctum (ver routes/api.php).
| Nombres de ruta: api.v1.<recurso>.<accion>. Proteger con 'permiso:clave'.
*/

// Lista corta de roles para selects: la usan ambas pantallas.
Route::get('roles/opciones', [RolController::class, 'opciones'])
    ->middleware('permiso:usuarios.gestionar,roles.gestionar')
    ->name('api.v1.roles.opciones');

Route::middleware('permiso:usuarios.gestionar')->group(function () {
    Route::get('usuarios', [UsuarioController::class, 'index'])->name('api.v1.usuarios.index');
    Route::post('usuarios', [UsuarioController::class, 'store'])->name('api.v1.usuarios.store');
    Route::get('usuarios/{usuario}', [UsuarioController::class, 'show'])->whereNumber('usuario')->name('api.v1.usuarios.show');
    Route::put('usuarios/{usuario}', [UsuarioController::class, 'update'])->whereNumber('usuario')->name('api.v1.usuarios.update');
    Route::post('usuarios/{usuario}/activar', [UsuarioController::class, 'activar'])->whereNumber('usuario')->name('api.v1.usuarios.activar');
    Route::post('usuarios/{usuario}/desactivar', [UsuarioController::class, 'desactivar'])->whereNumber('usuario')->name('api.v1.usuarios.desactivar');
    Route::post('usuarios/{usuario}/restablecer-password', [UsuarioController::class, 'restablecerPassword'])
        ->whereNumber('usuario')
        ->name('api.v1.usuarios.restablecer-password');
});

Route::middleware('permiso:roles.gestionar')->group(function () {
    Route::get('roles/matriz', [RolController::class, 'matriz'])->name('api.v1.roles.matriz');
    Route::get('roles', [RolController::class, 'index'])->name('api.v1.roles.index');
    Route::post('roles', [RolController::class, 'store'])->name('api.v1.roles.store');
    Route::get('roles/{rol}', [RolController::class, 'show'])->whereNumber('rol')->name('api.v1.roles.show');
    Route::put('roles/{rol}', [RolController::class, 'update'])->whereNumber('rol')->name('api.v1.roles.update');
    Route::delete('roles/{rol}', [RolController::class, 'destroy'])->whereNumber('rol')->name('api.v1.roles.destroy');
    Route::put('roles/{rol}/permisos', [RolController::class, 'sincronizarPermisos'])->whereNumber('rol')->name('api.v1.roles.permisos');
});
