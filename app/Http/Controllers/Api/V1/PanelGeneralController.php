<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\EstadoComercial;
use App\Enums\EstadoGrupo;
use App\Http\Controllers\Controller;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\Modulo;
use App\Models\Programa;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * "Panel general" del administrador (dashboard/administrador.blade.php):
 * pendientes, cifras del sitio, grupos en convocatoria y actividad reciente.
 */
class PanelGeneralController extends Controller
{
    /**
     * GET /api/v1/panel-general
     */
    public function __invoke(Request $request): JsonResponse
    {
        // Un grupo vigente esta "por completar" si le falta docente u horario.
        $gruposPorCompletar = fn ($query) => $query
            ->whereNotIn('estado', EstadoGrupo::cerrados())
            ->where(fn ($grupo) => $grupo->whereNull('docente_id')->orWhereDoesntHave('horarios'));

        $estado = fn ($enum) => ['etiqueta' => $enum->etiqueta(), 'color' => $enum->color()];

        return response()->json([
            'hoy' => now()->locale('es')->isoFormat('D [de] MMMM [de] YYYY'),
            'usuario' => $request->user()->name,
            'pendientes' => [
                'programas_en_borrador' => Programa::withCount('modulos')
                    ->where('estado_comercial', EstadoComercial::Borrador)
                    ->orderBy('codigo')
                    ->limit(5)
                    ->get()
                    ->map(fn (Programa $programa) => [
                        'id' => $programa->id,
                        'nombre' => $programa->nombre,
                        'faltan' => max(0, $programa->cantidad_modulos - $programa->modulos_count),
                    ])->values(),
                'programas_sin_cohorte' => Programa::abiertos()
                    ->doesntHave('cohortes')
                    ->orderBy('codigo')
                    ->limit(5)
                    ->get()
                    ->map(fn (Programa $programa) => ['id' => $programa->id, 'nombre' => $programa->nombre])
                    ->values(),
                'cohortes_por_completar' => Cohorte::vigentes()
                    ->whereHas('grupos', $gruposPorCompletar)
                    ->withCount(['grupos as grupos_por_completar_count' => $gruposPorCompletar])
                    ->orderBy('fecha_inicio')
                    ->limit(5)
                    ->get()
                    ->map(fn (Cohorte $cohorte) => [
                        'id' => $cohorte->id,
                        'nombre' => $cohorte->nombre,
                        'grupos_por_completar' => $cohorte->grupos_por_completar_count,
                    ])->values(),
            ],
            'cifras' => [
                'usuarios' => User::activos()->count(),
                'docentes' => User::activos()->conRol(User::ROL_DOCENTE)->count(),
                'estudiantes' => User::activos()->conRol(User::ROL_ESTUDIANTE)->count(),
                'programas' => Programa::count(),
                'programas_abiertos' => Programa::abiertos()->count(),
                'modulos' => Modulo::count(),
                'modulos_abiertos' => Modulo::abiertos()->count(),
                'cohortes' => Cohorte::count(),
                'matriculas_vigentes' => Matricula::vigentes()->count(),
            ],
            'grupos_por_estado' => Grupo::selectRaw('estado, count(*) as total')
                ->groupBy('estado')
                ->pluck('total', 'estado')
                ->map(fn ($total, string $valor) => [...$estado(EstadoGrupo::from($valor)), 'total' => (int) $total])
                ->values(),
            // Grupos en convocatoria: cuanto les falta para poder habilitarse.
            'grupos_en_convocatoria' => Grupo::with(['modulo', 'docente'])
                ->where('estado', EstadoGrupo::EnConvocatoria)
                ->orderBy('fecha_inicio')
                ->get()
                ->map(fn (Grupo $grupo) => [
                    'id' => $grupo->id,
                    'nombre' => $grupo->nombre_completo,
                    'docente' => $grupo->docente?->nombre_completo,
                    'fechas' => $grupo->fecha_inicio?->format('d/m/y').' - '.$grupo->fecha_fin?->format('d/m/y'),
                    'cupo' => $grupo->indicadorCupo(),
                    'alcanzo_cupo_minimo' => $grupo->alcanzoCupoMinimo(),
                    'listo_para_habilitar' => $grupo->puedeSerHabilitado(),
                    'faltantes' => implode('; ', $grupo->faltantesParaHabilitar()),
                ])->values(),
            'cohortes_vigentes' => Cohorte::with('programa')
                ->vigentes()
                ->withCount('grupos')
                ->orderBy('fecha_inicio')
                ->limit(6)
                ->get()
                ->map(fn (Cohorte $cohorte) => [
                    'id' => $cohorte->id,
                    'nombre' => $cohorte->nombre,
                    'programa' => $cohorte->programa->nombre,
                    'fecha_inicio' => $cohorte->fecha_inicio?->format('d/m/Y'),
                    'grupos' => $cohorte->grupos_count,
                    'estado' => $estado($cohorte->estado),
                ])->values(),
            // Como la "actividad reciente" de Moodle.
            'ultimas_matriculas' => Matricula::with(['estudiante', 'grupo.modulo'])
                ->latest()
                ->limit(6)
                ->get()
                ->map(fn (Matricula $matricula) => [
                    'id' => $matricula->id,
                    'iniciales' => mb_strtoupper(mb_substr($matricula->estudiante->name, 0, 1).mb_substr($matricula->estudiante->apellidos ?? '', 0, 1)),
                    'estudiante' => $matricula->estudiante->nombre_completo,
                    'modulo' => $matricula->grupo->modulo->nombre,
                    'hace' => $matricula->created_at?->locale('es')->diffForHumans(),
                    'origen' => $matricula->origen->etiqueta(),
                ])->values(),
        ]);
    }
}
