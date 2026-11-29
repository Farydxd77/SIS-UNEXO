<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Grupo;
use App\Models\Modulo;
use App\Models\Programa;
use Illuminate\Http\JsonResponse;

/**
 * Oferta academica (API) en modo lectura para cualquier usuario con sesion:
 * solo lo abierto (seccion 4 de la spec, "Estudiante: solo ver lo abierto").
 */
class OfertaController extends Controller
{
    /**
     * GET /api/v1/oferta
     */
    public function index(): JsonResponse
    {
        $programas = Programa::abiertos()
            ->with([
                'modulos',
                // La proxima edicion que aun admite interesados.
                'cohortes' => fn ($q) => $q->enOferta()->orderBy('fecha_inicio'),
            ])
            ->orderBy('nombre')
            ->get();

        $modulos = Modulo::abiertos()
            ->where('se_oferta_por_separado', true)
            ->with(['grupos' => fn ($q) => $q->admiteInscripciones()->with('horarios')->orderBy('fecha_inicio')])
            ->orderBy('nombre')
            ->get();

        return response()->json([
            'programas' => $programas->map(fn (Programa $programa) => [
                'id' => $programa->id,
                'codigo' => $programa->codigo,
                'nombre' => $programa->nombre,
                'descripcion' => $programa->descripcion,
                'precio_contado' => (float) $programa->precio_contado,
                'horas' => (int) $programa->modulos->sum('horas'),
                'modulos' => $programa->modulos->map(fn (Modulo $modulo) => [
                    'nombre' => $modulo->nombre,
                    'horas' => $modulo->horas,
                ])->values(),
                'proxima_cohorte' => $programa->cohortes->first()?->fecha_inicio?->toDateString(),
                // Para "Inscribirme y pagar" desde la oferta.
                'cohortes' => $programa->cohortes->map(fn ($cohorte) => [
                    'id' => $cohorte->id,
                    'nombre' => $cohorte->nombre,
                    'fecha_inicio' => $cohorte->fecha_inicio?->toDateString(),
                ])->values(),
            ])->values(),
            'modulos' => $modulos->map(fn (Modulo $modulo) => [
                'id' => $modulo->id,
                'codigo' => $modulo->codigo,
                'nombre' => $modulo->nombre,
                'horas' => $modulo->horas,
                'requisitos' => $modulo->requisitos,
                'precio' => (float) $modulo->precio,
                'grupos' => $modulo->grupos->map(fn (Grupo $grupo) => [
                    'id' => $grupo->id,
                    'fecha_inicio' => $grupo->fecha_inicio?->toDateString(),
                    'horario' => $grupo->resumenHorario(),
                ])->values(),
            ])->values(),
        ]);
    }
}
