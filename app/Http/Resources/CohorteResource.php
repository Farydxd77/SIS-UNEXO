<?php

namespace App\Http\Resources;

use App\Enums\EstadoCohorte;
use App\Models\Cohorte;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Cohorte (edicion de un programa) para la planificacion operativa.
 *
 * @mixin Cohorte
 */
class CohorteResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'programa' => $this->whenLoaded('programa', fn () => [
                'id' => $this->programa->id,
                'codigo' => $this->programa->codigo,
                'nombre' => $this->programa->nombre,
            ]),
            'fecha_inicio' => $this->fecha_inicio?->toDateString(),
            'fecha_fin' => $this->fecha_fin?->toDateString(),
            'estado' => $this->estado->value,
            'estado_etiqueta' => $this->estado->etiqueta(),
            'estado_color' => $this->estado->color(),
            'historico' => $this->estado->esHistorico(),
            'transiciones' => array_map(fn (EstadoCohorte $estado) => [
                'valor' => $estado->value,
                'etiqueta' => $estado->etiqueta(),
                'color' => $estado->color(),
            ], $this->estado->transicionesPermitidas()),
            'grupos_count' => $this->whenCounted('grupos'),
            'matriculas_count' => $this->whenHas('matriculas_count', fn () => (int) $this->matriculas_count),
            'aprobadas_count' => $this->whenHas('aprobadas_count', fn () => (int) $this->aprobadas_count),
            'grupos' => GrupoPlanificacionResource::collection($this->whenLoaded('grupos')),
        ];
    }
}
