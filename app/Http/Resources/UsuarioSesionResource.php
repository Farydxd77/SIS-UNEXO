<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Datos del usuario logueado que necesita el frontend React
 * para armar su sesion, su menu y sus guardas de rutas.
 *
 * @mixin User
 */
class UsuarioSesionResource extends JsonResource
{
    /**
     * @return array{id: int, nombre: string, apellidos: ?string, nombre_completo: string, email: string, telefono: ?string, debe_cambiar_password: bool, roles: array<int, string>, permisos: array<int, string>}
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->name,
            'apellidos' => $this->apellidos,
            'nombre_completo' => $this->nombre_completo,
            'email' => $this->email,
            'telefono' => $this->telefono,
            'debe_cambiar_password' => (bool) $this->debe_cambiar_password,
            'roles' => $this->roles->pluck('nombre')->values()->all(),
            'permisos' => $this->clavesPermiso(),
        ];
    }
}
