<?php

use App\Http\Controllers\Api\V1\GestionMatriculaController;
use App\Http\Controllers\Api\V1\MisCursosController;
use App\Http\Controllers\Api\V1\NotaController;
use App\Http\Controllers\Api\V1\OfertaController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 - academico
|--------------------------------------------------------------------------
| Se carga dentro de prefix('v1') + auth:sanctum (ver routes/api.php).
| Nombres de ruta: api.v1.<recurso>.<accion>. Proteger con 'permiso:clave'.
*/

// Gestion de matriculas (solo administrador). POST /matriculas es del CRM.
Route::middleware('permiso:matriculas.gestionar')->group(function () {
    Route::get('matriculas', [GestionMatriculaController::class, 'index'])->name('api.v1.matriculas.index');
    Route::get('matriculas/opciones', [GestionMatriculaController::class, 'opciones'])->name('api.v1.matriculas.opciones');
    Route::get('matriculas/estudiantes', [GestionMatriculaController::class, 'estudiantes'])->name('api.v1.matriculas.estudiantes');
    Route::get('matriculas/persona', [GestionMatriculaController::class, 'persona'])->name('api.v1.matriculas.persona');
    Route::patch('matriculas/{matricula}/activar', [GestionMatriculaController::class, 'activar'])->name('api.v1.matriculas.activar');
    Route::patch('matriculas/{matricula}/anular', [GestionMatriculaController::class, 'anular'])->name('api.v1.matriculas.anular');
    Route::patch('matriculas/{matricula}/retirar', [GestionMatriculaController::class, 'retirar'])->name('api.v1.matriculas.retirar');
    Route::get('matriculas/{matricula}/alternativas', [GestionMatriculaController::class, 'alternativas'])->name('api.v1.matriculas.alternativas');
    Route::post('matriculas/{matricula}/reubicar', [GestionMatriculaController::class, 'reubicar'])->name('api.v1.matriculas.reubicar');
    Route::post('inscripciones', [GestionMatriculaController::class, 'store'])->name('api.v1.inscripciones.store');
});

// Mis cursos y detalle de grupo (GrupoPolicy decide quien ve cada grupo).
Route::middleware('permiso:cursos.ver')->group(function () {
    Route::get('cursos', [MisCursosController::class, 'index'])->name('api.v1.cursos.index');
    Route::get('cursos/{grupo}', [MisCursosController::class, 'show'])->name('api.v1.cursos.show');
});

// Planilla de notas (RN 4.10: el docente del grupo; el admin corrige).
Route::middleware('permiso:notas.registrar')->group(function () {
    Route::get('cursos/{grupo}/notas', [NotaController::class, 'index'])->name('api.v1.notas.index');
    Route::put('cursos/{grupo}/notas', [NotaController::class, 'update'])->name('api.v1.notas.update');
});

// Oferta academica en modo lectura (solo lo abierto).
Route::get('oferta', [OfertaController::class, 'index'])
    ->middleware('permiso:oferta.ver')
    ->name('api.v1.oferta.index');
