<?php

namespace Tests\Concerns;

use App\Models\Rol;
use App\Models\User;
use Database\Seeders\PermisoSeeder;
use Laravel\Sanctum\Sanctum;

/**
 * Helpers para tests de la API: siembra la matriz RBAC real
 * (PermisoSeeder) y autentica usuarios por token Sanctum.
 */
trait CreaUsuariosConRol
{
    /**
     * @param  array<string, mixed>  $atributos
     */
    protected function crearUsuarioConRol(string $rol, array $atributos = []): User
    {
        if (! Rol::where('nombre', User::ROL_ADMINISTRADOR)->whereHas('permisos')->exists()) {
            $this->seed(PermisoSeeder::class);
        }

        $usuario = User::factory()->create($atributos);
        $usuario->update(['rol_id' => Rol::where('nombre', $rol)->value('id')]);

        return $usuario;
    }

    /**
     * @param  array<string, mixed>  $atributos
     */
    protected function actuarComo(string $rol, array $atributos = []): User
    {
        $usuario = $this->crearUsuarioConRol($rol, $atributos);
        Sanctum::actingAs($usuario);

        return $usuario;
    }
}
