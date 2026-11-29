<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\RestablecerPasswordNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

/**
 * "¿Olvidaste tu contrasena?": enlace por correo y contrasena nueva.
 */
class PasswordOlvidadoTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_login_lleva_al_formulario_de_recuperacion(): void
    {
        $this->get(route('login'))->assertSee(route('password.request'));

        $this->get(route('password.request'))->assertOk();
    }

    public function test_un_usuario_activo_recibe_el_enlace_por_correo(): void
    {
        Notification::fake();
        $usuario = User::factory()->create(['email' => 'ana@example.com']);

        $this->post(route('password.email'), ['email' => 'ana@example.com'])
            ->assertSessionHas('exito');

        Notification::assertSentTo($usuario, RestablecerPasswordNotification::class);
    }

    public function test_un_usuario_desactivado_no_recibe_el_enlace_y_el_mensaje_no_lo_revela(): void
    {
        Notification::fake();
        User::factory()->inactivo()->create(['email' => 'ana@example.com']);

        $this->post(route('password.email'), ['email' => 'ana@example.com'])
            ->assertSessionHas('exito');

        Notification::assertNothingSent();
    }

    public function test_un_correo_que_no_existe_recibe_el_mismo_mensaje(): void
    {
        Notification::fake();

        $this->post(route('password.email'), ['email' => 'nadie@example.com'])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('exito');

        Notification::assertNothingSent();
    }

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

    public function test_con_un_token_valido_cambia_la_contrasena_y_quita_el_cambio_obligatorio(): void
    {
        $usuario = User::factory()->debeCambiarPassword()->create(['email' => 'ana@example.com']);
        $token = Password::createToken($usuario);

        $this->get(route('password.reset', ['token' => $token, 'email' => 'ana@example.com']))->assertOk();

        $this->post(route('password.store'), [
            'token' => $token,
            'email' => 'ana@example.com',
            'password' => 'NuevaClave123',
            'password_confirmation' => 'NuevaClave123',
        ])->assertRedirect(route('login'));

        $usuario->refresh();
        $this->assertTrue(Hash::check('NuevaClave123', $usuario->password));
        $this->assertFalse($usuario->debe_cambiar_password);
    }

    public function test_con_un_token_invalido_no_cambia_la_contrasena(): void
    {
        $usuario = User::factory()->create(['email' => 'ana@example.com', 'password' => 'ClaveVieja123']);

        $this->post(route('password.store'), [
            'token' => 'token-falso',
            'email' => 'ana@example.com',
            'password' => 'NuevaClave123',
            'password_confirmation' => 'NuevaClave123',
        ])->assertSessionHasErrors('email');

        $this->assertTrue(Hash::check('ClaveVieja123', $usuario->refresh()->password));
    }

    public function test_la_contrasena_nueva_debe_tener_8_caracteres_y_coincidir(): void
    {
        $usuario = User::factory()->create(['email' => 'ana@example.com']);
        $token = Password::createToken($usuario);

        $this->post(route('password.store'), [
            'token' => $token,
            'email' => 'ana@example.com',
            'password' => 'corta',
            'password_confirmation' => 'distinta',
        ])->assertSessionHasErrors('password');
    }
}
