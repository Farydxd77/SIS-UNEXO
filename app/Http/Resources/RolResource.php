<?php

namespace App\Http\Resources;

use App\Http\Controllers\Api\V1\RolController;
use App\Models\Rol;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Rol
 */
class RolResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'etiqueta' => $this->etiqueta(),
            'descripcion' => $this->descripcion,
            'es_sistema' => in_array($this->nombre, RolController::ROLES_DEL_SISTEMA, true),
            'usuarios_count' => $this->whenCounted('usuarios'),
            'permisos' => $this->whenLoaded('permisos', fn () => $this->permisos->pluck('id')->values()->all()),
        ];
    }
}
