<?php

namespace App\Http\Resources;

use App\Models\Permiso;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Permiso
 */
class PermisoResource extends JsonResource
{
    /**
     * @return array{id: int, clave: string, nombre: string, recurso: string, descripcion: ?string}
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'clave' => $this->clave,
            'nombre' => $this->nombre,
            'recurso' => $this->recurso,
            'descripcion' => $this->descripcion,
        ];
    }
}
