<?php

namespace App\Http\Resources;

use App\Enums\EstadoCuota;
use App\Models\PlanPago;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin PlanPago
 */
class PlanPagoResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $cuotas = $this->whenLoaded('cuotas');

        return [
            'id' => $this->id,
            'concepto' => $this->concepto,
            'monto_total' => (float) $this->monto_total,
            'cantidad_cuotas' => $this->cantidad_cuotas,
            'frecuencia' => $this->frecuencia,
            'fecha_inicio' => $this->fecha_inicio?->toDateString(),
            'estado' => $this->estado->value,
            'matricula_id' => $this->matricula_id,
            'monto_pagado' => $this->relationLoaded('cuotas')
                ? (float) $this->cuotas->where('estado', EstadoCuota::Pagada)->sum('monto')
                : null,
            'cuotas_pagadas' => $this->relationLoaded('cuotas')
                ? $this->cuotas->where('estado', EstadoCuota::Pagada)->count()
                : null,
            'usuario' => $this->whenLoaded('usuario', fn () => [
                'id' => $this->usuario->id,
                'nombre_completo' => $this->usuario->nombre_completo,
                'email' => $this->usuario->email,
            ]),
            'cuotas' => CuotaResource::collection($cuotas),
            'creado' => $this->created_at?->toIso8601String(),
        ];
    }
}
