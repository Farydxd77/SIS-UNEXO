<?php

use App\Http\Controllers\Api\V1\AsignacionCohorteController;
use App\Http\Controllers\Api\V1\CohorteController;
use App\Http\Controllers\Api\V1\GrupoPlanificacionController;
use App\Http\Controllers\Api\V1\PlanificacionController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 - cohortes
|--------------------------------------------------------------------------
| Se carga dentro de prefix('v1') + auth:sanctum (ver routes/api.php).
| Nombres de ruta: api.v1.<recurso>.<accion>. Proteger con 'permiso:clave'.
|
| Planificacion operativa: cohortes, grupos, horarios y asignacion.
| GET grupos/{grupo} (detalle) y sus notas son de la feature academico.
*/
Route::middleware('permiso:cohortes.gestionar')->group(function () {
    Route::get('planificacion/opciones', [PlanificacionController::class, 'opciones'])->name('api.v1.planificacion.opciones');

    Route::get('cohortes', [CohorteController::class, 'index'])->name('api.v1.cohortes.index');
    Route::post('cohortes', [CohorteController::class, 'store'])->name('api.v1.cohortes.store');
    Route::get('cohortes/{cohorte}', [CohorteController::class, 'show'])->name('api.v1.cohortes.show');
    Route::put('cohortes/{cohorte}', [CohorteController::class, 'update'])->name('api.v1.cohortes.update');
    Route::delete('cohortes/{cohorte}', [CohorteController::class, 'destroy'])->name('api.v1.cohortes.destroy');
    Route::patch('cohortes/{cohorte}/estado', [CohorteController::class, 'cambiarEstado'])->name('api.v1.cohortes.estado');
    Route::get('cohortes/{cohorte}/asignacion', [AsignacionCohorteController::class, 'show'])->name('api.v1.cohortes.asignacion');
    Route::put('cohortes/{cohorte}/asignacion', [AsignacionCohorteController::class, 'update'])->name('api.v1.cohortes.asignacion.guardar');

    Route::get('grupos', [GrupoPlanificacionController::class, 'index'])->name('api.v1.grupos.index');
    Route::post('grupos', [GrupoPlanificacionController::class, 'store'])->name('api.v1.grupos.store');
    Route::get('grupos/{grupo}/edicion', [GrupoPlanificacionController::class, 'edicion'])->name('api.v1.grupos.edicion');
    Route::put('grupos/{grupo}', [GrupoPlanificacionController::class, 'update'])->name('api.v1.grupos.update');
    Route::delete('grupos/{grupo}', [GrupoPlanificacionController::class, 'destroy'])->name('api.v1.grupos.destroy');
    Route::patch('grupos/{grupo}/estado', [GrupoPlanificacionController::class, 'cambiarEstado'])->name('api.v1.grupos.estado');
});
