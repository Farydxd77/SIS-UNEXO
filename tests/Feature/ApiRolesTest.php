<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * API de roles (permiso roles.gestionar) y matriz de acceso de config/acceso.php.
 */
class ApiRolesTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_un_docente_recibe_403_en_roles_y_matriz(): void
    {
        $this->actuarComo(User::ROL_DOCENTE);
        $rol = Rol::where('nombre', User::ROL_ESTUDIANTE)->firstOrFail();

        $this->getJson('/api/v1/roles')->assertForbidden();
        $this->postJson('/api/v1/roles', ['nombre' => 'x'])->assertForbidden();
        $this->deleteJson("/api/v1/roles/{$rol->id}")->assertForbidden();
        $this->getJson('/api/v1/roles/matriz')->assertForbidden();
    }

    public function test_crud_de_un_rol_nuevo(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $id = $this->postJson('/api/v1/roles', ['nombre' => 'secretaria', 'descripcion' => 'Atiende inscripciones'])
            ->assertCreated()
            ->assertJsonPath('data.es_sistema', false)
            ->json('data.id');

        $this->putJson("/api/v1/roles/{$id}", ['nombre' => 'recepcion'])->assertOk()->assertJsonPath('data.nombre', 'recepcion');

        $this->getJson('/api/v1/roles')->assertOk()->assertJsonCount(4, 'data');

        $this->deleteJson("/api/v1/roles/{$id}")->assertOk();
        $this->assertDatabaseMissing('roles', ['id' => $id]);
    }

    public function test_la_validacion_de_roles_responde_en_espanol(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->postJson('/api/v1/roles', ['nombre' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nombre' => 'El nombre del rol es obligatorio.']);

        $this->postJson('/api/v1/roles', ['nombre' => User::ROL_DOCENTE])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nombre' => 'Ya existe un rol con ese nombre.']);
    }

    public function test_no_se_renombra_ni_se_borra_un_rol_del_sistema(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $estudiante = Rol::where('nombre', User::ROL_ESTUDIANTE)->firstOrFail();

        $this->putJson("/api/v1/roles/{$estudiante->id}", ['nombre' => 'alumno'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nombre' => 'No se puede renombrar un rol del sistema.']);

        $this->putJson("/api/v1/roles/{$estudiante->id}", ['nombre' => User::ROL_ESTUDIANTE, 'descripcion' => 'Nueva'])->assertOk();

        $this->deleteJson("/api/v1/roles/{$estudiante->id}")->assertConflict();
        $this->assertDatabaseHas('roles', ['id' => $estudiante->id]);
    }

    public function test_no_se_borra_un_rol_asignado_a_alguien(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $rol = Rol::create(['nombre' => 'auditor']);
        User::factory()->create()->update(['rol_id' => $rol->id]);

        $this->deleteJson("/api/v1/roles/{$rol->id}")
            ->assertConflict()
            ->assertJsonPath('message', 'No se puede borrar el rol "auditor": hay usuarios que lo tienen asignado.');

        $this->assertDatabaseHas('roles', ['id' => $rol->id]);
    }

    public function test_las_opciones_de_rol_incluyen_la_descripcion_para_el_formulario_de_usuario(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $rol = Rol::create(['nombre' => 'auditor', 'descripcion' => 'Revisa los pagos']);

        $opcion = collect($this->getJson('/api/v1/roles/opciones')->assertOk()->json('data'))->firstWhere('id', $rol->id);

        $this->assertSame(['id' => $rol->id, 'nombre' => 'auditor', 'etiqueta' => $rol->etiqueta(), 'descripcion' => 'Revisa los pagos'], $opcion);
    }

    public function test_la_matriz_sale_de_la_configuracion_agrupada_por_recurso(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $respuesta = $this->getJson('/api/v1/roles/matriz')->assertOk();

        $pagos = collect($respuesta->json('recursos'))->firstWhere('recurso', 'pagos');
        $this->assertEqualsCanonicalizing(['pagos.gestionar', 'pagos.propios'], array_column($pagos['permisos'], 'clave'));

        $roles = collect($respuesta->json('roles'))->keyBy('nombre');
        $this->assertContains('usuarios.gestionar', $roles[User::ROL_ADMINISTRADOR]['permisos']);
        $this->assertNotContains('pagos.propios', $roles[User::ROL_ADMINISTRADOR]['permisos']);
        $this->assertContains('notas.registrar', $roles[User::ROL_DOCENTE]['permisos']);
        $this->assertNotContains('usuarios.gestionar', $roles[User::ROL_DOCENTE]['permisos']);
    }

    public function test_un_rol_nuevo_no_tiene_permisos_hasta_definirlos_en_la_configuracion(): void
    {
        $this->crearUsuarioConRol(User::ROL_ADMINISTRADOR);
        $usuario = User::factory()->create(['rol_id' => Rol::create(['nombre' => 'auditor'])->id]);

        $this->assertSame([], $usuario->clavesPermiso());
    }
}
