<?php

namespace Tests\Feature;

use App\Http\Controllers\Api\V1\PasswordOlvidadoApiController;
use App\Models\User;
use App\Notifications\RestablecerPasswordNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * "Mi cuenta": datos, telefono, cambio de contrasena y recuperacion por correo.
 */
class ApiCuentaTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_sin_permiso_de_cuenta_responde_403(): void
    {
        $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/v1/cuenta')->assertForbidden();
        $this->putJson('/api/v1/cuenta', ['telefono' => '70000000'])->assertForbidden();
        $this->putJson('/api/v1/cuenta/password', [])->assertForbidden();
    }

    public function test_ve_sus_datos(): void
    {
        $usuario = $this->actuarComo(User::ROL_ESTUDIANTE, ['documento' => '1234567']);

        $this->getJson('/api/v1/cuenta')
            ->assertOk()
            ->assertJsonPath('data.email', $usuario->email)
            ->assertJsonPath('data.documento', '1234567')
            ->assertJsonPath('data.roles.0', 'estudiante');
    }

    public function test_solo_actualiza_el_telefono(): void
    {
        $usuario = $this->actuarComo(User::ROL_ESTUDIANTE, ['email' => 'eva@unexo.test', 'name' => 'Eva']);

        $this->putJson('/api/v1/cuenta', ['telefono' => '+591 70012345', 'email' => 'otro@unexo.test', 'name' => 'Hack'])
            ->assertOk()
            ->assertJsonPath('data.telefono', '+591 70012345')
            ->assertJsonPath('message', 'Teléfono actualizado.');

        $usuario->refresh();
        $this->assertSame('eva@unexo.test', $usuario->email);
        $this->assertSame('Eva', $usuario->name);
    }

    public function test_el_telefono_se_valida_en_espanol(): void
    {
        $this->actuarComo(User::ROL_DOCENTE);

        $this->putJson('/api/v1/cuenta', ['telefono' => ''])
            ->assertUnprocessable()
            ->assertJsonPath('errors.telefono.0', 'El teléfono es obligatorio.');

        $this->putJson('/api/v1/cuenta', ['telefono' => 'abc'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.telefono.0', 'El teléfono solo admite números, espacios y los signos + - ( ).');
    }

    public function test_cambia_la_contrasena_y_cumple_el_cambio_obligatorio(): void
    {
        $usuario = $this->actuarComo(User::ROL_ESTUDIANTE, ['password' => 'anterior123', 'debe_cambiar_password' => true]);

        $this->putJson('/api/v1/cuenta/password', [
            'password_actual' => 'anterior123',
            'password' => 'nuevaClave9',
            'password_confirmation' => 'nuevaClave9',
        ])->assertOk()->assertJsonPath('message', 'Contraseña actualizada correctamente.');

        $usuario->refresh();
        $this->assertTrue(Hash::check('nuevaClave9', $usuario->password));
        $this->assertFalse($usuario->debe_cambiar_password);
    }

    public function test_el_cambio_de_contrasena_valida_en_espanol(): void
    {
        $this->actuarComo(User::ROL_ESTUDIANTE, ['password' => 'anterior123']);

        $this->putJson('/api/v1/cuenta/password', [
            'password_actual' => 'equivocada',
            'password' => 'otraClave99',
            'password_confirmation' => 'distinta99',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password_actual.0', 'La contraseña actual no es correcta.')
            ->assertJsonPath('errors.password.0', 'Las contraseñas nuevas no coinciden.');

        $this->putJson('/api/v1/cuenta/password', [
            'password_actual' => 'anterior123',
            'password' => 'corta',
            'password_confirmation' => 'corta',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'La nueva contraseña debe tener al menos 8 caracteres.');
    }

    public function test_solicitar_enlace_responde_igual_exista_o_no_el_correo(): void
    {
        $this->registrarRutasPublicas();
        Notification::fake();
        $usuario = User::factory()->create(['email' => 'ana@unexo.test']);
        $mensaje = 'Si el correo está registrado, te llegará un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.';

        $this->postJson('/api/v1/auth/password/olvidada', ['email' => 'ana@unexo.test'])->assertOk()->assertJsonPath('message', $mensaje);
        $this->postJson('/api/v1/auth/password/olvidada', ['email' => 'nadie@unexo.test'])->assertOk()->assertJsonPath('message', $mensaje);
        $this->postJson('/api/v1/auth/password/olvidada', ['email' => 'no-es-correo'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo no tiene un formato válido.');

        Notification::assertSentToTimes($usuario, RestablecerPasswordNotification::class, 1);
    }

    public function test_restablece_la_contrasena_con_el_token_y_rechaza_uno_invalido(): void
    {
        $this->registrarRutasPublicas();
        $usuario = User::factory()->debeCambiarPassword()->create(['email' => 'ana@unexo.test']);
        $token = Password::createToken($usuario);
        $datos = ['email' => 'ana@unexo.test', 'password' => 'nuevaClave9', 'password_confirmation' => 'nuevaClave9'];

        $this->postJson('/api/v1/auth/password/restablecer', [...$datos, 'token' => 'invalido'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El enlace no es válido o ya venció. Pide uno nuevo.');

        $this->postJson('/api/v1/auth/password/restablecer', [...$datos, 'token' => $token])->assertOk();

        $usuario->refresh();
        $this->assertTrue(Hash::check('nuevaClave9', $usuario->password));
        $this->assertFalse($usuario->debe_cambiar_password);
    }

    /**
     * Las rutas publicas las registra el coordinador en routes/api.php;
     * si aun no estan, se montan aqui para probar el controlador.
     */
    private function registrarRutasPublicas(): void
    {
        if (Route::has('api.v1.auth.password.solicitar')) {
            return;
        }

        Route::prefix('api/v1')->middleware('api')->group(function () {
            Route::post('auth/password/olvidada', [PasswordOlvidadoApiController::class, 'solicitar'])->name('api.v1.auth.password.solicitar');
            Route::post('auth/password/restablecer', [PasswordOlvidadoApiController::class, 'restablecer'])->name('api.v1.auth.password.restablecer');
        });
        Route::getRoutes()->refreshNameLookups();
    }
}
