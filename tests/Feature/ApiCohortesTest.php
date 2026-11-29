<?php

namespace Tests\Feature;

use App\Enums\EstadoCohorte;
use App\Enums\EstadoGrupo;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Horario;
use App\Models\Modulo;
use App\Models\Programa;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * API de planificacion: cohortes, generacion de grupos y asignacion masiva.
 */
class ApiCohortesTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_el_docente_no_puede_gestionar_cohortes(): void
    {
        $this->actuarComo(User::ROL_DOCENTE);
        $cohorte = Cohorte::factory()->create();

        $this->getJson('/api/v1/cohortes')->assertForbidden();
        $this->postJson('/api/v1/cohortes', [])->assertForbidden();
        $this->putJson("/api/v1/cohortes/{$cohorte->id}/asignacion", ['grupos' => []])->assertForbidden();
        $this->getJson('/api/v1/planificacion/opciones')->assertForbidden();
    }

    public function test_crear_una_cohorte_genera_un_grupo_por_modulo_con_fechas_encadenadas(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = $this->programaAbiertoCon(3);

        $this->postJson('/api/v1/cohortes', [
            'programa_id' => $programa->id,
            'nombre' => 'DAE - Versión 3, Marzo 2027',
            'fecha_inicio' => '2027-03-01',
            'semanas_por_modulo' => 4,
        ])
            ->assertCreated()
            ->assertJsonPath('data.grupos_count', 3)
            ->assertJsonPath('data.estado', 'planificado')
            ->assertJsonPath('data.fecha_fin', '2027-05-23');

        $fechas = Cohorte::firstOrFail()->grupos()->orderBy('fecha_inicio')->pluck('fecha_inicio')
            ->map->toDateString()->all();
        $this->assertSame(['2027-03-01', '2027-03-29', '2027-04-26'], $fechas);
    }

    public function test_crear_cohorte_valida_en_espanol(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->postJson('/api/v1/cohortes', [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.programa_id.0', 'Elige el programa de la cohorte.')
            ->assertJsonPath('errors.fecha_inicio.0', 'La fecha de inicio es obligatoria.')
            ->assertJsonPath('errors.semanas_por_modulo.0', 'Indica cuantas semanas dura cada módulo.');
    }

    public function test_no_se_crea_cohorte_de_un_programa_en_borrador(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = $this->programaAbiertoCon(2);
        $programa->update(['estado_comercial' => 'borrador']);

        $this->postJson('/api/v1/cohortes', [
            'programa_id' => $programa->id,
            'nombre' => 'X',
            'fecha_inicio' => '2027-03-01',
            'semanas_por_modulo' => 4,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('programa_id');

        $this->assertSame(0, Cohorte::count());
    }

    public function test_lista_vigentes_e_historial_por_separado(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $vigente = Cohorte::factory()->create(['estado' => EstadoCohorte::Planificado]);
        $finalizada = Cohorte::factory()->create(['estado' => EstadoCohorte::Finalizado]);

        $this->getJson('/api/v1/cohortes')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vigente->id)
            ->assertJsonPath('totales.historial', 1);

        $this->getJson('/api/v1/cohortes?vista=historial')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $finalizada->id);
    }

    public function test_el_detalle_incluye_sus_grupos(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        [$cohorte, $grupos] = $this->cohorteConDosGrupos();

        $this->getJson("/api/v1/cohortes/{$cohorte->id}")
            ->assertOk()
            ->assertJsonCount(2, 'data.grupos')
            ->assertJsonPath('data.grupos.0.id', $grupos[0]->id)
            ->assertJsonPath('resumen.total_grupos', 2);
    }

    public function test_el_detalle_trae_color_de_estado_y_resumen_de_horario(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        [$cohorte, $grupos] = $this->cohorteConDosGrupos();
        Horario::factory()->create(['grupo_id' => $grupos[0]->id]);

        $this->getJson("/api/v1/cohortes/{$cohorte->id}")
            ->assertOk()
            ->assertJsonPath('data.estado_color', 'secondary')
            ->assertJsonPath('data.historico', false)
            ->assertJsonPath('data.transiciones.0.color', 'info')
            ->assertJsonPath('data.grupos.0.estado_color', 'secondary')
            ->assertJsonPath('data.grupos.0.resumen_horario', 'Lun 19:00-21:00')
            ->assertJsonPath('data.grupos.1.resumen_horario', '');
    }

    public function test_las_opciones_de_filtro_incluyen_programas_en_borrador_y_docentes_inactivos(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $borrador = Programa::factory()->create();
        $inactivo = $this->crearUsuarioConRol(User::ROL_DOCENTE, ['activo' => false]);

        $respuesta = $this->getJson('/api/v1/planificacion/opciones')->assertOk();

        $this->assertContains($borrador->id, array_column($respuesta->json('todos_los_programas'), 'id'));
        $this->assertNotContains($borrador->id, array_column($respuesta->json('programas'), 'id'));
        $this->assertContains($inactivo->id, array_column($respuesta->json('todos_los_docentes'), 'id'));
        $this->assertNotContains($inactivo->id, array_column($respuesta->json('docentes'), 'id'));
    }

    public function test_editar_cohorte_solo_cambia_el_nombre(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $cohorte = Cohorte::factory()->create();

        $this->putJson("/api/v1/cohortes/{$cohorte->id}", ['nombre' => ''])
            ->assertUnprocessable()
            ->assertJsonPath('errors.nombre.0', 'El nombre de la edición es obligatorio.');

        $this->putJson("/api/v1/cohortes/{$cohorte->id}", ['nombre' => 'Nuevo nombre'])->assertOk();
        $this->assertSame('Nuevo nombre', $cohorte->fresh()->nombre);
    }

    public function test_cancelar_la_cohorte_cancela_sus_grupos(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        [$cohorte, $grupos] = $this->cohorteConDosGrupos();

        $this->patchJson("/api/v1/cohortes/{$cohorte->id}/estado", ['estado' => 'cancelado'])
            ->assertOk()
            ->assertJsonPath('data.estado', 'cancelado');

        $this->assertSame(EstadoGrupo::Cancelado, $grupos[0]->fresh()->estado);
    }

    public function test_una_transicion_de_estado_invalida_se_rechaza(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $cohorte = Cohorte::factory()->create(['estado' => EstadoCohorte::Planificado]);

        $this->patchJson("/api/v1/cohortes/{$cohorte->id}/estado", ['estado' => 'finalizado'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'No se puede pasar la cohorte de Planificado a Finalizado.');
    }

    public function test_la_asignacion_guarda_todos_los_grupos_y_abre_convocatoria(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $docente = $this->crearUsuarioConRol(User::ROL_DOCENTE);
        [$cohorte, $grupos] = $this->cohorteConDosGrupos();

        $this->getJson("/api/v1/cohortes/{$cohorte->id}/asignacion")
            ->assertOk()
            ->assertJsonCount(2, 'grupos');

        $this->putJson("/api/v1/cohortes/{$cohorte->id}/asignacion", [
            'abrir_convocatoria' => true,
            'grupos' => [
                $grupos[0]->id => $this->fila($docente, 'https://meet.google.com/aaa-bbbb-ccc'),
                $grupos[1]->id => $this->fila($docente, 'https://meet.google.com/ddd-eeee-fff'),
            ],
        ])
            ->assertOk()
            ->assertJsonPath('abiertos', 2);

        $this->assertSame($docente->id, $grupos[1]->fresh()->docente_id);
        $this->assertSame(EstadoGrupo::EnConvocatoria, $grupos[0]->fresh()->estado);
        $this->assertSame(EstadoCohorte::EnConvocatoria, $cohorte->fresh()->estado);
    }

    public function test_si_una_fila_de_la_asignacion_falla_no_se_guarda_ninguna(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $docente = $this->crearUsuarioConRol(User::ROL_DOCENTE);
        [$cohorte, $grupos] = $this->cohorteConDosGrupos();

        $this->putJson("/api/v1/cohortes/{$cohorte->id}/asignacion", ['grupos' => [
            $grupos[0]->id => $this->fila($docente, 'https://meet.google.com/aaa-bbbb-ccc'),
            $grupos[1]->id => $this->fila($docente, 'https://meet.google.com/aaa-bbbb-ccc'),
        ]])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'No se guardó nada: revisa los grupos marcados en rojo.')
            ->assertJsonValidationErrors("grupos.{$grupos[1]->id}.enlace_meet");

        $this->assertNull($grupos[0]->fresh()->docente_id);
        $this->assertSame(0, $grupos[0]->horarios()->count());
    }

    public function test_la_asignacion_reporta_el_error_de_cada_fila_de_horario(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        [$cohorte, $grupos] = $this->cohorteConDosGrupos();

        $this->putJson("/api/v1/cohortes/{$cohorte->id}/asignacion", ['grupos' => [
            $grupos[0]->id => ['horarios' => [['dia_semana' => 1, 'hora_inicio' => '21:00', 'hora_fin' => '19:00']]],
        ]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(["grupos.{$grupos[0]->id}.horarios.0.hora_fin" => 'La hora de fin debe ser posterior a la de inicio.']);
    }

    private function programaAbiertoCon(int $modulos): Programa
    {
        $programa = Programa::factory()->abierto()->create(['cantidad_modulos' => $modulos]);

        for ($i = 1; $i <= $modulos; $i++) {
            $programa->modulos()->attach(Modulo::factory()->abierto()->create()->id, ['orden' => $i]);
        }

        return $programa;
    }

    /**
     * @return array{0: Cohorte, 1: Collection<int, Grupo>}
     */
    private function cohorteConDosGrupos(): array
    {
        $cohorte = Cohorte::factory()->create();
        $grupos = Grupo::factory()->count(2)->sequence(
            ['modulo_id' => Modulo::factory(), 'fecha_inicio' => '2027-03-01', 'fecha_fin' => '2027-03-28'],
            ['modulo_id' => Modulo::factory(), 'fecha_inicio' => '2027-03-29', 'fecha_fin' => '2027-04-25'],
        )->create(['cohorte_id' => $cohorte->id]);

        foreach ($grupos as $orden => $grupo) {
            $cohorte->programa->modulos()->attach($grupo->modulo_id, ['orden' => $orden + 1]);
        }

        return [$cohorte, $grupos];
    }

    /**
     * @return array<string, mixed>
     */
    private function fila(User $docente, string $meet): array
    {
        return [
            'docente_id' => $docente->id,
            'enlace_meet' => $meet,
            'horarios' => [
                ['dia_semana' => 1, 'hora_inicio' => '19:00', 'hora_fin' => '21:00'],
                ['dia_semana' => 3, 'hora_inicio' => '19:00', 'hora_fin' => '21:00'],
            ],
        ];
    }
}
