<?php

namespace Tests\Feature;

use App\Enums\EstadoCohorte;
use App\Enums\EstadoGrupo;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Modulo;
use App\Models\Programa;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * API de la oferta academica: solo lo abierto, para cualquiera con sesion.
 */
class ApiOfertaTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_el_estudiante_ve_solo_programas_y_modulos_abiertos(): void
    {
        $this->actuarComo(User::ROL_ESTUDIANTE);

        $programa = Programa::factory()->abierto()->create();
        $programa->modulos()->attach(Modulo::factory()->create(['horas' => 30])->id, ['orden' => 1]);
        Cohorte::factory()->create(['programa_id' => $programa->id, 'estado' => EstadoCohorte::Cancelado, 'fecha_inicio' => '2027-01-10']);
        Cohorte::factory()->create(['programa_id' => $programa->id, 'fecha_inicio' => '2027-03-01']);
        Programa::factory()->create();

        $modulo = Modulo::factory()->abierto()->create();
        $abierto = Grupo::factory()->enConvocatoria()->create(['modulo_id' => $modulo->id]);
        Grupo::factory()->create(['modulo_id' => $modulo->id, 'version' => 2, 'estado' => EstadoGrupo::Planificado]);
        Modulo::factory()->abierto()->create(['se_oferta_por_separado' => false]);

        $this->getJson('/api/v1/oferta')
            ->assertOk()
            ->assertJsonCount(1, 'programas')
            ->assertJsonPath('programas.0.id', $programa->id)
            ->assertJsonPath('programas.0.horas', 30)
            ->assertJsonPath('programas.0.proxima_cohorte', '2027-03-01')
            ->assertJsonCount(1, 'modulos')
            ->assertJsonPath('modulos.0.id', $modulo->id)
            ->assertJsonCount(1, 'modulos.0.grupos')
            ->assertJsonPath('modulos.0.grupos.0.id', $abierto->id);
    }

    public function test_sin_sesion_responde_401(): void
    {
        $this->getJson('/api/v1/oferta')->assertUnauthorized();
    }
}
