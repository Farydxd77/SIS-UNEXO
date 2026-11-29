<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\EstadoCohorte;
use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Enums\ResultadoMatricula;
use App\Http\Controllers\Controller;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Horario;
use App\Models\Matricula;
use App\Models\User;
use Carbon\CarbonInterface;
use Carbon\CarbonPeriod;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * "Area personal": los cursos propios del usuario segun su rol
 * (dashboard/{docente,estudiante,sin-rol}.blade.php). El docente ve sus
 * grupos; el estudiante (y el admin) su avance; sin rol, solo un aviso.
 */
class AreaPersonalController extends Controller
{
    /**
     * GET /api/v1/area-personal
     */
    public function __invoke(Request $request): JsonResponse
    {
        $usuario = $request->user();

        if ($usuario->rol_id === null) {
            return response()->json(['vista' => 'sin-rol']);
        }

        return response()->json($usuario->esDocente() ? $this->docente($usuario) : $this->estudiante($usuario));
    }

    /**
     * @return array<string, mixed>
     */
    private function docente(User $usuario): array
    {
        // Primero lo que dicta ahora o esta por empezar; lo ya cerrado, aparte.
        [$anteriores, $actuales] = Grupo::with(['modulo', 'cohorte', 'horarios'])
            ->delDocente($usuario->id)
            ->orderBy('fecha_inicio')
            ->get()
            ->partition(fn (Grupo $grupo) => in_array($grupo->estado, EstadoGrupo::cerrados(), true));

        $porCalificar = Grupo::with('modulo')
            ->delDocente($usuario->id)
            ->whereIn('estado', [EstadoGrupo::EnCurso->value, EstadoGrupo::Finalizado->value])
            ->withCount(['matriculas as pendientes_count' => fn ($q) => $q->where('estado', EstadoMatricula::Activa)])
            ->get()
            ->filter(fn (Grupo $g) => $g->pendientes_count > 0);

        $tarjeta = fn (Grupo $grupo) => [
            'id' => $grupo->id,
            'nombre' => $grupo->nombre_completo,
            'estado' => $this->estado($grupo->estado),
            'en_curso' => $grupo->estado === EstadoGrupo::EnCurso,
            'modulo' => $grupo->modulo->nombre,
            'horas' => $grupo->modulo->horas,
            'cohorte' => $grupo->cohorte?->nombre,
            'fechas' => $grupo->fecha_inicio?->format('d/m/Y').' al '.$grupo->fecha_fin?->format('d/m/Y'),
            'horario' => $grupo->resumenHorario(),
            'inscritos' => $grupo->indicadorCupo(),
            // RN 3.9: el docente del grupo si puede ver el enlace.
            'enlace_meet' => $grupo->puedeVerEnlaceMeet($usuario) && $grupo->enlace_meet && ! in_array($grupo->estado, EstadoGrupo::cerrados(), true)
                ? $grupo->enlace_meet
                : null,
            'admite_notas' => NotaController::admiteNotas($grupo),
        ];

        return [
            'vista' => 'docente',
            'por_calificar' => $porCalificar->map(fn (Grupo $grupo) => [
                'id' => $grupo->id,
                'nombre' => $grupo->nombre_completo,
                'pendientes' => $grupo->pendientes_count,
            ])->values(),
            'grupos_actuales' => $actuales
                ->sortBy(fn (Grupo $grupo) => $grupo->estado === EstadoGrupo::EnCurso ? 0 : 1)
                ->map($tarjeta)
                ->values(),
            'grupos_anteriores' => $anteriores->sortByDesc('fecha_inicio')->map($tarjeta)->values(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function estudiante(User $usuario): array
    {
        $matriculas = Matricula::with(['grupo.modulo', 'grupo.docente', 'grupo.horarios'])
            ->delEstudiante($usuario->id)
            ->latest()
            ->get();

        $gruposDelAlumno = $matriculas->pluck('grupo_id');

        // Solo las cohortes en las que entro como programa completo; los
        // grupos de cohorte que tomo por separado son modulos sueltos.
        $cohortes = Cohorte::with([
            'programa',
            'grupos' => fn ($q) => $q->with(['modulo', 'horarios'])->orderBy('fecha_inicio')->orderBy('id'),
        ])
            ->whereIn('id', $matriculas->pluck('grupo.cohorte_id')->filter()->unique())
            ->orderBy('fecha_inicio')
            ->get()
            ->filter(fn (Cohorte $c) => $c->esProgramaCompletoDe($gruposDelAlumno));

        $sueltas = $matriculas->reject(fn (Matricula $m) => $cohortes->contains('id', $m->grupo->cohorte_id));

        // Actuales: la que empezo antes primero. Anteriores: la mas reciente primero.
        [$cohortesActuales, $cohortesAnteriores] = $cohortes->partition(fn (Cohorte $c) => ! $c->estado->esHistorico());

        // Si se reinscribio en un grupo, manda la matricula no anulada.
        $matriculaPorGrupo = $matriculas
            ->sortBy(fn (Matricula $m) => $m->estado === EstadoMatricula::Anulada ? 0 : 1)
            ->keyBy('grupo_id');

        $enCurso = $matriculas->filter(fn (Matricula $m) => $m->esVigente());
        $idsProgramas = $cohortes->pluck('id');
        $hoy = now()->startOfDay();

        $proximasClases = $this->sesiones($enCurso, $hoy, $hoy->copy()->addDays(13))->take(8);
        $diasConClase = $this->sesiones($enCurso, $hoy->copy()->startOfMonth(), $hoy->copy()->endOfMonth())
            ->map(fn (array $s) => $s['fecha']->day)
            ->unique()
            ->values();

        return [
            'vista' => 'estudiante',
            'total_matriculas' => $matriculas->count(),
            'aprobadas' => $matriculas->filter(fn (Matricula $m) => $m->resultado === ResultadoMatricula::Aprobado)->count(),
            'en_curso_total' => $enCurso->count(),
            // Como "Cursos accedidos recientemente" de Moodle.
            'en_curso' => $enCurso->take(6)->map(function (Matricula $matricula) use ($idsProgramas) {
                $grupo = $matricula->grupo;
                $dias = max(1, $grupo->fecha_inicio->diffInDays($grupo->fecha_fin));

                return [
                    'grupo_id' => $grupo->id,
                    'modulo_id' => $grupo->modulo_id,
                    'categoria' => $idsProgramas->contains($grupo->cohorte_id) ? 'Programa completo' : 'Módulo suelto',
                    'nombre' => $grupo->modulo->nombre,
                    'docente' => $grupo->docente?->nombre_completo,
                    'progreso' => (int) round(min(100, max(0, $grupo->fecha_inicio->diffInDays(now(), false) * 100 / $dias))),
                    'enlace_meet' => $this->enlaceMeet($matricula),
                ];
            })->values(),
            // Bloque "Linea de tiempo" de Moodle: las proximas clases en vivo.
            'proximas_clases_total' => $proximasClases->count(),
            'linea_tiempo' => $proximasClases
                ->groupBy(fn (array $s) => $s['fecha']->toDateString())
                ->map(fn (Collection $sesiones, string $dia) => [
                    'dia' => Carbon::parse($dia)->locale('es')->translatedFormat('l, j \\d\\e F'),
                    'sesiones' => $sesiones->map(fn (array $s) => [
                        'hora' => $s['horario']->horaInicioCorta().' - '.$s['horario']->horaFinCorta(),
                        'modulo' => $s['matricula']->grupo->modulo->nombre,
                        'enlace_meet' => $this->enlaceMeet($s['matricula']),
                    ])->values(),
                ])->values(),
            'cohortes_actuales' => $cohortesActuales->map(fn (Cohorte $c) => $this->cohorte($c, $matriculaPorGrupo))->values(),
            'cohortes_anteriores' => $cohortesAnteriores->reverse()->map(fn (Cohorte $c) => $this->cohorte($c, $matriculaPorGrupo))->values(),
            'modulos_sueltos' => $sueltas->sortBy('grupo.fecha_inicio')->map(fn (Matricula $matricula) => [
                'id' => $matricula->id,
                'modulo_id' => $matricula->grupo->modulo_id,
                'nombre' => $matricula->grupo->modulo->nombre,
                'codigo' => $matricula->grupo->modulo->codigo,
                'version' => $matricula->grupo->version,
                'fechas' => $this->fechasCortas($matricula->grupo),
                'nota_final' => $matricula->nota_final,
                'resultado' => $matricula->resultado ? $this->estado($matricula->resultado) : null,
                'estado' => $this->estado($matricula->estado),
            ])->values(),
            'calificaciones' => $matriculas->where('estado', EstadoMatricula::Finalizada)->map(fn (Matricula $matricula) => [
                'id' => $matricula->id,
                'grupo' => $matricula->grupo->nombre_completo,
                'nota_final' => $matricula->nota_final,
                'resultado' => $matricula->resultado ? $this->estado($matricula->resultado) : null,
                'finalizado' => $matricula->updated_at?->format('d/m/Y'),
            ])->values(),
            // Bloque "Calendario": dias del mes con clase.
            'calendario' => [
                'mes' => now()->locale('es')->translatedFormat('F Y'),
                'huecos' => now()->startOfMonth()->dayOfWeekIso - 1,
                'dias_en_mes' => now()->daysInMonth,
                'hoy' => now()->day,
                'dias_con_clase' => $diasConClase,
            ],
        ];
    }

    /**
     * Una cohorte vista por el estudiante (dashboard/cohorte-estudiante.blade.php).
     *
     * @param  Collection<int, Matricula>  $matriculaPorGrupo
     * @return array<string, mixed>
     */
    private function cohorte(Cohorte $cohorte, Collection $matriculaPorGrupo): array
    {
        $aprobados = $cohorte->grupos->filter(
            fn (Grupo $g) => $matriculaPorGrupo->get($g->id)?->resultado === ResultadoMatricula::Aprobado
        )->count();
        $total = $cohorte->grupos->count();

        return [
            'id' => $cohorte->id,
            'programa' => $cohorte->programa->nombre,
            'nombre' => $cohorte->nombre,
            'fecha_inicio' => $cohorte->fecha_inicio?->format('d/m/Y'),
            'estado' => $this->estado($cohorte->estado),
            'aprobados' => $aprobados,
            'total' => $total,
            'porcentaje' => $total ? (int) round($aprobados * 100 / $total) : 0,
            'grupos' => $cohorte->grupos->map(function (Grupo $grupo) use ($matriculaPorGrupo) {
                $matricula = $matriculaPorGrupo->get($grupo->id);

                return [
                    'id' => $grupo->id,
                    'modulo' => $grupo->modulo->nombre,
                    'fechas' => $this->fechasCortas($grupo),
                    'horario' => $grupo->resumenHorario(),
                    'paso' => match (true) {
                        $matricula?->resultado === ResultadoMatricula::Aprobado => 'paso-aprobado',
                        $matricula?->resultado === ResultadoMatricula::Reprobado => 'paso-reprobado',
                        (bool) $matricula?->esVigente() => 'paso-actual',
                        default => 'paso-pendiente',
                    },
                    // GrupoPolicy solo deja ver el detalle con matricula vigente.
                    'vigente' => (bool) $matricula?->esVigente(),
                    'inscrito' => $matricula !== null,
                    'nota_final' => $matricula?->nota_final,
                    'resultado' => $matricula?->resultado ? $this->estado($matricula->resultado) : null,
                    'estado' => $matricula ? $this->estado($matricula->estado) : null,
                    'enlace_meet' => $matricula ? $this->enlaceMeet($matricula, $grupo) : null,
                ];
            })->values(),
        ];
    }

    /** RN 3.9: el enlace de Meet solo con matricula ACTIVA. */
    private function enlaceMeet(Matricula $matricula, ?Grupo $grupo = null): ?string
    {
        $grupo ??= $matricula->grupo;

        return $matricula->estado === EstadoMatricula::Activa && $grupo->enlace_meet ? $grupo->enlace_meet : null;
    }

    private function fechasCortas(Grupo $grupo): string
    {
        return $grupo->fecha_inicio?->format('d/m/y').' - '.$grupo->fecha_fin?->format('d/m/y');
    }

    /**
     * @return array{etiqueta: string, color: string}
     */
    private function estado(EstadoGrupo|EstadoMatricula|ResultadoMatricula|EstadoCohorte $estado): array
    {
        return ['etiqueta' => $estado->etiqueta(), 'color' => $estado->color()];
    }

    /**
     * Cada clase en vivo entre dos fechas: un dia cuyo dia de la semana
     * coincide con un horario del grupo, dentro de las fechas del grupo.
     *
     * @param  Collection<int, Matricula>  $matriculas
     * @return Collection<int, array{fecha: CarbonInterface, horario: Horario, matricula: Matricula}>
     */
    private function sesiones(Collection $matriculas, CarbonInterface $desde, CarbonInterface $hasta): Collection
    {
        $sesiones = collect();

        foreach (CarbonPeriod::create($desde, $hasta) as $dia) {
            foreach ($matriculas as $matricula) {
                $grupo = $matricula->grupo;

                if ($dia->lt($grupo->fecha_inicio) || $dia->gt($grupo->fecha_fin)) {
                    continue;
                }

                foreach ($grupo->horarios as $horario) {
                    if ($horario->dia_semana->value === $dia->dayOfWeekIso) {
                        $sesiones->push(['fecha' => $dia->copy(), 'horario' => $horario, 'matricula' => $matricula]);
                    }
                }
            }
        }

        return $sesiones->sortBy(fn (array $s) => $s['fecha']->toDateString().' '.$s['horario']->horaInicioCorta())->values();
    }
}
