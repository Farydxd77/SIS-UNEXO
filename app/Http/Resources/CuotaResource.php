<?php

namespace App\Http\Resources;

use App\Models\Cuota;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Cuota
 */
class CuotaResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'numero' => $this->numero,
            'monto' => (float) $this->monto,
            'fecha_vencimiento' => $this->fecha_vencimiento?->toDateString(),
            'estado' => $this->estado->value,
            'pagada_en' => $this->pagada_en?->toIso8601String(),
        ];
    }
}
