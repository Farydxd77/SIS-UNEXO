<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Enums\ResultadoMatricula;
use App\Http\Controllers\Controller;
use App\Http\Resources\CursoResource;
use App\Models\Grupo;
use App\Models\Horario;
use App\Models\Matricula;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Gate;

/**
 * "Mis cursos" (API): lo que el usuario cursa como estudiante y lo que
 * imparte como docente, y el detalle de cada grupo segun GrupoPolicy.
 */
class MisCursosController extends Controller
{
    public const MOMENTOS = ['en-progreso', 'futuros', 'pasados'];

    /**
     * GET /api/v1/cursos?filtro=&buscar=
     */
    public function index(Request $request): JsonResponse
    {
        $filtros = $request->validate([
            'filtro' => ['nullable', 'in:todos,'.implode(',', self::MOMENTOS)],
            'buscar' => ['nullable', 'string', 'max:100'],
        ], [
            'filtro.in' => 'El filtro no es válido.',
            'buscar.max' => 'La búsqueda no puede superar los 100 caracteres.',
        ]);

        $filtro = $filtros['filtro'] ?? 'todos';
        $buscar = mb_strtolower(trim((string) ($filtros['buscar'] ?? '')));
        $usuario = $request->user();

        $filtrar = fn (Collection $cursos) => CursoResource::collection($cursos
            ->filter(fn (array $c) => $filtro === 'todos' || $c['momento'] === $filtro)
            ->filter(fn (array $c) => $buscar === '' || str_contains(
                mb_strtolower($c['grupo']->modulo->nombre.' '.$c['grupo']->modulo->codigo.' '.$c['categoria']),
                $buscar
            ))
            ->sortBy(fn (array $c) => $c['grupo']->fecha_inicio)
            ->values());

        return response()->json([
            'cursando' => $filtrar($this->cursando($usuario->id)),
            'impartiendo' => $filtrar($usuario->esDocente() ? $this->impartiendo($usuario->id) : collect()),
        ]);
    }

    /**
     * GET /api/v1/cursos/{grupo} - Detalle del grupo. GrupoPolicy@view: el
     * admin, su docente o sus alumnos vigentes; cualquier otro recibe 403.
     */
    public function show(Request $request, Grupo $grupo): JsonResponse
    {
        Gate::authorize('view', $grupo);

        $usuario = $request->user();
        $grupo->load(['modulo', 'cohorte.programa', 'docente', 'horarios']);

        $puedeVerAlumnos = $usuario->can('verAlumnos', $grupo);
        $puedeVerMeet = $usuario->can('verEnlaceMeet', $grupo);
        $esAdmin = $usuario->esAdministrador();
        $miMatricula = $grupo->matriculas()->where('user_id', $usuario->id)->latest('id')->first();

        return response()->json([
            'data' => [
                'id' => $grupo->id,
                'nombre' => $grupo->nombre_completo,
                'estado' => $grupo->estado->value,
                'estado_etiqueta' => $grupo->estado->etiqueta(),
                'estado_color' => $grupo->estado->color(),
                'cohorte' => $grupo->cohorte?->nombre,
                'categoria' => $grupo->cohorte ? "{$grupo->cohorte->programa->nombre} ({$grupo->cohorte->nombre})" : 'Módulo suelto',
                'modulo' => [
                    'nombre' => $grupo->modulo->nombre,
                    'codigo' => $grupo->modulo->codigo,
                    'horas' => $grupo->modulo->horas,
                    'requisitos' => $grupo->modulo->requisitos,
                    'temario' => $grupo->modulo->temario,
                ],
                'docente' => $grupo->docente?->nombre_completo,
                'fecha_inicio' => $grupo->fecha_inicio?->toDateString(),
                'fecha_fin' => $grupo->fecha_fin?->toDateString(),
                'cupo_maximo' => $grupo->cupo_maximo,
                'inscritos' => $grupo->inscritosVigentes(),
                'indicador_cupo' => $grupo->indicadorCupo(),
                'alcanzo_cupo_minimo' => $grupo->alcanzoCupoMinimo(),
                'horarios' => $grupo->horarios->map(fn (Horario $horario) => [
                    'dia' => $horario->dia_semana->etiqueta(),
                    'hora_inicio' => $horario->horaInicioCorta(),
                    'hora_fin' => $horario->horaFinCorta(),
                ])->values(),
                // RN 3.9: el enlace solo lo ven el admin, el docente y los alumnos activos.
                'enlace_meet' => $puedeVerMeet ? $grupo->enlace_meet : null,
                'puede_ver_meet' => $puedeVerMeet,
                'puede_ver_alumnos' => $puedeVerAlumnos,
                'puede_registrar_notas' => $usuario->can('registrarNotas', $grupo) && NotaController::admiteNotas($grupo),
                'es_admin' => $esAdmin,
                'admin' => $esAdmin ? $this->datosDeAdministracion($grupo) : null,
                'mi_matricula' => $miMatricula ? [
                    'estado' => $miMatricula->estado->value,
                    'estado_etiqueta' => $miMatricula->estado->etiqueta(),
                    'nota_final' => $miMatricula->nota_final !== null ? (float) $miMatricula->nota_final : null,
                    'resultado_etiqueta' => $miMatricula->resultado?->etiqueta(),
                ] : null,
                'nota_minima' => ResultadoMatricula::NOTA_MINIMA_APROBACION,
                'alumnos' => $puedeVerAlumnos
                    ? $grupo->matriculas()->with('estudiante')->get()
                        ->sortBy(fn (Matricula $m) => $m->estudiante->apellidos)
                        ->map(fn (Matricula $m) => [
                            'matricula_id' => $m->id,
                            'nombre_completo' => $m->estudiante->nombre_completo,
                            'documento' => $m->estudiante->documento,
                            'email' => $m->estudiante->email,
                            'origen_etiqueta' => $m->origen->etiqueta(),
                            'motivo_retiro' => $m->motivo_retiro,
                            'estado' => $m->estado->value,
                            'estado_etiqueta' => $m->estado->etiqueta(),
                            'estado_color' => $m->estado->color(),
                            'nota_final' => $m->nota_final !== null ? (float) $m->nota_final : null,
                            'resultado' => $m->resultado?->value,
                            'resultado_etiqueta' => $m->resultado?->etiqueta(),
                            'resultado_color' => $m->resultado?->color(),
                            'acciones' => [
                                'activar' => $m->estado->puedePasarA(EstadoMatricula::Activa),
                                'anular' => $m->estado->puedePasarA(EstadoMatricula::Anulada),
                                'retirar' => $m->estado->puedePasarA(EstadoMatricula::Retirada),
                                // RN 4.12: solo anuladas de un grupo cancelado.
                                'reubicar' => $m->estado === EstadoMatricula::Anulada && $grupo->estado === EstadoGrupo::Cancelado,
                            ],
                        ])->values()
                    : [],
            ],
        ]);
    }

    /**
     * Lo que solo usa el administrador en el detalle: transiciones de estado,
     * faltantes para habilitar, si se puede eliminar y donde reubicar (RN 4.12).
     *
     * @return array{admite_inscripciones: bool, transiciones: Collection<int, array{valor: string, etiqueta: string, color: string}>, faltantes_para_habilitar: array<int, string>, puede_eliminarse: bool, alternativas: Collection<int, array{id: int, nombre: string}>}
     */
    private function datosDeAdministracion(Grupo $grupo): array
    {
        return [
            'admite_inscripciones' => $grupo->estado->admiteInscripciones(),
            'transiciones' => collect($grupo->estado->transicionesPermitidas())->map(fn (EstadoGrupo $destino) => [
                'valor' => $destino->value,
                'etiqueta' => $destino->etiqueta(),
                'color' => $destino->color(),
            ])->values(),
            'faltantes_para_habilitar' => $grupo->estado === EstadoGrupo::EnConvocatoria && ! $grupo->puedeSerHabilitado()
                ? $grupo->faltantesParaHabilitar()
                : [],
            'puede_eliminarse' => $grupo->matriculas()->doesntExist(),
            'alternativas' => $grupo->estado === EstadoGrupo::Cancelado
                ? Grupo::with('modulo')
                    ->where('modulo_id', $grupo->modulo_id)
                    ->whereKeyNot($grupo->id)
                    ->admiteInscripciones()
                    ->get()
                    ->map(fn (Grupo $alternativa) => ['id' => $alternativa->id, 'nombre' => $alternativa->nombre_completo])
                    ->values()
                : collect(),
        ];
    }

    /**
     * @return Collection<int, array{grupo: Grupo, matricula: ?Matricula, categoria: string, momento: string, progreso: int}>
     */
    private function cursando(int $usuarioId): Collection
    {
        $matriculas = Matricula::with(array_map(fn ($r) => "grupo.{$r}", $this->relaciones()))
            ->delEstudiante($usuarioId)
            ->get();
        $gruposDelAlumno = $matriculas->pluck('grupo_id');

        return $matriculas
            ->where('estado', '!=', EstadoMatricula::Anulada)
            ->map(fn (Matricula $m) => $this->curso(
                $m->grupo,
                $m,
                // Un grupo de cohorte tomado solo es un modulo suelto (Cohorte::esProgramaCompletoDe).
                $m->grupo->cohorte?->esProgramaCompletoDe($gruposDelAlumno) ? $m->grupo->cohorte->programa->nombre : 'Módulo suelto',
            ))
            ->values();
    }

    /**
     * @return Collection<int, array{grupo: Grupo, matricula: ?Matricula, categoria: string, momento: string, progreso: int}>
     */
    private function impartiendo(int $docenteId): Collection
    {
        return Grupo::with($this->relaciones())
            ->delDocente($docenteId)
            ->where('estado', '!=', EstadoGrupo::Cancelado)
            ->get()
            ->map(fn (Grupo $g) => $this->curso($g, null, $g->cohorte?->programa->nombre ?? 'Módulo suelto'));
    }

    /**
     * @return array<int, string>
     */
    private function relaciones(): array
    {
        return ['modulo', 'cohorte.programa', 'cohorte.grupos', 'docente', 'horarios'];
    }

    /**
     * @return array{grupo: Grupo, matricula: ?Matricula, categoria: string, momento: string, progreso: int}
     */
    private function curso(Grupo $grupo, ?Matricula $matricula, string $categoria): array
    {
        $hoy = now()->startOfDay();

        $momento = match (true) {
            $grupo->fecha_inicio->gt($hoy) => 'futuros',
            $grupo->fecha_fin->lt($hoy) => 'pasados',
            default => 'en-progreso',
        };

        // Como el "% completado" de Moodle: terminado = 100; si no, el avance del calendario.
        $dias = max(1, $grupo->fecha_inicio->diffInDays($grupo->fecha_fin));
        $progreso = $matricula?->estado === EstadoMatricula::Finalizada || $momento === 'pasados'
            ? 100
            : (int) round(min(100, max(0, $grupo->fecha_inicio->diffInDays($hoy, false) * 100 / $dias)));

        return [
            'grupo' => $grupo,
            'matricula' => $matricula,
            'categoria' => $categoria,
            'momento' => $momento,
            'progreso' => $progreso,
        ];
    }
}
