<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Grupos\CambiarEstadoGrupo;
use App\Actions\Grupos\GuardarGrupo;
use App\Enums\EstadoGrupo;
use App\Exceptions\ReglaDeNegocioException;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreGrupoRequest;
use App\Http\Requests\UpdateGrupoRequest;
use App\Http\Resources\GrupoPlanificacionResource;
use App\Models\Grupo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

/**
 * Planificacion operativa (Modulo 3): ABM de grupos y sus horarios.
 * El detalle publico del grupo y sus notas viven en otro controlador.
 */
class GrupoPlanificacionController extends Controller
{
    /**
     * GET /api/v1/grupos?estado=&modulo=&docente=&cohorte=&desde=&hasta=&page=
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filtros = $request->validate([
            'estado' => ['nullable', Rule::enum(EstadoGrupo::class)],
            'modulo' => ['nullable', 'integer'],
            'docente' => ['nullable', 'integer'],
            'cohorte' => ['nullable', 'integer'],
            'desde' => ['nullable', 'date'],
            'hasta' => ['nullable', 'date', 'after_or_equal:desde'],
        ], [
            'estado.enum' => 'El estado no es válido.',
            'modulo.integer' => 'El módulo no es válido.',
            'docente.integer' => 'El docente no es válido.',
            'cohorte.integer' => 'La cohorte no es válida.',
            'desde.date' => 'La fecha "desde" no es válida.',
            'hasta.date' => 'La fecha "hasta" no es válida.',
            'hasta.after_or_equal' => 'La fecha "hasta" debe ser igual o posterior a "desde".',
        ]);

        $grupos = Grupo::query()
            ->with(['modulo', 'cohorte', 'docente', 'horarios'])
            ->withCount(['matriculas as vigentes_count' => fn ($q) => $q->vigentes()])
            ->when($filtros['estado'] ?? null, fn ($q, $v) => $q->where('estado', $v))
            ->when($filtros['modulo'] ?? null, fn ($q, $v) => $q->where('modulo_id', $v))
            ->when($filtros['docente'] ?? null, fn ($q, $v) => $q->where('docente_id', $v))
            ->when($filtros['cohorte'] ?? null, fn ($q, $v) => $q->where('cohorte_id', $v))
            // Grupos que se dictan (al menos en parte) dentro del rango.
            ->when($filtros['desde'] ?? null, fn ($q, $v) => $q->where('fecha_fin', '>=', $v))
            ->when($filtros['hasta'] ?? null, fn ($q, $v) => $q->where('fecha_inicio', '<=', $v))
            ->orderByDesc('fecha_inicio')
            ->orderBy('id')
            ->paginate(15)
            ->withQueryString();

        return GrupoPlanificacionResource::collection($grupos);
    }

    /**
     * POST /api/v1/grupos - Nace en estado planificado; la version se calcula sola.
     */
    public function store(StoreGrupoRequest $request, GuardarGrupo $guardar): JsonResponse
    {
        $grupo = $guardar->crear(
            [...$request->datosGrupo(), 'estado' => EstadoGrupo::Planificado],
            $request->horarios(),
        );

        return (new GrupoPlanificacionResource($grupo->load(['modulo', 'cohorte', 'docente', 'horarios'])))
            ->additional(['mensaje' => "Grupo \"{$grupo->nombre_completo}\" creado en estado planificado."])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * GET /api/v1/grupos/{grupo}/edicion - Datos para el formulario de edicion.
     */
    public function edicion(Grupo $grupo): GrupoPlanificacionResource
    {
        return new GrupoPlanificacionResource($grupo->load(['modulo', 'cohorte', 'docente', 'horarios']));
    }

    /**
     * PUT /api/v1/grupos/{grupo} - Con horarios y deteccion de choques (RN 3.4).
     */
    public function update(UpdateGrupoRequest $request, Grupo $grupo, GuardarGrupo $guardar): GrupoPlanificacionResource|JsonResponse
    {
        if ($this->estaCerrado($grupo)) {
            return $this->respuestaCerrado($grupo);
        }

        $guardar->actualizar($grupo, $request->datosGrupo(), $request->horarios());

        return (new GrupoPlanificacionResource($grupo->refresh()->load(['modulo', 'cohorte', 'docente', 'horarios'])))
            ->additional(['mensaje' => "Grupo \"{$grupo->nombre_completo}\" actualizado."]);
    }

    /**
     * PATCH /api/v1/grupos/{grupo}/estado
     */
    public function cambiarEstado(Request $request, Grupo $grupo, CambiarEstadoGrupo $cambiar): GrupoPlanificacionResource|JsonResponse
    {
        $request->validate(
            ['estado' => ['required', Rule::enum(EstadoGrupo::class)]],
            ['estado.required' => 'Elige el nuevo estado.', 'estado.enum' => 'Estado no válido.'],
        );

        $destino = EstadoGrupo::from($request->input('estado'));

        try {
            $cambiar->ejecutar($grupo, $destino);
        } catch (ReglaDeNegocioException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        $mensaje = "Grupo ahora en estado {$destino->etiqueta()}.";
        if ($destino === EstadoGrupo::Cancelado) {
            $mensaje .= ' Sus matrículas vigentes pasaron a anulada; puedes reubicar a los alumnos en otro grupo del mismo módulo.';
        }

        return (new GrupoPlanificacionResource($grupo->load(['modulo', 'cohorte', 'docente', 'horarios'])))
            ->additional(['mensaje' => $mensaje]);
    }

    /**
     * DELETE /api/v1/grupos/{grupo} - RN 3.10: con inscritos no se elimina, se cancela.
     */
    public function destroy(Request $request, Grupo $grupo): JsonResponse
    {
        if (! $request->user()->can('delete', $grupo)) {
            return response()->json([
                'message' => "No se puede eliminar \"{$grupo->nombre_completo}\": tiene inscritos. Cancélalo en su lugar.",
            ], 422);
        }

        $nombre = $grupo->nombre_completo;
        $grupo->delete();

        return response()->json(['mensaje' => "Grupo \"{$nombre}\" eliminado."]);
    }

    private function estaCerrado(Grupo $grupo): bool
    {
        return in_array($grupo->estado, EstadoGrupo::cerrados(), true);
    }

    private function respuestaCerrado(Grupo $grupo): JsonResponse
    {
        return response()->json([
            'message' => "El grupo está {$grupo->estado->etiqueta()}: ya no se puede editar.",
        ], 422);
    }
}
