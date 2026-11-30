<?php

use App\Http\Controllers\Api\V1\ReporteController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 - reportes (CU09)
|--------------------------------------------------------------------------
| Se carga dentro de prefix('v1') + auth:sanctum (ver routes/api.php).
| Nombres de ruta: api.v1.<recurso>.<accion>. Proteger con 'permiso:clave'.
| Con ?formato=csv cada reporte se descarga para Excel.
*/
Route::middleware('permiso:analitica.ver')->prefix('reportes')->group(function () {
    Route::get('opciones', [ReporteController::class, 'opciones'])->name('api.v1.reportes.opciones');
    Route::get('matriculas', [ReporteController::class, 'matriculas'])->name('api.v1.reportes.matriculas');
    Route::get('pagos', [ReporteController::class, 'pagos'])->name('api.v1.reportes.pagos');
    Route::get('grupos', [ReporteController::class, 'grupos'])->name('api.v1.reportes.grupos');
});
