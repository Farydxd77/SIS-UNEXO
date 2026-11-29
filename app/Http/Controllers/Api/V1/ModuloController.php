<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Catalogo\CambiarEstadoModulo;
use App\Enums\EstadoComercial;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\CambiarEstadoComercialRequest;
use App\Http\Requests\Api\StoreModuloApiRequest;
use App\Http\Requests\Api\UpdateModuloApiRequest;
use App\Http\Resources\ModuloResource;
use App\Models\Modulo;
use App\Models\Programa;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Catalogo academico: modulos (Modulo 2).
 */
class ModuloController extends Controller
{
    /**
     * GET /api/v1/modulos?buscar=&estado=&page=
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filtros = $request->validate([
            'buscar' => ['nullable', 'string', 'max:100'],
            'estado' => ['nullable', Rule::enum(EstadoComercial::class)],
        ], [
            'buscar.max' => 'La búsqueda no puede superar los 100 caracteres.',
            'estado.enum' => 'El estado no es válido.',
        ]);

        $modulos = Modulo::query()
            ->withCount(['grupos', 'programas'])
            ->when($filtros['buscar'] ?? null, fn ($q, $buscar) => $q->where(function ($sub) use ($buscar) {
                $sub->whereLike('nombre', "%{$buscar}%")
                    ->orWhereLike('codigo', "%{$buscar}%");
            }))
            ->when($filtros['estado'] ?? null, fn ($q, $estado) => $q->where('estado_comercial', $estado))
            ->orderBy('codigo')
            ->paginate(15);

        return ModuloResource::collection($modulos);
    }

    /**
     * GET /api/v1/modulos/opciones - Todos los modulos, sin paginar, para
     * elegirlos al armar la estructura de un programa.
     */
    public function opciones(): AnonymousResourceCollection
    {
        return ModuloResource::collection(Modulo::orderBy('codigo')->get());
    }

    /**
     * POST /api/v1/modulos - Nace en borrador. Con programa_id se agrega al
     * final de ese programa.
     */
    public function store(StoreModuloApiRequest $request): JsonResponse
    {
        $programa = Programa::find($request->validated('programa_id'));

        $modulo = DB::transaction(function () use ($request, $programa) {
            $modulo = Modulo::create($request->safe()->except('programa_id'));

            $programa?->modulos()->attach($modulo->id, ['orden' => $programa->siguienteOrden()]);

            return $modulo;
        });

        $mensaje = $programa
            ? "Módulo \"{$modulo->nombre}\" creado y agregado al programa en la posición {$programa->modulosAsignados()}."
            : "Módulo \"{$modulo->nombre}\" creado en estado borrador.";

        return $this->detalle($modulo)
            ->additional(['message' => $mensaje])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * GET /api/v1/modulos/{modulo} - Con los programas en que esta.
     */
    public function show(Modulo $modulo): ModuloResource
    {
        return $this->detalle($modulo);
    }

    /**
     * PUT /api/v1/modulos/{modulo}
     */
    public function update(UpdateModuloApiRequest $request, Modulo $modulo): ModuloResource
    {
        $modulo->update($request->validated());

        return $this->detalle($modulo)
            ->additional(['message' => "Módulo \"{$modulo->nombre}\" actualizado."]);
    }

    /**
     * PATCH /api/v1/modulos/{modulo}/estado
     */
    public function cambiarEstado(CambiarEstadoComercialRequest $request, Modulo $modulo, CambiarEstadoModulo $cambiarEstado): ModuloResource
    {
        $destino = $request->destino();
        $cambiarEstado->ejecutar($modulo, $destino);

        return $this->detalle($modulo)
            ->additional(['message' => "Módulo ahora en estado {$destino->etiqueta()}."]);
    }

    private function detalle(Modulo $modulo): ModuloResource
    {
        return new ModuloResource($modulo->refresh()
            ->load(['programas', 'grupos.docente', 'grupos.horarios'])
            ->loadCount(['grupos', 'programas']));
    }
}
