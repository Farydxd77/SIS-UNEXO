<?php

namespace Tests\Feature;

use App\Enums\EstadoGrupo;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\Modulo;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * API de planificacion: ABM de grupos, horarios y choque de horario.
 */
class ApiGruposTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_el_docente_no_puede_gestionar_grupos(): void
    {
        $this->actuarComo(User::ROL_DOCENTE);
        $grupo = Grupo::factory()->create();

        $this->getJson('/api/v1/grupos')->assertForbidden();
        $this->postJson('/api/v1/grupos', [])->assertForbidden();
        $this->putJson("/api/v1/grupos/{$grupo->id}", [])->assertForbidden();
        $this->patchJson("/api/v1/grupos/{$grupo->id}/estado", ['estado' => 'cancelado'])->assertForbidden();
    }

    public function test_crea_un_grupo_con_horarios_y_version_automatica(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $modulo = Modulo::factory()->abierto()->create();
        Grupo::factory()->create(['modulo_id' => $modulo->id, 'version' => 3]);

        $this->postJson('/api/v1/grupos', $this->datosGrupo(['modulo_id' => $modulo->id]))
            ->assertCreated()
            ->assertJsonPath('data.version', 4)
            ->assertJsonPath('data.estado', 'planificado')
            ->assertJsonPath('data.horarios.0.hora_inicio', '19:00');
    }

    public function test_crear_grupo_valida_en_espanol(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->postJson('/api/v1/grupos', [
            'fecha_inicio' => '2027-03-10',
            'fecha_fin' => '2027-03-01',
            'cupo_minimo' => 0,
            'horarios' => [['dia_semana' => 1, 'hora_inicio' => '21:00', 'hora_fin' => '19:00']],
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.modulo_id.0', 'Elige el módulo del grupo.')
            ->assertJsonPath('errors.fecha_fin.0', 'La fecha de fin no puede ser anterior a la de inicio.')
            ->assertJsonPath('errors.cupo_minimo.0', 'El cupo mínimo debe ser al menos 1.')
            ->assertJsonValidationErrors(['horarios.0.hora_fin' => 'La hora de fin debe ser posterior a la de inicio.']);
    }

    public function test_no_se_crea_grupo_de_un_modulo_en_borrador(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $modulo = Modulo::factory()->create();

        $this->postJson('/api/v1/grupos', $this->datosGrupo(['modulo_id' => $modulo->id]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('modulo_id');
    }

    public function test_detecta_choque_de_horario_del_docente(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $docente = $this->crearUsuarioConRol(User::ROL_DOCENTE);
        $ocupado = Grupo::factory()->create(['docente_id' => $docente->id]);
        $ocupado->horarios()->create(['dia_semana' => 1, 'hora_inicio' => '19:00', 'hora_fin' => '21:00']);
        $grupo = Grupo::factory()->create(['modulo_id' => Modulo::factory()->abierto()]);

        $this->putJson("/api/v1/grupos/{$grupo->id}", $this->datosGrupo([
            'docente_id' => $docente->id,
            'horarios' => [['dia_semana' => 1, 'hora_inicio' => '20:00', 'hora_fin' => '22:00']],
        ]))
            ->assertUnprocessable()
            ->assertJsonPath('errors.horarios.0', "El docente ya dicta {$ocupado->fresh()->nombre_completo} los lunes de 19:00 a 21:00.");
    }

    public function test_edita_un_grupo_y_reemplaza_sus_horarios(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $docente = $this->crearUsuarioConRol(User::ROL_DOCENTE);
        $grupo = Grupo::factory()->create();
        $grupo->horarios()->create(['dia_semana' => 2, 'hora_inicio' => '08:00', 'hora_fin' => '10:00']);

        $this->getJson("/api/v1/grupos/{$grupo->id}/edicion")
            ->assertOk()
            ->assertJsonPath('data.horarios.0.dia_semana', 2);

        $this->putJson("/api/v1/grupos/{$grupo->id}", $this->datosGrupo(['docente_id' => $docente->id]))
            ->assertOk()
            ->assertJsonPath('data.docente_id', $docente->id);

        $this->assertSame([1], $grupo->horarios()->pluck('dia_semana')->map->value->all());
    }

    public function test_un_grupo_cancelado_no_se_edita(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $grupo = Grupo::factory()->create(['estado' => EstadoGrupo::Cancelado]);

        $this->putJson("/api/v1/grupos/{$grupo->id}", $this->datosGrupo())
            ->assertUnprocessable()
            ->assertJsonPath('message', 'El grupo está Cancelado: ya no se puede editar.');
    }

    public function test_cambiar_estado_respeta_las_reglas(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $grupo = Grupo::factory()->create();

        $this->patchJson("/api/v1/grupos/{$grupo->id}/estado", ['estado' => 'en_convocatoria'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Para pasar a convocatoria el grupo necesita fechas y al menos un horario.');

        $grupo->horarios()->create(['dia_semana' => 1, 'hora_inicio' => '19:00', 'hora_fin' => '21:00']);

        $this->patchJson("/api/v1/grupos/{$grupo->id}/estado", ['estado' => 'en_convocatoria'])
            ->assertOk()
            ->assertJsonPath('data.estado', 'en_convocatoria');
    }

    public function test_un_grupo_con_inscritos_no_se_elimina(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $grupo = Grupo::factory()->enConvocatoria()->create();
        Matricula::factory()->create(['grupo_id' => $grupo->id]);

        $this->deleteJson("/api/v1/grupos/{$grupo->id}")->assertUnprocessable();
        $this->assertModelExists($grupo);
    }

    public function test_filtra_el_listado_por_estado(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Grupo::factory()->create();
        $enConvocatoria = Grupo::factory()->enConvocatoria()->create();

        $this->getJson('/api/v1/grupos?estado=en_convocatoria')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $enConvocatoria->id);

        $this->getJson('/api/v1/grupos?estado=inventado')
            ->assertUnprocessable()
            ->assertJsonPath('errors.estado.0', 'El estado no es válido.');
    }

    /**
     * @param  array<string, mixed>  $extra
     * @return array<string, mixed>
     */
    private function datosGrupo(array $extra = []): array
    {
        return [
            'fecha_inicio' => '2027-03-01',
            'fecha_fin' => '2027-03-28',
            'cupo_minimo' => 20,
            'cupo_maximo' => 30,
            'horarios' => [['dia_semana' => 1, 'hora_inicio' => '19:00', 'hora_fin' => '21:00']],
            ...$extra,
        ];
    }
}
