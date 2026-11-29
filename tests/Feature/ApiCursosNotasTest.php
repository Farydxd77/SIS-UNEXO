<?php

namespace Tests\Feature;

use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Enums\ResultadoMatricula;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * API de "Mis cursos", detalle de grupo y registro de notas.
 */
class ApiCursosNotasTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_mis_cursos_separa_lo_que_cursa_de_lo_que_imparte(): void
    {
        $docente = $this->actuarComo(User::ROL_DOCENTE);
        $impartido = Grupo::factory()->enConvocatoria()->create(['docente_id' => $docente->id]);
        Grupo::factory()->create(['docente_id' => $docente->id, 'estado' => EstadoGrupo::Cancelado]);
        Grupo::factory()->enConvocatoria()->create();

        $this->getJson('/api/v1/cursos')
            ->assertOk()
            ->assertJsonCount(0, 'cursando')
            ->assertJsonCount(1, 'impartiendo')
            ->assertJsonPath('impartiendo.0.grupo.id', $impartido->id);
    }

    public function test_el_alumno_ve_sus_cursos_sin_los_anulados_ni_ajenos(): void
    {
        $alumno = $this->actuarComo(User::ROL_ESTUDIANTE);
        $suyo = Matricula::factory()->activa()->create(['user_id' => $alumno->id]);
        Matricula::factory()->create(['user_id' => $alumno->id, 'estado' => EstadoMatricula::Anulada]);
        Matricula::factory()->activa()->create();

        $this->getJson('/api/v1/cursos')
            ->assertOk()
            ->assertJsonCount(1, 'cursando')
            ->assertJsonPath('cursando.0.grupo.id', $suyo->grupo_id)
            ->assertJsonPath('cursando.0.categoria', 'Módulo suelto')
            ->assertJsonCount(0, 'impartiendo');

        $this->getJson('/api/v1/cursos?filtro=raro')
            ->assertJsonValidationErrors(['filtro' => 'El filtro no es válido.']);
    }

    public function test_el_alumno_ve_el_detalle_de_su_grupo_sin_la_lista_de_alumnos(): void
    {
        $alumno = $this->actuarComo(User::ROL_ESTUDIANTE);
        $grupo = Grupo::factory()->enConvocatoria()->conMeet()->create();
        Matricula::factory()->activa()->create(['user_id' => $alumno->id, 'grupo_id' => $grupo->id]);

        $this->getJson("/api/v1/cursos/{$grupo->id}")
            ->assertOk()
            ->assertJsonPath('data.puede_ver_alumnos', false)
            ->assertJsonPath('data.alumnos', [])
            ->assertJsonPath('data.enlace_meet', $grupo->enlace_meet)
            ->assertJsonPath('data.mi_matricula.estado', 'activa')
            ->assertJsonPath('data.es_admin', false)
            ->assertJsonPath('data.admin', null);
    }

    public function test_el_admin_recibe_transiciones_y_donde_reubicar_de_un_grupo_cancelado(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $cancelado = Grupo::factory()->create(['estado' => EstadoGrupo::Cancelado]);
        $destino = Grupo::factory()->enConvocatoria()->create(['modulo_id' => $cancelado->modulo_id, 'version' => 2]);
        Matricula::factory()->create(['grupo_id' => $cancelado->id, 'estado' => EstadoMatricula::Anulada]);

        $this->getJson("/api/v1/cursos/{$cancelado->id}")
            ->assertOk()
            ->assertJsonPath('data.estado_color', 'danger')
            ->assertJsonPath('data.admin.transiciones', [])
            ->assertJsonPath('data.admin.puede_eliminarse', false)
            ->assertJsonPath('data.admin.alternativas.0.id', $destino->id)
            ->assertJsonPath('data.alumnos.0.acciones.reubicar', true)
            ->assertJsonPath('data.alumnos.0.acciones.activar', false);

        $this->getJson("/api/v1/cursos/{$destino->id}")
            ->assertJsonPath('data.admin.admite_inscripciones', true)
            ->assertJsonPath('data.admin.transiciones.0.valor', EstadoGrupo::Habilitado->value)
            ->assertJsonPath('data.admin.puede_eliminarse', true)
            ->assertJsonPath('data.admin.alternativas', []);
    }

    public function test_mis_cursos_solo_da_el_meet_al_alumno_activo(): void
    {
        $alumno = $this->actuarComo(User::ROL_ESTUDIANTE);
        $grupo = Grupo::factory()->enConvocatoria()->conMeet()->create();
        $matricula = Matricula::factory()->create(['user_id' => $alumno->id, 'grupo_id' => $grupo->id]);

        $this->getJson('/api/v1/cursos')
            ->assertJsonPath('cursando.0.grupo.enlace_meet', null)
            ->assertJsonPath('cursando.0.matricula.vigente', true);

        $matricula->update(['estado' => EstadoMatricula::Activa]);

        $this->getJson('/api/v1/cursos')->assertJsonPath('cursando.0.grupo.enlace_meet', $grupo->enlace_meet);
    }

    public function test_un_alumno_reservado_no_ve_el_meet(): void
    {
        $alumno = $this->actuarComo(User::ROL_ESTUDIANTE);
        $grupo = Grupo::factory()->enConvocatoria()->conMeet()->create();
        Matricula::factory()->create(['user_id' => $alumno->id, 'grupo_id' => $grupo->id]);

        $this->getJson("/api/v1/cursos/{$grupo->id}")
            ->assertOk()
            ->assertJsonPath('data.enlace_meet', null);
    }

    public function test_un_grupo_ajeno_responde_403(): void
    {
        $grupo = Grupo::factory()->enConvocatoria()->create();

        $this->actuarComo(User::ROL_ESTUDIANTE);
        $this->getJson("/api/v1/cursos/{$grupo->id}")->assertForbidden();

        $this->actuarComo(User::ROL_DOCENTE);
        $this->getJson("/api/v1/cursos/{$grupo->id}")->assertForbidden();
    }

    public function test_el_docente_ve_sus_alumnos(): void
    {
        $docente = $this->actuarComo(User::ROL_DOCENTE);
        $grupo = Grupo::factory()->create(['docente_id' => $docente->id, 'estado' => EstadoGrupo::EnCurso]);
        Matricula::factory()->activa()->count(2)->create(['grupo_id' => $grupo->id]);

        $this->getJson("/api/v1/cursos/{$grupo->id}")
            ->assertOk()
            ->assertJsonPath('data.puede_ver_alumnos', true)
            ->assertJsonPath('data.puede_registrar_notas', true)
            ->assertJsonCount(2, 'data.alumnos');
    }

    public function test_el_docente_carga_notas_y_al_completar_todas_se_finalizan(): void
    {
        $docente = $this->actuarComo(User::ROL_DOCENTE);
        $grupo = Grupo::factory()->create(['docente_id' => $docente->id, 'estado' => EstadoGrupo::EnCurso]);
        [$primera, $segunda] = Matricula::factory()->activa()->count(2)->create(['grupo_id' => $grupo->id]);

        $this->getJson("/api/v1/cursos/{$grupo->id}/notas")
            ->assertOk()
            ->assertJsonCount(2, 'data.matriculas')
            ->assertJsonPath('data.nota_minima', ResultadoMatricula::NOTA_MINIMA_APROBACION);

        $this->putJson("/api/v1/cursos/{$grupo->id}/notas", ['notas' => [$primera->id => 80, $segunda->id => null]])
            ->assertOk()
            ->assertJsonPath('guardadas', 1)
            ->assertJsonPath('finalizadas', 0);

        $this->putJson("/api/v1/cursos/{$grupo->id}/notas", ['notas' => [$segunda->id => 30]])
            ->assertOk()
            ->assertJsonPath('finalizadas', 2);

        $this->assertSame(ResultadoMatricula::Aprobado, $primera->fresh()->resultado);
        $this->assertSame(ResultadoMatricula::Reprobado, $segunda->fresh()->resultado);
        $this->assertSame(EstadoMatricula::Finalizada, $segunda->fresh()->estado);
    }

    public function test_la_nota_debe_estar_entre_0_y_100(): void
    {
        $docente = $this->actuarComo(User::ROL_DOCENTE);
        $grupo = Grupo::factory()->create(['docente_id' => $docente->id, 'estado' => EstadoGrupo::EnCurso]);
        $matricula = Matricula::factory()->activa()->create(['grupo_id' => $grupo->id]);

        $this->putJson("/api/v1/cursos/{$grupo->id}/notas", ['notas' => [$matricula->id => 101]])
            ->assertJsonValidationErrors(["notas.{$matricula->id}" => 'Cada nota debe estar entre 0 y 100.']);

        $this->assertNull($matricula->fresh()->nota_final);
    }

    public function test_un_docente_ajeno_no_ve_ni_carga_notas(): void
    {
        $grupo = Grupo::factory()->create(['estado' => EstadoGrupo::EnCurso, 'docente_id' => $this->crearUsuarioConRol(User::ROL_DOCENTE)->id]);
        $matricula = Matricula::factory()->activa()->create(['grupo_id' => $grupo->id]);

        $this->actuarComo(User::ROL_DOCENTE);

        $this->getJson("/api/v1/cursos/{$grupo->id}/notas")->assertForbidden();
        $this->putJson("/api/v1/cursos/{$grupo->id}/notas", ['notas' => [$matricula->id => 90]])->assertForbidden();

        $this->assertNull($matricula->fresh()->nota_final);
    }

    public function test_el_estudiante_no_tiene_acceso_a_las_notas(): void
    {
        $alumno = $this->actuarComo(User::ROL_ESTUDIANTE);
        $grupo = Grupo::factory()->create(['estado' => EstadoGrupo::EnCurso]);
        Matricula::factory()->activa()->create(['user_id' => $alumno->id, 'grupo_id' => $grupo->id]);

        $this->getJson("/api/v1/cursos/{$grupo->id}/notas")->assertForbidden();
    }

    public function test_las_notas_solo_se_cargan_en_curso_o_finalizado(): void
    {
        $docente = $this->actuarComo(User::ROL_DOCENTE);
        $grupo = Grupo::factory()->enConvocatoria()->create(['docente_id' => $docente->id]);

        $this->getJson("/api/v1/cursos/{$grupo->id}/notas")
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Las notas se cargan cuando el grupo está en curso o finalizado (ahora: En convocatoria).');
    }

    public function test_el_admin_corrige_una_nota_ya_finalizada(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $grupo = Grupo::factory()->create(['estado' => EstadoGrupo::Finalizado]);
        $matricula = Matricula::factory()->create(['grupo_id' => $grupo->id, 'estado' => EstadoMatricula::Finalizada, 'nota_final' => 40]);

        $this->getJson("/api/v1/cursos/{$grupo->id}/notas")->assertJsonPath('data.matriculas.0.editable', true);
        $this->putJson("/api/v1/cursos/{$grupo->id}/notas", ['notas' => [$matricula->id => 75]])->assertOk();

        $this->assertEquals(75, $matricula->fresh()->nota_final);
    }
}
