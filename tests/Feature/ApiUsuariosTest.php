<?php

namespace Tests\Feature;

use App\Models\Permiso;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * API de gestion de usuarios (permiso usuarios.gestionar).
 */
class ApiUsuariosTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_un_docente_recibe_403_en_todas_las_rutas_de_usuarios(): void
    {
        $this->actuarComo(User::ROL_DOCENTE);
        $otro = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);

        $this->getJson('/api/v1/usuarios')->assertForbidden();
        $this->postJson('/api/v1/usuarios', [])->assertForbidden();
        $this->putJson("/api/v1/usuarios/{$otro->id}", [])->assertForbidden();
        $this->postJson("/api/v1/usuarios/{$otro->id}/desactivar")->assertForbidden();
        $this->postJson("/api/v1/usuarios/{$otro->id}/restablecer-password")->assertForbidden();
        $this->getJson('/api/v1/roles/opciones')->assertForbidden();
    }

    public function test_sin_token_responde_401(): void
    {
        $this->getJson('/api/v1/usuarios')->assertUnauthorized();
    }

    public function test_el_listado_filtra_por_busqueda_rol_y_estado(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $buscado = $this->crearUsuarioConRol(User::ROL_DOCENTE, ['name' => 'Zoilo', 'documento' => '5550001']);
        $this->crearUsuarioConRol(User::ROL_ESTUDIANTE, ['name' => 'Otro', 'activo' => false]);
        $idDocente = Rol::where('nombre', User::ROL_DOCENTE)->value('id');

        $this->getJson('/api/v1/usuarios?buscar=5550001')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $buscado->id)
            ->assertJsonPath('data.0.roles.0.nombre', User::ROL_DOCENTE);

        $this->getJson("/api/v1/usuarios?rol={$idDocente}")->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/usuarios?estado=0')->assertJsonCount(1, 'data')->assertJsonPath('data.0.nombre', 'Otro');
        $this->getJson('/api/v1/usuarios?estado=x')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['estado' => 'El estado debe ser activo o inactivo.']);
    }

    public function test_crea_un_usuario_con_su_rol_y_contrasena_temporal(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->postJson('/api/v1/usuarios', $this->datosValidos())
            ->assertCreated()
            ->assertJsonPath('data.email', 'nuevo@test.com')
            ->assertJsonPath('data.roles.0.nombre', User::ROL_DOCENTE);

        $creado = User::where('email', 'nuevo@test.com')->firstOrFail();
        $this->assertTrue($creado->debe_cambiar_password);
        $this->assertTrue($creado->esDocente());
        $this->assertTrue(Hash::check('password123', $creado->password));
    }

    public function test_la_validacion_de_creacion_responde_en_espanol(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR, ['documento' => '999', 'email' => 'repetido@test.com']);

        $this->postJson('/api/v1/usuarios', $this->datosValidos([
            'name' => '',
            'documento' => '999',
            'email' => 'repetido@test.com',
            'password_confirmation' => 'otra',
            'roles' => [],
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'name' => 'El nombre es obligatorio.',
                'documento' => 'Ya existe un usuario con ese documento.',
                'email' => 'Ese correo ya está registrado.',
                'password' => 'Las contraseñas no coinciden.',
                'roles' => 'El usuario debe tener un rol (RN 1.3).',
            ]);
    }

    public function test_editar_cambia_el_rol_y_conserva_la_contrasena_si_va_vacia(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $usuario = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE, ['password' => 'original123']);

        $this->putJson("/api/v1/usuarios/{$usuario->id}", $this->datosEdicion($usuario, ['password' => '', 'name' => 'Renombrado']))
            ->assertOk()
            ->assertJsonPath('data.nombre', 'Renombrado')
            ->assertJsonPath('data.roles.0.nombre', User::ROL_DOCENTE);

        $this->assertTrue(Hash::check('original123', $usuario->fresh()->password));
    }

    public function test_no_se_puede_quitar_el_rol_al_ultimo_administrador_activo(): void
    {
        $admin = $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->putJson("/api/v1/usuarios/{$admin->id}", $this->datosEdicion($admin))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['roles' => 'No se puede quitar el rol de administrador ni desactivar al último administrador activo del sistema.']);

        $this->assertTrue($admin->fresh()->esAdministrador());
    }

    public function test_no_puedo_desactivarme_a_mi_mismo(): void
    {
        $admin = $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->postJson("/api/v1/usuarios/{$admin->id}/desactivar")
            ->assertConflict()
            ->assertJsonPath('message', 'No puedes desactivar tu propia cuenta.');

        $this->assertTrue($admin->fresh()->activo);
    }

    public function test_no_se_puede_desactivar_al_ultimo_administrador_activo(): void
    {
        $this->actuarComo(User::ROL_DOCENTE);
        Rol::where('nombre', User::ROL_DOCENTE)->firstOrFail()
            ->permisos()->attach(Permiso::where('clave', 'usuarios.gestionar')->value('id'));
        $unicoAdmin = $this->crearUsuarioConRol(User::ROL_ADMINISTRADOR);

        $this->postJson("/api/v1/usuarios/{$unicoAdmin->id}/desactivar")
            ->assertConflict()
            ->assertJsonPath('message', 'No se puede desactivar al último administrador activo del sistema.');

        $this->assertTrue($unicoAdmin->fresh()->activo);
    }

    public function test_desactivar_es_baja_logica_revoca_tokens_y_se_puede_reactivar(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $usuario = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);
        $usuario->createToken('spa');

        $this->postJson("/api/v1/usuarios/{$usuario->id}/desactivar")->assertOk()->assertJsonPath('data.activo', false);
        $this->assertDatabaseHas('users', ['id' => $usuario->id, 'activo' => false]);
        $this->assertSame(0, $usuario->tokens()->count());

        $this->postJson("/api/v1/usuarios/{$usuario->id}/activar")->assertOk()->assertJsonPath('data.activo', true);
    }

    public function test_restablecer_password_devuelve_una_temporal_valida(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $usuario = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);

        $temporal = $this->postJson("/api/v1/usuarios/{$usuario->id}/restablecer-password")
            ->assertOk()
            ->json('password_temporal');

        $usuario->refresh();
        $this->assertTrue(Hash::check($temporal, $usuario->password));
        $this->assertTrue($usuario->debe_cambiar_password);
    }

    public function test_el_detalle_y_las_opciones_de_roles(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $usuario = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);

        $this->getJson("/api/v1/usuarios/{$usuario->id}")
            ->assertOk()
            ->assertJsonPath('data.documento', $usuario->documento)
            ->assertJsonPath('data.matriculas_count', 0);

        $this->getJson('/api/v1/roles/opciones')->assertOk()->assertJsonCount(3, 'data');
    }

    /**
     * @param  array<string, mixed>  $cambios
     * @return array<string, mixed>
     */
    private function datosValidos(array $cambios = []): array
    {
        return array_merge([
            'name' => 'Nuevo',
            'apellidos' => 'Usuario Test',
            'documento' => '87654321',
            'email' => 'nuevo@test.com',
            'telefono' => '77799999',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'activo' => true,
            'roles' => [Rol::where('nombre', User::ROL_DOCENTE)->value('id')],
        ], $cambios);
    }

    /**
     * @param  array<string, mixed>  $cambios
     * @return array<string, mixed>
     */
    private function datosEdicion(User $usuario, array $cambios = []): array
    {
        return array_merge([
            'name' => $usuario->name,
            'apellidos' => $usuario->apellidos,
            'documento' => $usuario->documento,
            'email' => $usuario->email,
            'telefono' => $usuario->telefono,
            'activo' => true,
            'roles' => [Rol::where('nombre', User::ROL_DOCENTE)->value('id')],
        ], $cambios);
    }
}
