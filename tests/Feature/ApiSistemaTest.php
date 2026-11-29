<?php

namespace Tests\Feature;

use App\Models\Bitacora;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * RBAC (menu dinamico), bitacora de auditoria y contador de visitas.
 */
class ApiSistemaTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_el_menu_sale_de_la_base_segun_los_permisos_del_rol(): void
    {
        $this->actuarComo(User::ROL_ESTUDIANTE);

        $rutas = collect($this->getJson('/api/v1/menu')->assertOk()->json('data'))->pluck('ruta');

        $this->assertContains('/pagos', $rutas);
        $this->assertNotContains('/usuarios', $rutas);
        $this->assertNotContains('/bitacora', $rutas);
    }

    public function test_el_administrador_ve_el_menu_de_administracion(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $rutas = collect($this->getJson('/api/v1/menu')->json('data'))->pluck('ruta');

        $this->assertContains('/usuarios', $rutas);
        $this->assertContains('/bitacora', $rutas);
    }

    public function test_la_sesion_incluye_los_permisos(): void
    {
        $this->actuarComo(User::ROL_DOCENTE);

        $permisos = $this->getJson('/api/v1/auth/yo')->json('data.permisos');

        $this->assertContains('notas.registrar', $permisos);
        $this->assertNotContains('usuarios.gestionar', $permisos);
    }

    public function test_sin_permiso_la_bitacora_responde_403_y_queda_registrado(): void
    {
        $docente = $this->actuarComo(User::ROL_DOCENTE);

        $this->getJson('/api/v1/bitacora')->assertForbidden();

        $this->assertDatabaseHas('bitacora', [
            'user_id' => $docente->id,
            'evento' => Bitacora::EVENTO_ACCESO_DENEGADO,
            'recurso' => 'api.v1.bitacora.index',
            'codigo_estado' => 403,
        ]);
    }

    public function test_login_exitoso_y_fallido_quedan_en_la_bitacora_con_ip(): void
    {
        $usuario = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE, ['email' => 'eva@unexo.test', 'password' => 'secreta123']);

        $this->postJson('/api/v1/auth/login', ['email' => 'eva@unexo.test', 'password' => 'mala'], ['REMOTE_ADDR' => '10.0.0.7'])
            ->assertUnprocessable();
        $this->postJson('/api/v1/auth/login', ['email' => 'eva@unexo.test', 'password' => 'secreta123'])
            ->assertOk();

        $this->assertDatabaseHas('bitacora', ['evento' => Bitacora::EVENTO_LOGIN_FALLIDO, 'email' => 'eva@unexo.test', 'ip' => '10.0.0.7']);
        $this->assertDatabaseHas('bitacora', ['evento' => Bitacora::EVENTO_LOGIN_EXITOSO, 'user_id' => $usuario->id]);
    }

    public function test_el_admin_consulta_la_bitacora_y_su_resumen(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Bitacora::create(['evento' => Bitacora::EVENTO_LOGIN_FALLIDO, 'email' => 'x@x.test', 'ip' => '1.2.3.4']);

        $this->getJson('/api/v1/bitacora?evento=login_fallido')
            ->assertOk()
            ->assertJsonPath('data.0.ip', '1.2.3.4');

        $this->getJson('/api/v1/bitacora/resumen')
            ->assertOk()
            ->assertJsonPath('logins_fallidos', 1)
            ->assertJsonPath('ips_con_mas_fallos.0.ip', '1.2.3.4');
    }

    public function test_filtro_de_evento_invalido_responde_en_espanol(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->getJson('/api/v1/bitacora?evento=hackeo')
            ->assertUnprocessable()
            ->assertJsonPath('errors.evento.0', 'El tipo de evento no es válido.');
    }

    public function test_el_trigger_acumula_las_visitas_por_pagina(): void
    {
        $this->postJson('/api/v1/visitas', ['ruta' => '/oferta'])->assertCreated()->assertJsonPath('total', 1);
        $this->postJson('/api/v1/visitas', ['ruta' => '/oferta'])->assertJsonPath('total', 2);
        $this->postJson('/api/v1/visitas', ['ruta' => '/cohortes/15'])->assertJsonPath('ruta', '/cohortes/:id');

        $this->assertSame(2, (int) DB::table('contador_paginas')->where('ruta', '/oferta')->value('total'));
        $this->assertSame(3, DB::table('visitas')->count());
    }

    public function test_la_visita_exige_una_ruta_valida(): void
    {
        $this->postJson('/api/v1/visitas', ['ruta' => 'sin-barra'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.ruta.0', 'La ruta debe empezar con "/".');
    }

    public function test_un_usuario_desactivado_pierde_el_acceso_aunque_tenga_token(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR, ['activo' => false]);

        $this->getJson('/api/v1/bitacora')->assertUnauthorized();
    }
}
