<?php

namespace Tests\Feature;

use App\Enums\EstadoCohorte;
use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Horario;
use App\Models\Matricula;
use App\Models\Modulo;
use App\Models\Programa;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * Pagina principal publica, area personal segun el rol y panel general.
 */
class ApiInicioTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_la_pagina_principal_es_publica_y_solo_muestra_la_oferta_abierta(): void
    {
        $abierto = Programa::factory()->abierto()->create(['nombre' => 'Programa Abierto']);
        Programa::factory()->create(['nombre' => 'Programa Borrador']);
        Cohorte::factory()->create(['programa_id' => $abierto->id, 'nombre' => 'Próxima', 'estado' => EstadoCohorte::EnConvocatoria]);
        Cohorte::factory()->create(['programa_id' => $abierto->id, 'nombre' => 'Terminada', 'estado' => EstadoCohorte::Finalizado]);

        $this->getJson('/api/v1/publico/inicio')
            ->assertOk()
            ->assertJsonCount(1, 'programas')
            ->assertJsonPath('programas.0.nombre', 'Programa Abierto')
            ->assertJsonCount(1, 'proximas_cohortes')
            ->assertJsonPath('proximas_cohortes.0.nombre', 'Próxima')
            ->assertJsonPath('proximas_cohortes.0.fecha_inicio', '01/03/2027');
    }

    public function test_el_area_personal_exige_sesion(): void
    {
        $this->getJson('/api/v1/area-personal')->assertUnauthorized();
    }

    public function test_sin_rol_recibe_la_vista_de_aviso(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/v1/area-personal')
            ->assertOk()
            ->assertExactJson(['vista' => 'sin-rol']);
    }

    public function test_el_estudiante_ve_sus_cursos_y_el_meet_solo_con_matricula_activa(): void
    {
        $this->travelTo('2026-10-05');
        $alumno = $this->actuarComo(User::ROL_ESTUDIANTE);

        $activo = $this->grupoEnCurso('Módulo Activo');
        $reservado = $this->grupoEnCurso('Módulo Reservado');
        Matricula::factory()->activa()->create(['user_id' => $alumno->id, 'grupo_id' => $activo->id]);
        Matricula::factory()->create(['user_id' => $alumno->id, 'grupo_id' => $reservado->id, 'estado' => EstadoMatricula::Reservada]);

        $respuesta = $this->getJson('/api/v1/area-personal')
            ->assertOk()
            ->assertJsonPath('vista', 'estudiante')
            ->assertJsonPath('en_curso_total', 2)
            ->assertJsonPath('calendario.hoy', 5);

        $enlaces = collect($respuesta->json('en_curso'))->pluck('enlace_meet', 'nombre');
        $this->assertSame('https://meet.google.com/abc-defg-hij', $enlaces['Módulo Activo']);
        $this->assertNull($enlaces['Módulo Reservado']);

        // El lunes 5 hay clase de los dos grupos.
        $this->assertSame('lunes, 5 de octubre', $respuesta->json('linea_tiempo.0.dia'));
        $this->assertCount(2, $respuesta->json('linea_tiempo.0.sesiones'));
    }

    public function test_el_docente_ve_sus_grupos_y_las_notas_pendientes(): void
    {
        $docente = $this->actuarComo(User::ROL_DOCENTE);
        $grupo = $this->grupoEnCurso('Módulo Dictado', ['docente_id' => $docente->id]);
        Matricula::factory()->activa()->create(['grupo_id' => $grupo->id]);
        $this->grupoEnCurso('Módulo Ajeno');

        $this->getJson('/api/v1/area-personal')
            ->assertOk()
            ->assertJsonPath('vista', 'docente')
            ->assertJsonCount(1, 'grupos_actuales')
            ->assertJsonPath('grupos_actuales.0.modulo', 'Módulo Dictado')
            ->assertJsonPath('grupos_actuales.0.enlace_meet', 'https://meet.google.com/abc-defg-hij')
            ->assertJsonPath('por_calificar.0.pendientes', 1);
    }

    public function test_el_panel_general_es_solo_para_quien_ve_la_analitica(): void
    {
        $this->actuarComo(User::ROL_ESTUDIANTE);

        $this->getJson('/api/v1/panel-general')->assertForbidden();
    }

    public function test_el_administrador_ve_las_cifras_y_los_pendientes(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Programa::factory()->create(['nombre' => 'Programa a medias', 'cantidad_modulos' => 3]);
        Grupo::factory()->enConvocatoria()->create();

        $this->getJson('/api/v1/panel-general')
            ->assertOk()
            ->assertJsonPath('cifras.programas', 1)
            ->assertJsonPath('pendientes.programas_en_borrador.0.nombre', 'Programa a medias')
            ->assertJsonPath('pendientes.programas_en_borrador.0.faltan', 3)
            ->assertJsonCount(1, 'grupos_en_convocatoria')
            ->assertJsonPath('grupos_en_convocatoria.0.listo_para_habilitar', false);
    }

    /**
     * Grupo en curso del 21/09 al 18/10/2026 con clase los lunes y Meet.
     *
     * @param  array<string, mixed>  $atributos
     */
    private function grupoEnCurso(string $modulo, array $atributos = []): Grupo
    {
        $grupo = Grupo::factory()->create([
            'modulo_id' => Modulo::factory()->create(['nombre' => $modulo])->id,
            'fecha_inicio' => '2026-09-21',
            'fecha_fin' => '2026-10-18',
            'estado' => EstadoGrupo::EnCurso,
            'enlace_meet' => 'https://meet.google.com/abc-defg-hij',
            ...$atributos,
        ]);
        Horario::factory()->create(['grupo_id' => $grupo->id]);

        return $grupo;
    }
}
