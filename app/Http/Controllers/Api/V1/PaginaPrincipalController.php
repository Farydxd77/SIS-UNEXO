<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\EstadoCohorte;
use App\Http\Controllers\Controller;
use App\Models\Cohorte;
use App\Models\Programa;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

/**
 * Pagina principal publica (inicio.blade.php): lo primero que ve cualquier
 * visitante, con sesion o sin ella. Solo expone datos de la oferta abierta.
 */
class PaginaPrincipalController extends Controller
{
    /**
     * GET /api/v1/publico/inicio
     */
    public function __invoke(): JsonResponse
    {
        $programas = Programa::abiertos()->withCount('modulos')->orderBy('nombre')->get();

        // Proximas ediciones: las que aun admiten interesados.
        $proximasCohortes = Cohorte::with('programa')
            ->whereIn('estado', [EstadoCohorte::Planificado, EstadoCohorte::EnConvocatoria])
            ->whereHas('programa', fn ($q) => $q->abiertos())
            ->orderBy('fecha_inicio')
            ->limit(6)
            ->get();

        return response()->json([
            'programas' => $programas->map(fn (Programa $programa) => [
                'id' => $programa->id,
                'codigo' => $programa->codigo,
                'nombre' => $programa->nombre,
                'descripcion' => Str::limit((string) $programa->descripcion, 140),
                'modulos_count' => $programa->modulos_count,
                'precio' => number_format((float) $programa->precio_contado, 2),
            ])->values(),
            'proximas_cohortes' => $proximasCohortes->map(fn (Cohorte $cohorte) => [
                'id' => $cohorte->id,
                'nombre' => $cohorte->nombre,
                'programa' => $cohorte->programa->nombre,
                'fecha_inicio' => $cohorte->fecha_inicio?->format('d/m/Y'),
                'estado' => ['etiqueta' => $cohorte->estado->etiqueta(), 'color' => $cohorte->estado->color()],
            ])->values(),
        ]);
    }
}
