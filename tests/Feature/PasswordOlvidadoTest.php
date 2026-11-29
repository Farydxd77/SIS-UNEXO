<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\RestablecerPasswordNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * "¿Olvidaste tu contrasena?": enlace por correo y contrasena nueva.
 */
class PasswordOlvidadoTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_correo_lleva_el_enlace_para_crear_la_contrasena(): void
    {
        $usuario = User::factory()->create(['email' => 'ana@example.com']);

        $correo = (new RestablecerPasswordNotification('token-abc'))->toMail($usuario);

        // Abre la pantalla de React para restablecer la contraseña.
        $this->assertSame(
            route('spa', ['ruta' => 'password/restablecer/token-abc']).'?email=ana%40example.com',
            $correo->actionUrl,
        );
    }
}
