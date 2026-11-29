<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Datos de "Mi cuenta": los de la sesion mas los datos oficiales de solo lectura.
 *
 * @mixin User
 */
class CuentaResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            ...(new UsuarioSesionResource($this->resource))->toArray($request),
            'documento' => $this->documento,
            'correo_institucional' => $this->correo_institucional,
            'creado' => $this->created_at?->toIso8601String(),
        ];
    }
}
