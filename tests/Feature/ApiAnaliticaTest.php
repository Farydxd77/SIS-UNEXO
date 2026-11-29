<?php

namespace Tests\Feature;

use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Models\Bitacora;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * Estadisticas del negocio y de accesos: GET /api/v1/analitica/resumen.
 */
class ApiAnaliticaTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_sin_permiso_de_analitica_responde_403(): void
    {
        $this->actuarComo(User::ROL_DOCENTE);

        $this->getJson('/api/v1/analitica/resumen')
            ->assertForbidden()
            ->assertJsonPath('message', 'No tienes permiso para acceder a este recurso.');
    }

    public function test_sin_sesion_responde_401(): void
    {
        $this->getJson('/api/v1/analitica/resumen')->assertUnauthorized();
    }

    public function test_el_admin_recibe_las_metricas_del_negocio(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $grupo = Grupo::factory()->create(['estado' => EstadoGrupo::EnConvocatoria, 'cupo_minimo' => 5, 'cupo_maximo' => 10]);
        Matricula::factory()->count(3)->create(['grupo_id' => $grupo->id]);
        Matricula::factory()->create(['grupo_id' => $grupo->id, 'estado' => EstadoMatricula::Anulada]);

        $respuesta = $this->getJson('/api/v1/analitica/resumen')->assertOk();

        $porEstado = collect($respuesta->json('negocio.matriculas_por_estado'))->pluck('total', 'estado');
        $this->assertSame(3, $porEstado['reservada']);
        $this->assertSame(1, $porEstado['anulada']);

        $porMes = collect($respuesta->json('negocio.matriculas_por_mes'));
        $this->assertCount(12, $porMes);
        $this->assertSame(['mes' => now()->format('Y-m'), 'total' => 4], $porMes->last());

        $respuesta->assertJsonPath('negocio.ocupacion_cupos.inscritos', 3)
            ->assertJsonPath('negocio.ocupacion_cupos.cupo_total', 10)
            ->assertJsonPath('kpis.matriculas_vigentes', 3);

        $gruposPorEstado = collect($respuesta->json('negocio.grupos_por_estado'))->pluck('total', 'estado');
        $this->assertSame(1, $gruposPorEstado['en_convocatoria']);

        $roles = collect($respuesta->json('negocio.usuarios_por_rol'))->pluck('total', 'rol');
        $this->assertSame(1, $roles['administrador']);
    }

    public function test_el_admin_recibe_las_metricas_de_accesos(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Bitacora::create(['evento' => Bitacora::EVENTO_LOGIN_FALLIDO, 'ip' => '1.2.3.4']);
        Bitacora::create(['evento' => Bitacora::EVENTO_LOGIN_EXITOSO, 'ip' => '1.2.3.4']);
        Bitacora::create(['evento' => Bitacora::EVENTO_ACCESO, 'recurso' => 'api.v1.recurso.de.prueba']);
        DB::table('visitas')->insert(['ruta' => '/oferta']);

        $respuesta = $this->getJson('/api/v1/analitica/resumen')->assertOk();

        $porDia = collect($respuesta->json('accesos.por_dia'));
        $this->assertCount(30, $porDia);
        $hoy = $porDia->last();
        $this->assertSame(now()->toDateString(), $hoy['fecha']);
        $this->assertSame(1, $hoy['logins_fallidos']);
        $this->assertSame(1, $hoy['logins_exitosos']);

        $respuesta->assertJsonPath('accesos.paginas_mas_visitadas.0.ruta', '/oferta')
            ->assertJsonPath('accesos.paginas_mas_visitadas.0.total', 1)
            ->assertJsonPath('accesos.recursos_mas_accedidos.0.recurso', 'api.v1.recurso.de.prueba');
    }
}
