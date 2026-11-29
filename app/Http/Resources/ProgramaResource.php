<?php

namespace App\Http\Resources;

use App\Enums\EstadoComercial;
use App\Models\Cohorte;
use App\Models\Programa;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Programa del catalogo tal como lo gestiona el administrador.
 *
 * @mixin Programa
 */
class ProgramaResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'codigo' => $this->codigo,
            'nombre' => $this->nombre,
            'descripcion' => $this->descripcion,
            'precio_contado' => $this->precio_contado === null ? null : (float) $this->precio_contado,
            'cantidad_modulos' => $this->cantidad_modulos,
            'estado_comercial' => $this->estado_comercial->value,
            'estado_etiqueta' => $this->estado_comercial->etiqueta(),
            'estado_color' => $this->estado_comercial->color(),
            'transiciones' => array_map(
                fn (EstadoComercial $estado) => ['valor' => $estado->value, 'etiqueta' => $estado->etiqueta(), 'color' => $estado->color()],
                $this->estado_comercial->transicionesPermitidas(),
            ),
            'datos_faltantes' => $this->datosFaltantes(),
            'modulos_count' => $this->whenCounted('modulos'),
            'cohortes_count' => $this->whenCounted('cohortes'),
            // Llegan ordenados por programa_modulo.orden (orderByPivot en la relacion).
            'modulos' => ModuloResource::collection($this->whenLoaded('modulos')),
            'cohortes' => $this->whenLoaded('cohortes', fn () => $this->cohortes->map(fn (Cohorte $cohorte) => [
                'id' => $cohorte->id,
                'nombre' => $cohorte->nombre,
                'estado_etiqueta' => $cohorte->estado->etiqueta(),
                'estado_color' => $cohorte->estado->color(),
                'fecha_inicio' => $cohorte->fecha_inicio?->format('d/m/Y'),
                'grupos_count' => (int) $cohorte->grupos_count,
            ])->values()),
        ];
    }
}
