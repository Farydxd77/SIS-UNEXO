<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\DiaSemana;
use App\Enums\EstadoCohorte;
use App\Enums\EstadoComercial;
use App\Enums\EstadoGrupo;
use App\Http\Controllers\Controller;
use App\Models\Cohorte;
use App\Models\Modulo;
use App\Models\Programa;
use App\Models\User;
use Illuminate\Http\JsonResponse;

/**
 * Opciones para los selects de la planificacion operativa.
 */
class PlanificacionController extends Controller
{
    /**
     * GET /api/v1/planificacion/opciones
     */
    public function opciones(): JsonResponse
    {
        return response()->json([
            // Programas de los que se puede abrir una cohorte (no en borrador).
            'programas' => Programa::withCount('modulos')
                ->where('estado_comercial', '!=', EstadoComercial::Borrador)
                ->orderBy('codigo')
                ->get()
                ->map(fn (Programa $programa) => [
                    'id' => $programa->id,
                    'codigo' => $programa->codigo,
                    'nombre' => $programa->nombre,
                    'modulos_count' => $programa->modulos_count,
                ]),
            // Para filtrar el listado de cohortes (incluye los programas en borrador).
            'todos_los_programas' => Programa::orderBy('codigo')->get(['id', 'codigo', 'nombre']),
            // RN 3.2: solo modulos que no esten en borrador admiten grupos nuevos.
            'modulos' => Modulo::disponiblesParaGrupo()->orderBy('nombre')->get(['id', 'codigo', 'nombre']),
            // Para filtrar el listado de grupos (incluye los de cualquier estado).
            'todos_los_modulos' => Modulo::orderBy('nombre')->get(['id', 'codigo', 'nombre']),
            'cohortes' => Cohorte::vigentes()->orderByDesc('fecha_inicio')->get(['id', 'nombre']),
            // RN 3.3: docentes con rol docente y activos.
            'docentes' => User::activos()->conRol(User::ROL_DOCENTE)->orderBy('name')->get()
                ->map(fn (User $docente) => ['id' => $docente->id, 'nombre_completo' => $docente->nombre_completo]),
            // Para filtrar el listado de grupos (incluye docentes inactivos).
            'todos_los_docentes' => User::conRol(User::ROL_DOCENTE)->orderBy('name')->get()
                ->map(fn (User $docente) => ['id' => $docente->id, 'nombre_completo' => $docente->nombre_completo]),
            'dias' => array_map(fn (DiaSemana $dia) => ['valor' => $dia->value, 'etiqueta' => $dia->etiqueta()], DiaSemana::cases()),
            'estados_grupo' => array_map(fn (EstadoGrupo $e) => ['valor' => $e->value, 'etiqueta' => $e->etiqueta()], EstadoGrupo::cases()),
            'estados_cohorte' => array_map(fn (EstadoCohorte $e) => ['valor' => $e->value, 'etiqueta' => $e->etiqueta(), 'historico' => $e->esHistorico()], EstadoCohorte::cases()),
        ]);
    }
}
