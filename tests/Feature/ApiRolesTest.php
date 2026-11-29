<?php

namespace Tests\Feature;

use App\Models\Permiso;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * API de roles y matriz de acceso (permiso roles.gestionar).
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
        $this->putJson("/api/v1/roles/{$rol->id}/permisos", ['permisos' => []])->assertForbidden();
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

    public function test_la_matriz_agrupa_permisos_por_recurso_y_lista_los_de_cada_rol(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $respuesta = $this->getJson('/api/v1/roles/matriz')->assertOk();

        $pagos = collect($respuesta->json('recursos'))->firstWhere('recurso', 'pagos');
        $this->assertEqualsCanonicalizing(['pagos.gestionar', 'pagos.propios'], array_column($pagos['permisos'], 'clave'));

        $admin = collect($respuesta->json('roles'))->firstWhere('nombre', User::ROL_ADMINISTRADOR);
        $this->assertCount(Permiso::count(), $admin['permisos']);
    }

    public function test_sincronizar_permisos_cambia_lo_que_el_rol_puede_hacer(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $docente = $this->crearUsuarioConRol(User::ROL_DOCENTE);
        $rolDocente = Rol::where('nombre', User::ROL_DOCENTE)->firstOrFail();
        $ids = Permiso::whereIn('clave', ['cuenta.gestionar', 'bitacora.ver'])->pluck('id')->all();

        $this->putJson("/api/v1/roles/{$rolDocente->id}/permisos", ['permisos' => $ids])
            ->assertOk()
            ->assertJsonCount(2, 'data.permisos');

        $this->assertEqualsCanonicalizing(['bitacora.ver', 'cuenta.gestionar'], $docente->fresh()->clavesPermiso());
    }

    public function test_sincronizar_rechaza_permisos_inexistentes_o_ausentes(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $rol = Rol::where('nombre', User::ROL_DOCENTE)->firstOrFail();

        $this->putJson("/api/v1/roles/{$rol->id}/permisos", ['permisos' => [999999]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['permisos.0' => 'Uno de los permisos seleccionados no existe.']);

        $this->putJson("/api/v1/roles/{$rol->id}/permisos", [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['permisos' => 'Debes enviar la lista de permisos del rol.']);
    }

    public function test_el_administrador_no_puede_perder_la_gestion_de_roles(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $rolAdmin = Rol::where('nombre', User::ROL_ADMINISTRADOR)->firstOrFail();
        $sinGestionRoles = Permiso::where('clave', '!=', 'roles.gestionar')->pluck('id')->all();

        $this->putJson("/api/v1/roles/{$rolAdmin->id}/permisos", ['permisos' => $sinGestionRoles])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['permisos']);

        $this->assertTrue($rolAdmin->permisos()->where('clave', 'roles.gestionar')->exists());
    }
}
