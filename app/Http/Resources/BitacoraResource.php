<?php

namespace App\Http\Resources;

use App\Models\Bitacora;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Bitacora
 */
class BitacoraResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'evento' => $this->evento,
            'usuario' => $this->usuario?->nombre_completo,
            'email' => $this->email ?? $this->usuario?->email,
            'ip' => $this->ip,
            'user_agent' => $this->user_agent,
            'metodo' => $this->metodo,
            'recurso' => $this->recurso,
            'codigo_estado' => $this->codigo_estado,
            'fecha' => $this->created_at?->toIso8601String(),
        ];
    }
}
