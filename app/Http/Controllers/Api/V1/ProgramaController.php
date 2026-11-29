<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Catalogo\CambiarEstadoPrograma;
use App\Actions\Catalogo\SincronizarModulosDelPrograma;
use App\Enums\EstadoComercial;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\CambiarEstadoComercialRequest;
use App\Http\Requests\Api\EstructuraProgramaApiRequest;
use App\Http\Requests\Api\StoreProgramaApiRequest;
use App\Http\Requests\Api\UpdateProgramaApiRequest;
use App\Http\Resources\ProgramaResource;
use App\Models\Modulo;
use App\Models\Programa;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Catalogo academico: programas y su estructura de modulos (Modulo 2).
 */
class ProgramaController extends Controller
{
    /** Campos propios del programa que se guardan desde el formulario. */
    private const CAMPOS = ['codigo', 'nombre', 'descripcion', 'precio_contado'];

    public function __construct(private SincronizarModulosDelPrograma $sincronizarModulos) {}

    /**
     * GET /api/v1/programas?buscar=&estado=&page=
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

        $programas = Programa::query()
            ->withCount(['modulos', 'cohortes'])
            ->when($filtros['buscar'] ?? null, fn ($q, $buscar) => $q->where(function ($sub) use ($buscar) {
                $sub->whereLike('nombre', "%{$buscar}%")
                    ->orWhereLike('codigo', "%{$buscar}%");
            }))
            ->when($filtros['estado'] ?? null, fn ($q, $estado) => $q->where('estado_comercial', $estado))
            ->orderBy('codigo')
            ->paginate(15);

        return ProgramaResource::collection($programas);
    }

    /**
     * POST /api/v1/programas - Crea el programa (en borrador) y, si se envian,
     * sus modulos en orden, todo en una transaccion.
     */
    public function store(StoreProgramaApiRequest $request): JsonResponse
    {
        $datos = $request->validated();

        $programa = DB::transaction(function () use ($datos) {
            $programa = Programa::create(Arr::only($datos, self::CAMPOS) + ['cantidad_modulos' => 1]);
            $this->sincronizarModulos->ejecutar($programa, $datos['modulos'] ?? []);

            return $programa;
        });

        return $this->detalle($programa)
            ->additional(['message' => "Programa \"{$programa->nombre}\" creado con {$programa->modulosAsignados()} módulo(s)."])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * GET /api/v1/programas/{programa} - Con sus modulos ordenados.
     */
    public function show(Programa $programa): ProgramaResource
    {
        return $this->detalle($programa);
    }

    /**
     * PUT /api/v1/programas/{programa} - Solo los datos; los modulos van por /modulos.
     */
    public function update(UpdateProgramaApiRequest $request, Programa $programa): ProgramaResource
    {
        $programa->update(Arr::only($request->validated(), self::CAMPOS));

        return $this->detalle($programa)
            ->additional(['message' => "Programa \"{$programa->nombre}\" actualizado."]);
    }

    /**
     * PUT /api/v1/programas/{programa}/modulos - Deja el programa con
     * exactamente esa lista de modulos y en ese orden (agregar, quitar, reordenar).
     */
    public function estructura(EstructuraProgramaApiRequest $request, Programa $programa): ProgramaResource
    {
        $this->sincronizarModulos->ejecutar($programa, $request->validated('modulos', []));

        return $this->detalle($programa)
            ->additional(['message' => "Estructura guardada: {$programa->modulosAsignados()} módulo(s)."]);
    }

    /**
     * PATCH /api/v1/programas/{programa}/estado
     */
    public function cambiarEstado(CambiarEstadoComercialRequest $request, Programa $programa, CambiarEstadoPrograma $cambiarEstado): ProgramaResource
    {
        $destino = $request->destino();
        $modulosAbiertos = $cambiarEstado->ejecutar($programa, $destino);

        $mensaje = "Programa ahora en estado {$destino->etiqueta()}."
            .($modulosAbiertos > 0 ? " También se abrieron {$modulosAbiertos} módulo(s) que estaban en borrador." : '');

        return $this->detalle($programa)->additional(['message' => $mensaje]);
    }

    /**
     * El programa con sus modulos en orden, marcando cuales tienen inscritos (RN 2.8).
     */
    private function detalle(Programa $programa): ProgramaResource
    {
        $programa->refresh()
            ->load(['modulos', 'cohortes' => fn ($q) => $q->withCount('grupos')])
            ->loadCount(['modulos', 'cohortes']);
        $conInscritos = $this->sincronizarModulos->modulosConInscritos($programa);

        $programa->modulos->each(
            fn (Modulo $modulo) => $modulo->setAttribute('tiene_inscritos', in_array($modulo->id, $conInscritos, true))
        );

        return new ProgramaResource($programa);
    }
}
