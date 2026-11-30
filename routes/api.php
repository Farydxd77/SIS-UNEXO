<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BitacoraController;
use App\Http\Controllers\Api\V1\CatalogoController;
use App\Http\Controllers\Api\V1\MatriculaController;
use App\Http\Controllers\Api\V1\MenuController;
use App\Http\Controllers\Api\V1\PasswordOlvidadoApiController;
use App\Http\Controllers\Api\V1\VisitaController;
use App\Http\Middleware\AccesoApiCrm;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API REST v1 (capa de logica de negocio)
|--------------------------------------------------------------------------
| Llevan el prefijo /api automaticamente y son stateless (token Sanctum).
| Cada feature tiene su archivo en routes/api/: todas sus rutas quedan
| dentro de prefix('v1') + auth:sanctum, y se protegen con 'permiso:clave'
| segun la matriz de acceso de config/acceso.php.
*/
Route::prefix('v1')->group(function () {
    /*
    |----------------------------------------------------------------------
    | Publico
    |----------------------------------------------------------------------
    */
    Route::post('auth/login', [AuthController::class, 'login'])
        ->middleware('throttle:10,1')
        ->name('api.v1.auth.login');

    // "¿Olvidaste tu contraseña?": enlace por correo y restablecimiento.
    Route::post('auth/password/olvidada', [PasswordOlvidadoApiController::class, 'solicitar'])
        ->middleware('throttle:6,1')
        ->name('api.v1.auth.password.solicitar');
    Route::post('auth/password/restablecer', [PasswordOlvidadoApiController::class, 'restablecer'])
        ->middleware('throttle:6,1')
        ->name('api.v1.auth.password.restablecer');

    // Contador del footer: tambien cuenta la pantalla de login.
    Route::post('visitas', [VisitaController::class, 'store'])
        ->middleware('throttle:120,1')
        ->name('api.v1.visitas.store');

    /*
    |----------------------------------------------------------------------
    | Integracion con el CRM
    |----------------------------------------------------------------------
    | Por ahora abierta (CRM_API_REQUIERE_TOKEN=false en el .env). Con la
    | variable en true exige el token Bearer de "php artisan crm:token".
    */
    Route::get('catalogo', [CatalogoController::class, 'index'])
        ->middleware(AccesoApiCrm::class.':catalogo:leer')
        ->name('api.v1.catalogo.index');

    Route::post('matriculas', [MatriculaController::class, 'store'])
        ->middleware(AccesoApiCrm::class.':matriculas:crear')
        ->name('api.v1.matriculas.store');

    /*
    |----------------------------------------------------------------------
    | Con sesion (token Sanctum)
    |----------------------------------------------------------------------
    */
    // Pagina principal publica.
    require __DIR__.'/api/publico.php';

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('auth/yo', [AuthController::class, 'yo'])->name('api.v1.auth.yo');
        Route::post('auth/logout', [AuthController::class, 'logout'])->name('api.v1.auth.logout');

        // Menu dinamico desde la base segun los permisos del rol.
        Route::get('menu', MenuController::class)->name('api.v1.menu');

        Route::middleware('permiso:bitacora.ver')->group(function () {
            Route::get('bitacora', [BitacoraController::class, 'index'])->name('api.v1.bitacora.index');
            Route::get('bitacora/resumen', [BitacoraController::class, 'resumen'])->name('api.v1.bitacora.resumen');
        });

        foreach (['usuarios', 'catalogo', 'cohortes', 'academico', 'pagos', 'analitica', 'reportes', 'inicio'] as $feature) {
            require __DIR__."/api/{$feature}.php";
        }
    });
});
