<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Autenticacion por token del frontend React: /api/v1/auth/*.
 */
class ApiAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_correcto_devuelve_token_y_roles(): void
    {
        $usuario = User::factory()->create(['email' => 'ana@unexo.test', 'password' => 'secreta123']);
        $usuario->roles()->sync([Rol::create(['nombre' => User::ROL_DOCENTE])->id]);

        $respuesta = $this->postJson('/api/v1/auth/login', [
            'email' => 'ana@unexo.test',
            'password' => 'secreta123',
        ]);

        $respuesta->assertOk()
            ->assertJsonPath('usuario.email', 'ana@unexo.test')
            ->assertJsonPath('usuario.roles', [User::ROL_DOCENTE])
            ->assertJsonStructure(['token']);

        $this->getJson('/api/v1/auth/yo', ['Authorization' => 'Bearer '.$respuesta->json('token')])
            ->assertOk()
            ->assertJsonPath('data.id', $usuario->id);
    }

    public function test_contrasena_incorrecta_responde_422_en_espanol(): void
    {
        User::factory()->create(['email' => 'ana@unexo.test', 'password' => 'secreta123']);

        $this->postJson('/api/v1/auth/login', ['email' => 'ana@unexo.test', 'password' => 'otra'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Las credenciales no son correctas o la cuenta está desactivada.');
    }

    public function test_cuenta_desactivada_no_recibe_token(): void
    {
        User::factory()->create(['email' => 'ana@unexo.test', 'password' => 'secreta123', 'activo' => false]);

        $this->postJson('/api/v1/auth/login', ['email' => 'ana@unexo.test', 'password' => 'secreta123'])
            ->assertUnprocessable()
            ->assertJsonMissingPath('token');
    }

    public function test_campos_vacios_devuelven_mensajes_en_espanol(): void
    {
        $this->postJson('/api/v1/auth/login', [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo es obligatorio.')
            ->assertJsonPath('errors.password.0', 'La contraseña es obligatoria.');
    }

    public function test_sin_token_no_se_obtiene_el_usuario(): void
    {
        $this->getJson('/api/v1/auth/yo')->assertUnauthorized();
    }

    public function test_logout_revoca_el_token_actual(): void
    {
        $usuario = User::factory()->create();
        $token = $usuario->createToken('spa')->plainTextToken;

        $this->postJson('/api/v1/auth/logout', [], ['Authorization' => 'Bearer '.$token])->assertOk();

        $this->assertSame(0, $usuario->tokens()->count());
    }

    public function test_la_spa_responde_en_cualquier_subruta(): void
    {
        $this->get('/app/oferta')->assertOk()->assertSee('id="app"', false);
    }
}
