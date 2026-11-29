<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Cohortes\GenerarGruposDeCohorte;
use App\Actions\Grupos\CambiarEstadoGrupo;
use App\Enums\EstadoCohorte;
use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Enums\ResultadoMatricula;
use App\Exceptions\ReglaDeNegocioException;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCohorteRequest;
use App\Http\Requests\UpdateCohorteRequest;
use App\Http\Resources\CohorteResource;
use App\Models\Cohorte;
use App\Models\Matricula;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Planificacion operativa (Modulo 3): cohortes y la generacion de sus grupos.
 */
class CohorteController extends Controller
{
    /**
     * GET /api/v1/cohortes?vista=vigentes|historial&programa=&estado=&page=
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filtros = $request->validate([
            'vista' => ['nullable', 'in:vigentes,historial'],
            'programa' => ['nullable', 'integer'],
            'estado' => ['nullable', Rule::enum(EstadoCohorte::class)],
        ], [
            'vista.in' => 'La vista debe ser "vigentes" o "historial".',
            'programa.integer' => 'El programa no es válido.',
            'estado.enum' => 'El estado no es válido.',
        ]);

        $historial = ($filtros['vista'] ?? null) === 'historial';

        $cohortes = Cohorte::query()
            ->with('programa')
            ->withCount('grupos')
            ->when($historial, fn ($q) => $q->historicas()->withCount([
                'matriculas as matriculas_count' => fn ($m) => $m->where('matriculas.estado', '!=', EstadoMatricula::Anulada),
                'matriculas as aprobadas_count' => fn ($m) => $m->where('matriculas.resultado', ResultadoMatricula::Aprobado),
            ]), fn ($q) => $q->vigentes())
            ->when($filtros['programa'] ?? null, fn ($q, $id) => $q->where('programa_id', $id))
            ->when($filtros['estado'] ?? null, fn ($q, $estado) => $q->where('estado', $estado))
            ->orderByDesc('fecha_inicio')
            ->paginate(15)
            ->withQueryString();

        return CohorteResource::collection($cohortes)->additional([
            'totales' => [
                'vigentes' => Cohorte::vigentes()->count(),
                'historial' => Cohorte::historicas()->count(),
            ],
        ]);
    }

    /**
     * POST /api/v1/cohortes - Crea la cohorte y genera un grupo por modulo
     * del programa, todo en una transaccion.
     */
    public function store(StoreCohorteRequest $request, GenerarGruposDeCohorte $generar): JsonResponse
    {
        $datos = $request->validated();

        $cohorte = DB::transaction(function () use ($datos, $generar) {
            $cohorte = Cohorte::create([
                'programa_id' => $datos['programa_id'],
                'nombre' => $datos['nombre'],
                'fecha_inicio' => $datos['fecha_inicio'],
                'estado' => EstadoCohorte::Planificado,
            ]);

            $generar->ejecutar($cohorte, (int) $datos['semanas_por_modulo']);

            return $cohorte;
        });

        $cohorte->load('programa')->loadCount('grupos');

        return (new CohorteResource($cohorte))
            ->additional(['mensaje' => "Cohorte creada con {$cohorte->grupos_count} grupos. Ahora asigna a cada uno su docente, horario y enlace de Meet."])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * GET /api/v1/cohortes/{cohorte} - Detalle con sus grupos en orden.
     */
    public function show(Cohorte $cohorte): CohorteResource
    {
        $cohorte->load([
            'programa',
            'grupos' => fn ($q) => $q->with(['modulo', 'docente', 'horarios'])
                ->withCount(['matriculas as vigentes_count' => fn ($m) => $m->vigentes()])
                ->orderBy('fecha_inicio')
                ->orderBy('id'),
        ]);

        return (new CohorteResource($cohorte))->additional([
            'resumen' => [
                'total_inscritos' => $cohorte->totalInscritos(),
                'grupos_listos' => $cohorte->gruposListos(),
                'total_grupos' => $cohorte->grupos->count(),
            ],
        ]);
    }

    /**
     * PUT /api/v1/cohortes/{cohorte} - Solo cambia el nombre.
     */
    public function update(UpdateCohorteRequest $request, Cohorte $cohorte): CohorteResource
    {
        $cohorte->update($request->validated());

        return (new CohorteResource($cohorte->load('programa')))
            ->additional(['mensaje' => "Cohorte \"{$cohorte->nombre}\" actualizada."]);
    }

    /**
     * DELETE /api/v1/cohortes/{cohorte} - Solo una cohorte recien creada por
     * error: sin inscritos y con todos sus grupos planificados.
     */
    public function destroy(Cohorte $cohorte): JsonResponse
    {
        $tieneInscritos = Matricula::whereIn('grupo_id', $cohorte->grupos()->select('id'))->exists();
        $avanzada = $cohorte->grupos()->where('estado', '!=', EstadoGrupo::Planificado)->exists();

        if ($tieneInscritos || $avanzada) {
            return response()->json([
                'message' => "No se puede eliminar \"{$cohorte->nombre}\": ya tiene inscritos o grupos en marcha. Cancélala en su lugar.",
            ], 422);
        }

        DB::transaction(function () use ($cohorte) {
            $cohorte->grupos()->delete();
            $cohorte->delete();
        });

        return response()->json(['mensaje' => "Cohorte \"{$cohorte->nombre}\" eliminada."]);
    }

    /**
     * PATCH /api/v1/cohortes/{cohorte}/estado - Cancelarla cancela tambien
     * sus grupos pendientes y anula sus matriculas (RN 3.11).
     */
    public function cambiarEstado(Request $request, Cohorte $cohorte, CambiarEstadoGrupo $cambiarGrupo): CohorteResource|JsonResponse
    {
        $request->validate(
            ['estado' => ['required', Rule::enum(EstadoCohorte::class)]],
            ['estado.required' => 'Elige el nuevo estado.', 'estado.enum' => 'Estado no válido.'],
        );

        $destino = EstadoCohorte::from($request->input('estado'));

        if (! $cohorte->estado->puedePasarA($destino)) {
            return response()->json([
                'message' => "No se puede pasar la cohorte de {$cohorte->estado->etiqueta()} a {$destino->etiqueta()}.",
            ], 422);
        }

        try {
            DB::transaction(function () use ($cohorte, $destino, $cambiarGrupo) {
                $cohorte->update(['estado' => $destino]);

                if ($destino === EstadoCohorte::Cancelado) {
                    foreach ($cohorte->grupos as $grupo) {
                        if ($grupo->estado->puedePasarA(EstadoGrupo::Cancelado)) {
                            $cambiarGrupo->ejecutar($grupo, EstadoGrupo::Cancelado);
                        }
                    }
                }
            });
        } catch (ReglaDeNegocioException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return (new CohorteResource($cohorte->load('programa')))
            ->additional(['mensaje' => "Cohorte ahora en estado {$destino->etiqueta()}."]);
    }
}
