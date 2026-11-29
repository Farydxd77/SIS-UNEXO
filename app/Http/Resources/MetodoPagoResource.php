<?php

namespace App\Http\Resources;

use App\Models\MetodoPago;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin MetodoPago
 */
class MetodoPagoResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tipo' => $this->tipo->value,
            'tipo_etiqueta' => $this->tipo->etiqueta(),
            'alias' => $this->alias,
            'descripcion' => $this->descripcion(),
            'marca' => $this->marca,
            'ultimos_digitos' => $this->ultimos_digitos,
            'titular' => $this->titular,
            'mes_vencimiento' => $this->mes_vencimiento,
            'anio_vencimiento' => $this->anio_vencimiento,
            'predeterminado' => $this->predeterminado,
            'activo' => $this->activo,
            'creado' => $this->created_at?->toIso8601String(),
        ];
    }
}
