<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Http\Controllers\Controller;
use App\Models\Bitacora;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\Programa;
use App\Models\User;
use Carbon\CarbonPeriod;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Estadisticas del negocio (matriculas, grupos, cupos, usuarios) y de
 * accesos al sitio (bitacora y contador de paginas) para el dashboard.
 */
class AnaliticaController extends Controller
{
    private const DIAS_ACCESOS = 30;

    private const MESES_MATRICULAS = 12;

    /**
     * GET /api/v1/analitica/resumen
     */
    public function resumen(): JsonResponse
    {
        return response()->json([
            'kpis' => $this->kpis(),
            'negocio' => [
                'matriculas_por_estado' => $this->matriculasPorEstado(),
                'matriculas_por_mes' => $this->matriculasPorMes(),
                'inscritos_por_programa' => $this->inscritosPorPrograma(),
                'grupos_por_estado' => $this->gruposPorEstado(),
                'ocupacion_cupos' => $this->ocupacionCupos(),
                'usuarios_por_rol' => $this->usuariosPorRol(),
            ],
            'accesos' => [
                'periodo_dias' => self::DIAS_ACCESOS,
                'por_dia' => $this->accesosPorDia(),
                'paginas_mas_visitadas' => DB::table('contador_paginas')
                    ->orderByDesc('total')
                    ->limit(10)
                    ->get(['ruta', 'total', 'ultima_visita'])
                    ->map(fn (object $fila) => ['ruta' => $fila->ruta, 'total' => (int) $fila->total, 'ultima_visita' => $fila->ultima_visita]),
                'recursos_mas_accedidos' => Bitacora::where('created_at', '>=', now()->subDays(self::DIAS_ACCESOS))
                    ->where('evento', Bitacora::EVENTO_ACCESO)
                    ->select('recurso', DB::raw('count(*) as total'))
                    ->groupBy('recurso')
                    ->orderByDesc('total')
                    ->limit(10)
                    ->get()
                    ->map(fn (Bitacora $fila) => ['recurso' => $fila->recurso, 'total' => (int) $fila->getAttribute('total')]),
            ],
        ]);
    }

    /**
     * @return array{usuarios_activos: int, matriculas_vigentes: int, programas_abiertos: int, grupos_en_marcha: int, visitas_totales: int}
     */
    private function kpis(): array
    {
        return [
            'usuarios_activos' => User::activos()->count(),
            'matriculas_vigentes' => Matricula::vigentes()->count(),
            'programas_abiertos' => Programa::abiertos()->count(),
            'grupos_en_marcha' => Grupo::whereNotIn('estado', EstadoGrupo::cerrados())->count(),
            'visitas_totales' => (int) DB::table('contador_paginas')->sum('total'),
        ];
    }

    /**
     * @return array<int, array{estado: string, etiqueta: string, total: int}>
     */
    private function matriculasPorEstado(): array
    {
        $totales = Matricula::select('estado', DB::raw('count(*) as total'))->groupBy('estado')->pluck('total', 'estado');

        return array_map(fn (EstadoMatricula $estado) => [
            'estado' => $estado->value,
            'etiqueta' => $estado->etiqueta(),
            'total' => (int) ($totales[$estado->value] ?? 0),
        ], EstadoMatricula::cases());
    }

    /**
     * Ultimos 12 meses (incluido el actual), con ceros en los meses sin matriculas.
     *
     * @return array<int, array{mes: string, total: int}>
     */
    private function matriculasPorMes(): array
    {
        $desde = now()->startOfMonth()->subMonths(self::MESES_MATRICULAS - 1);

        $totales = Matricula::where('created_at', '>=', $desde)
            ->select(DB::raw("to_char(created_at, 'YYYY-MM') as mes"), DB::raw('count(*) as total'))
            ->groupBy('mes')
            ->pluck('total', 'mes');

        return collect(CarbonPeriod::create($desde, '1 month', now()->startOfMonth()))
            ->map(fn ($mes) => ['mes' => $mes->format('Y-m'), 'total' => (int) ($totales[$mes->format('Y-m')] ?? 0)])
            ->values()
            ->all();
    }

    /**
     * Estudiantes distintos con matricula no anulada en alguna cohorte del programa.
     *
     * @return Collection<int, array{programa: string, codigo: string, total: int}>
     */
    private function inscritosPorPrograma(): Collection
    {
        return DB::table('matriculas')
            ->join('grupos', 'grupos.id', '=', 'matriculas.grupo_id')
            ->join('cohortes', 'cohortes.id', '=', 'grupos.cohorte_id')
            ->join('programas', 'programas.id', '=', 'cohortes.programa_id')
            ->where('matriculas.estado', '!=', EstadoMatricula::Anulada->value)
            ->groupBy('programas.id', 'programas.nombre', 'programas.codigo')
            ->orderByDesc('total')
            ->limit(8)
            ->get(['programas.nombre', 'programas.codigo', DB::raw('count(distinct matriculas.user_id) as total')])
            ->map(fn (object $fila) => ['programa' => $fila->nombre, 'codigo' => $fila->codigo, 'total' => (int) $fila->total]);
    }

    /**
     * @return array<int, array{estado: string, etiqueta: string, total: int}>
     */
    private function gruposPorEstado(): array
    {
        $totales = Grupo::select('estado', DB::raw('count(*) as total'))->groupBy('estado')->pluck('total', 'estado');

        return array_map(fn (EstadoGrupo $estado) => [
            'estado' => $estado->value,
            'etiqueta' => $estado->etiqueta(),
            'total' => (int) ($totales[$estado->value] ?? 0),
        ], EstadoGrupo::cases());
    }

    /**
     * Grupos que siguen en pie y tienen cupo maximo: inscritos vigentes frente al cupo.
     *
     * @return array{grupos: int, inscritos: int, cupo_total: int, porcentaje: float}
     */
    private function ocupacionCupos(): array
    {
        $grupos = Grupo::whereNotIn('estado', EstadoGrupo::cerrados())
            ->whereNotNull('cupo_maximo')
            ->withCount(['matriculas as inscritos' => fn ($q) => $q->whereIn('estado', EstadoMatricula::vigentes())])
            ->get(['id', 'cupo_maximo']);

        $inscritos = (int) $grupos->sum(fn (Grupo $grupo) => min($grupo->inscritos, $grupo->cupo_maximo));
        $cupoTotal = (int) $grupos->sum('cupo_maximo');

        return [
            'grupos' => $grupos->count(),
            'inscritos' => $inscritos,
            'cupo_total' => $cupoTotal,
            'porcentaje' => $cupoTotal > 0 ? round($inscritos * 100 / $cupoTotal, 1) : 0.0,
        ];
    }

    /**
     * @return Collection<int, array{rol: string, total: int}>
     */
    private function usuariosPorRol(): Collection
    {
        return DB::table('roles')
            ->leftJoin('rol_user', 'rol_user.rol_id', '=', 'roles.id')
            ->leftJoin('users', fn ($join) => $join->on('users.id', '=', 'rol_user.user_id')->where('users.activo', true))
            ->groupBy('roles.id', 'roles.nombre')
            ->orderBy('roles.nombre')
            ->get(['roles.nombre', DB::raw('count(users.id) as total')])
            ->map(fn (object $fila) => ['rol' => $fila->nombre, 'total' => (int) $fila->total]);
    }

    /**
     * Serie diaria de los ultimos 30 dias, con ceros en los dias sin eventos.
     *
     * @return array<int, array{fecha: string, logins_exitosos: int, logins_fallidos: int, accesos: int, accesos_denegados: int}>
     */
    private function accesosPorDia(): array
    {
        $desde = now()->startOfDay()->subDays(self::DIAS_ACCESOS - 1);

        $filas = Bitacora::where('created_at', '>=', $desde)
            ->whereIn('evento', [
                Bitacora::EVENTO_LOGIN_EXITOSO,
                Bitacora::EVENTO_LOGIN_FALLIDO,
                Bitacora::EVENTO_ACCESO,
                Bitacora::EVENTO_ACCESO_DENEGADO,
            ])
            ->select(DB::raw("to_char(created_at, 'YYYY-MM-DD') as dia"), 'evento', DB::raw('count(*) as total'))
            ->groupBy('dia', 'evento')
            ->get()
            ->groupBy('dia');

        return collect(CarbonPeriod::create($desde, now()->startOfDay()))
            ->map(function ($dia) use ($filas) {
                $eventos = ($filas[$dia->format('Y-m-d')] ?? collect())->pluck('total', 'evento');

                return [
                    'fecha' => $dia->format('Y-m-d'),
                    'logins_exitosos' => (int) ($eventos[Bitacora::EVENTO_LOGIN_EXITOSO] ?? 0),
                    'logins_fallidos' => (int) ($eventos[Bitacora::EVENTO_LOGIN_FALLIDO] ?? 0),
                    'accesos' => (int) ($eventos[Bitacora::EVENTO_ACCESO] ?? 0),
                    'accesos_denegados' => (int) ($eventos[Bitacora::EVENTO_ACCESO_DENEGADO] ?? 0),
                ];
            })
            ->values()
            ->all();
    }
}
