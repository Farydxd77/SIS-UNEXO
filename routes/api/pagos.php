<?php

use App\Http\Controllers\Api\V1\AdministrarPagosController;
use App\Http\Controllers\Api\V1\InscripcionEnLineaController;
use App\Http\Controllers\Api\V1\MetodoPagoController;
use App\Http\Controllers\Api\V1\PagoController;
use App\Http\Controllers\Api\V1\PlanPagoController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 - pagos
|--------------------------------------------------------------------------
| Se carga dentro de prefix('v1') + auth:sanctum (ver routes/api.php).
| Nombres de ruta: api.v1.<recurso>.<accion>. Proteger con 'permiso:clave'.
*/

/*
| Estudiante: sus metodos de pago, pagos y planes (nunca los de otro).
*/
Route::middleware('permiso:pagos.propios')->prefix('pagos')->group(function () {
    Route::get('metodos', [MetodoPagoController::class, 'index'])->name('api.v1.metodos-pago.index');
    Route::post('metodos', [MetodoPagoController::class, 'store'])
        ->middleware('throttle:20,1')
        ->name('api.v1.metodos-pago.store');
    Route::patch('metodos/{metodo}/predeterminado', [MetodoPagoController::class, 'predeterminado'])
        ->whereNumber('metodo')
        ->name('api.v1.metodos-pago.predeterminado');
    Route::delete('metodos/{metodo}', [MetodoPagoController::class, 'destroy'])
        ->whereNumber('metodo')
        ->name('api.v1.metodos-pago.destroy');

    Route::get('mis-pagos', [PagoController::class, 'index'])->name('api.v1.pagos.mios');
    Route::get('resumen', [PagoController::class, 'resumen'])->name('api.v1.pagos.resumen');
    Route::get('matriculas-por-pagar', [PagoController::class, 'matriculasPorPagar'])->name('api.v1.pagos.matriculas-por-pagar');
    Route::post('/', [PagoController::class, 'store'])
        ->middleware('throttle:30,1')
        ->name('api.v1.pagos.store');

    Route::get('mis-planes', [PlanPagoController::class, 'index'])->name('api.v1.planes-pago.mios');
    Route::post('cuotas/{cuota}/pagar', [PlanPagoController::class, 'pagarCuota'])
        ->whereNumber('cuota')
        ->middleware('throttle:30,1')
        ->name('api.v1.cuotas.pagar');
});

/*
| Estudiante: inscripcion en linea desde la oferta, pagando con Stripe
| (modo de prueba) o con la pasarela simulada si Stripe no esta configurado.
*/
Route::middleware('permiso:pagos.propios')->prefix('inscripcion-en-linea')->group(function () {
    Route::get('configuracion', [InscripcionEnLineaController::class, 'configuracion'])->name('api.v1.inscripcion-en-linea.configuracion');
    Route::post('/', [InscripcionEnLineaController::class, 'iniciar'])
        ->middleware('throttle:20,1')
        ->name('api.v1.inscripcion-en-linea.iniciar');
    Route::post('confirmar', [InscripcionEnLineaController::class, 'confirmar'])
        ->middleware('throttle:30,1')
        ->name('api.v1.inscripcion-en-linea.confirmar');
});

/*
| Administrador: todas las transacciones, planes y estadisticas.
*/
Route::middleware('permiso:pagos.gestionar')->prefix('pagos')->group(function () {
    Route::get('transacciones', [AdministrarPagosController::class, 'transacciones'])->name('api.v1.pagos.index');
    Route::get('estadisticas', [AdministrarPagosController::class, 'estadisticas'])->name('api.v1.pagos.estadisticas');
    Route::get('estudiantes', [AdministrarPagosController::class, 'estudiantes'])->name('api.v1.pagos.estudiantes');
    Route::get('planes', [AdministrarPagosController::class, 'planes'])->name('api.v1.planes-pago.index');
    Route::post('planes', [AdministrarPagosController::class, 'crearPlan'])->name('api.v1.planes-pago.store');
    Route::patch('planes/{plan}/cancelar', [AdministrarPagosController::class, 'cancelarPlan'])
        ->whereNumber('plan')
        ->name('api.v1.planes-pago.cancelar');
});
