<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Matriculas\InscribirEstudiante;
use App\Enums\EstadoCohorte;
use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Enums\OrigenMatricula;
use App\Exceptions\ReglaDeNegocioException;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMatriculaRequest;
use App\Http\Resources\MatriculaGestionResource;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * MODULO 4 - Gestion de matriculas por el administrador (API).
 * Una matricula nunca se borra: se retira o se anula (RN 4.8).
 * Las reglas de negocio viven en InscribirEstudiante y en EstadoMatricula.
 */
class GestionMatriculaController extends Controller
{
    /**
     * GET /api/v1/matriculas?buscar=&estado=&grupo_id=&page=
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filtros = $request->validate([
            'buscar' => ['nullable', 'string', 'max:100'],
            'estado' => ['nullable', Rule::enum(EstadoMatricula::class)],
            'grupo_id' => ['nullable', 'integer'],
        ], [
            'buscar.max' => 'La búsqueda no puede superar los 100 caracteres.',
            'estado.enum' => 'El estado de matrícula no es válido.',
            'grupo_id.integer' => 'El grupo no es válido.',
        ]);

        $matriculas = Matricula::query()
            ->with(['estudiante', 'grupo.modulo'])
            ->when($filtros['buscar'] ?? null, fn ($q, $buscar) => $q->whereHas('estudiante', function ($sub) use ($buscar) {
                $sub->whereLike('name', "%{$buscar}%")
                    ->orWhereLike('apellidos', "%{$buscar}%")
                    ->orWhereLike('documento', "%{$buscar}%")
                    ->orWhereLike('email', "%{$buscar}%");
            }))
            ->when($filtros['estado'] ?? null, fn ($q, $estado) => $q->where('estado', $estado))
            ->when($filtros['grupo_id'] ?? null, fn ($q, $id) => $q->where('grupo_id', $id))
            ->latest()
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        $completos = $this->programasCompletos($matriculas->getCollection());
        $matriculas->getCollection()->each(function (Matricula $matricula) use ($completos) {
            $matricula->programa_completo = $completos->contains("{$matricula->user_id}-{$matricula->grupo->cohorte_id}");
        });

        return MatriculaGestionResource::collection($matriculas);
    }

    /**
     * GET /api/v1/matriculas/opciones - Lo que necesita el formulario de
     * inscripcion y los filtros: estados, grupos abiertos y cohortes vigentes.
     */
    public function opciones(): JsonResponse
    {
        $abiertos = Grupo::with(['modulo', 'horarios', 'cohorte'])
            ->admiteInscripciones()
            ->conInscritosVigentes()
            ->orderBy('fecha_inicio')
            ->get();

        return response()->json([
            'estados' => collect(EstadoMatricula::cases())->map(fn (EstadoMatricula $estado) => [
                'valor' => $estado->value,
                'texto' => $estado->etiqueta(),
            ]),
            'grupos' => Grupo::with('modulo')->orderByDesc('fecha_inicio')->get()->map(fn (Grupo $grupo) => [
                'id' => $grupo->id,
                'nombre' => $grupo->nombre_completo,
            ]),
            'grupos_abiertos' => $abiertos->map(fn (Grupo $grupo) => [
                'id' => $grupo->id,
                'nombre' => $grupo->nombre_completo,
                'modulo' => $grupo->modulo->nombre,
                'cohorte' => $grupo->cohorte?->nombre,
                'estado_etiqueta' => $grupo->estado->etiqueta(),
                'fecha_inicio' => $grupo->fecha_inicio?->toDateString(),
                'horario' => $grupo->resumenHorario(),
                'inscritos' => (int) $grupo->inscritos_vigentes_count,
                'cupo_maximo' => $grupo->cupo_maximo,
                'requisitos' => $grupo->modulo->requisitos,
            ]),
            'cohortes' => Cohorte::with(['programa', 'grupos.modulo'])
                ->whereNotIn('estado', [EstadoCohorte::Finalizado, EstadoCohorte::Cancelado])
                ->orderBy('fecha_inicio')
                ->get()
                ->map(fn (Cohorte $cohorte) => [
                    'id' => $cohorte->id,
                    'nombre' => $cohorte->nombre,
                    'programa' => $cohorte->programa->nombre,
                    'fecha_inicio' => $cohorte->fecha_inicio?->toDateString(),
                    'cantidad_grupos' => $cohorte->grupos->count(),
                    // RN 2.9: requisitos de cada modulo, solo informativos.
                    'requisitos' => $cohorte->grupos->mapWithKeys(fn (Grupo $grupo) => [$grupo->modulo->nombre => $grupo->modulo->requisitos]),
                    'modulos' => $cohorte->grupos
                        ->reject(fn (Grupo $grupo) => in_array($grupo->estado, EstadoGrupo::cerrados(), true))
                        ->map(fn (Grupo $grupo) => $grupo->modulo->nombre)
                        ->values(),
                ]),
        ]);
    }

    /**
     * GET /api/v1/matriculas/estudiantes?buscar= - Busca personas por nombre,
     * apellidos o documento (cada palabra debe aparecer en alguno).
     */
    public function estudiantes(Request $request): JsonResponse
    {
        $datos = $request->validate([
            'buscar' => ['required', 'string', 'min:2', 'max:100'],
        ], [
            'buscar.required' => 'Escribe un nombre o documento para buscar.',
            'buscar.min' => 'Escribe al menos 2 caracteres para buscar.',
            'buscar.max' => 'La búsqueda no puede superar los 100 caracteres.',
        ]);

        $buscar = trim($datos['buscar']);

        $personas = User::query()
            ->with('rol')
            ->where(function ($query) use ($buscar) {
                foreach (preg_split('/\s+/', $buscar) as $palabra) {
                    $query->where(fn ($sub) => $sub
                        ->whereLike('name', "%{$palabra}%")
                        ->orWhereLike('apellidos', "%{$palabra}%")
                        ->orWhereLike('documento', "%{$palabra}%"));
                }
            })
            ->orderBy('apellidos')
            ->orderBy('name')
            ->limit(10)
            ->get();

        return response()->json([
            'data' => $personas->map(fn (User $persona) => [
                'id' => $persona->id,
                'nombre_completo' => $persona->nombre_completo,
                'documento' => $persona->documento,
                'email' => $persona->email,
                'activo' => (bool) $persona->activo,
                'rol' => $persona->rol?->nombre,
            ]),
        ]);
    }

    /**
     * GET /api/v1/matriculas/persona?documento= - Paso 2 de la inscripcion:
     * la persona con ese documento exacto, o null si hay que crearla.
     */
    public function persona(Request $request): JsonResponse
    {
        $datos = $request->validate([
            'documento' => ['required', 'string', 'max:30'],
        ], [
            'documento.required' => 'Escribe el documento de la persona.',
            'documento.max' => 'El documento no puede superar los 30 caracteres.',
        ]);

        $persona = User::with('rol')->where('documento', trim($datos['documento']))->first();

        return response()->json([
            'data' => $persona ? [
                'id' => $persona->id,
                'nombre_completo' => $persona->nombre_completo,
                'documento' => $persona->documento,
                'email' => $persona->email,
                'activo' => (bool) $persona->activo,
                'es_estudiante' => $persona->esEstudiante(),
            ] : null,
        ]);
    }

    /**
     * POST /api/v1/inscripciones - Inscripcion manual a un grupo suelto o a
     * una cohorte completa (RN 4.6: todo o nada).
     */
    public function store(StoreMatriculaRequest $request, InscribirEstudiante $inscribir): JsonResponse
    {
        $datos = $request->validated();

        try {
            $resultado = $inscribir->ejecutar($datos, $request->grupos(), OrigenMatricula::Manual);
        } catch (ReglaDeNegocioException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        $usuario = $resultado['usuario'];
        $cantidad = $resultado['matriculas']->count();

        $mensaje = $datos['tipo'] === 'grupo'
            ? "{$usuario->nombre_completo} inscrito al módulo suelto, con acceso al Meet."
            : "{$usuario->nombre_completo} inscrito al programa completo ({$cantidad} módulos), con acceso al Meet.";
        if ($resultado['password_temporal']) {
            $mensaje .= " Se creó su cuenta con la contraseña temporal: {$resultado['password_temporal']}";
        }
        $mensaje .= $resultado['correo_enviado']
            ? " Se le envió el aviso a {$usuario->email}."
            : ' No se pudo enviar el correo de aviso: revisa la configuración del correo.';

        return response()->json([
            'message' => $mensaje,
            'password_temporal' => $resultado['password_temporal'],
            'correo_enviado' => $resultado['correo_enviado'],
            'estudiante' => [
                'id' => $usuario->id,
                'nombre_completo' => $usuario->nombre_completo,
                'documento' => $usuario->documento,
            ],
            'matriculas' => $resultado['matriculas']->pluck('id'),
        ], 201);
    }

    /** PATCH /api/v1/matriculas/{matricula}/activar - reservada -> activa (pago confirmado). */
    public function activar(Matricula $matricula): JsonResponse
    {
        return $this->transicion($matricula, EstadoMatricula::Activa);
    }

    /** PATCH /api/v1/matriculas/{matricula}/anular - reservada|activa -> anulada. */
    public function anular(Matricula $matricula): JsonResponse
    {
        return $this->transicion($matricula, EstadoMatricula::Anulada);
    }

    /** PATCH /api/v1/matriculas/{matricula}/retirar - activa -> retirada. RN 4.9: exige motivo. */
    public function retirar(Request $request, Matricula $matricula): JsonResponse
    {
        $datos = $request->validate(
            ['motivo_retiro' => ['required', 'string', 'min:5', 'max:1000']],
            [
                'motivo_retiro.required' => 'El retiro exige un motivo.',
                'motivo_retiro.min' => 'Describe el motivo del retiro con un poco más de detalle.',
                'motivo_retiro.max' => 'El motivo no puede superar los 1000 caracteres.',
            ],
        );

        return $this->transicion($matricula, EstadoMatricula::Retirada, $datos);
    }

    /**
     * GET /api/v1/matriculas/{matricula}/alternativas - RN 4.12: grupos del
     * mismo modulo que admiten inscripciones, para reubicar.
     */
    public function alternativas(Matricula $matricula): JsonResponse
    {
        $matricula->load('grupo');

        $grupos = Grupo::with('modulo')
            ->where('modulo_id', $matricula->grupo->modulo_id)
            ->whereKeyNot($matricula->grupo_id)
            ->admiteInscripciones()
            ->orderBy('fecha_inicio')
            ->get();

        return response()->json([
            'data' => $grupos->map(fn (Grupo $grupo) => [
                'id' => $grupo->id,
                'nombre' => $grupo->nombre_completo,
                'fecha_inicio' => $grupo->fecha_inicio?->toDateString(),
                'cupos_disponibles' => $grupo->cuposDisponibles(),
            ]),
        ]);
    }

    /**
     * POST /api/v1/matriculas/{matricula}/reubicar - RN 4.12: si su grupo se
     * cancelo, el alumno pasa a otro grupo del mismo modulo. La matricula
     * anulada se conserva (RN 4.8) y se crea otra.
     */
    public function reubicar(Request $request, Matricula $matricula): JsonResponse
    {
        $datos = $request->validate(
            ['grupo_id' => ['required', 'integer', 'exists:grupos,id']],
            [
                'grupo_id.required' => 'Elige el grupo destino.',
                'grupo_id.integer' => 'El grupo destino no es válido.',
                'grupo_id.exists' => 'El grupo destino no existe.',
            ],
        );

        $matricula->load(['grupo', 'estudiante']);

        if ($matricula->grupo->estado !== EstadoGrupo::Cancelado || $matricula->estado !== EstadoMatricula::Anulada) {
            return response()->json(['message' => 'Solo se reubican matrículas anuladas de grupos cancelados.'], 422);
        }

        $destino = Grupo::with('modulo')->findOrFail($datos['grupo_id']);

        if ($destino->modulo_id !== $matricula->grupo->modulo_id) {
            return response()->json(['message' => 'Solo se puede reubicar en un grupo del mismo módulo.'], 422);
        }

        try {
            $nueva = DB::transaction(function () use ($matricula, $destino) {
                $destino = Grupo::with('modulo')->lockForUpdate()->findOrFail($destino->id);

                if (! $destino->estado->admiteInscripciones()) {
                    throw new ReglaDeNegocioException("{$destino->nombre_completo} no admite inscripciones.");
                }
                if ($destino->matriculas()->where('user_id', $matricula->user_id)->exists()) {
                    throw new ReglaDeNegocioException("{$matricula->estudiante->nombre_completo} ya está en {$destino->nombre_completo}.");
                }
                if (! $destino->tieneEspacio()) {
                    throw new ReglaDeNegocioException("{$destino->nombre_completo} ya alcanzó su cupo máximo.");
                }

                return Matricula::create([
                    'user_id' => $matricula->user_id,
                    'grupo_id' => $destino->id,
                    'estado' => $matricula->origen->estadoInicial(),
                    'origen' => $matricula->origen,
                    'crm_lead_id' => $matricula->crm_lead_id,
                    'acepto_requisitos' => $matricula->acepto_requisitos,
                    'fecha_aceptacion' => $matricula->fecha_aceptacion,
                ]);
            });
        } catch (ReglaDeNegocioException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json([
            'message' => "{$matricula->estudiante->nombre_completo} reubicado en {$destino->nombre_completo}.",
            'data' => new MatriculaGestionResource($nueva->load(['estudiante', 'grupo.modulo'])),
        ], 201);
    }

    /**
     * Que matriculas de la pagina son parte de un programa completo: el
     * alumno esta en todos los grupos de esa cohorte (Cohorte::esProgramaCompletoDe).
     *
     * @param  Collection<int, Matricula>  $matriculas
     * @return Collection<int, string> claves "user_id-cohorte_id"
     */
    private function programasCompletos(Collection $matriculas): Collection
    {
        $cohortes = Cohorte::with('grupos')
            ->whereIn('id', $matriculas->pluck('grupo.cohorte_id')->filter()->unique())
            ->get();

        if ($cohortes->isEmpty()) {
            return collect();
        }

        $gruposPorAlumno = Matricula::whereIn('user_id', $matriculas->pluck('user_id')->unique())
            ->whereIn('grupo_id', $cohortes->flatMap->grupos->pluck('id'))
            ->get(['user_id', 'grupo_id'])
            ->groupBy('user_id')
            ->map->pluck('grupo_id');

        return $gruposPorAlumno->flatMap(fn ($grupos, $userId) => $cohortes
            ->filter(fn (Cohorte $cohorte) => $cohorte->esProgramaCompletoDe($grupos))
            ->map(fn (Cohorte $cohorte) => "{$userId}-{$cohorte->id}"))
            ->values();
    }

    /**
     * @param  array<string, mixed>  $extra
     */
    private function transicion(Matricula $matricula, EstadoMatricula $destino, array $extra = []): JsonResponse
    {
        if (! $matricula->estado->puedePasarA($destino)) {
            return response()->json([
                'message' => "No se puede pasar la matrícula de {$matricula->estado->etiqueta()} a {$destino->etiqueta()}.",
            ], 422);
        }

        $matricula->update(['estado' => $destino, ...$extra]);
        $matricula->load(['estudiante', 'grupo.modulo']);

        return response()->json([
            'message' => "Matrícula de {$matricula->estudiante->nombre_completo} ahora {$destino->etiqueta()}.",
            'data' => new MatriculaGestionResource($matricula),
        ]);
    }
}
