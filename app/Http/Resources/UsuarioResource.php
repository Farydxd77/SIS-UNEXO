<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Usuario visto desde la administracion (modulo de usuarios).
 *
 * @mixin User
 */
class UsuarioResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->name,
            'apellidos' => $this->apellidos,
            'nombre_completo' => $this->nombre_completo,
            'documento' => $this->documento,
            'email' => $this->email,
            'correo_institucional' => $this->correo_institucional,
            'telefono' => $this->telefono,
            'activo' => (bool) $this->activo,
            'debe_cambiar_password' => (bool) $this->debe_cambiar_password,
            'roles' => $this->whenLoaded('roles', fn () => $this->roles
                ->map(fn ($rol) => ['id' => $rol->id, 'nombre' => $rol->nombre])
                ->values()
                ->all()),
            'grupos_como_docente_count' => $this->whenCounted('gruposComoDocente'),
            'matriculas_count' => $this->whenCounted('matriculas'),
            'creado' => $this->created_at?->toIso8601String(),
        ];
    }
}
