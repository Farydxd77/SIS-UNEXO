<?php

namespace Tests\Feature;

use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * API de gestion de matriculas del administrador (Modulo 4).
 */
class ApiMatriculasGestionTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Mail::fake();
    }

    public function test_solo_quien_gestiona_matriculas_accede(): void
    {
        $this->actuarComo(User::ROL_DOCENTE);

        $this->getJson('/api/v1/matriculas')->assertForbidden();
        $this->postJson('/api/v1/inscripciones', [])->assertForbidden();
    }

    public function test_sin_sesion_responde_401(): void
    {
        $this->getJson('/api/v1/matriculas')->assertUnauthorized();
    }

    public function test_lista_filtra_por_busqueda_y_estado(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $ana = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE, ['name' => 'Ana', 'apellidos' => 'Rios']);
        $beto = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE, ['name' => 'Beto', 'apellidos' => 'Paz']);
        Matricula::factory()->activa()->create(['user_id' => $ana->id]);
        Matricula::factory()->create(['user_id' => $beto->id]);

        $this->getJson('/api/v1/matriculas?buscar=rios')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.estudiante.id', $ana->id)
            ->assertJsonPath('data.0.acciones.retirar', true);

        $this->getJson('/api/v1/matriculas?estado=reservada')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.estudiante.id', $beto->id)
            ->assertJsonPath('data.0.acciones.activar', true);

        $this->getJson('/api/v1/matriculas?estado=otra')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['estado' => 'El estado de matrícula no es válido.']);
    }

    public function test_inscribe_persona_nueva_a_un_grupo_suelto(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $grupo = Grupo::factory()->enConvocatoria()->create();

        $this->postJson('/api/v1/inscripciones', [
            'documento' => '99887766',
            'name' => 'Ana',
            'apellidos' => 'Rios',
            'email' => 'ana@example.com',
            'telefono' => '70000000',
            'tipo' => 'grupo',
            'grupo_id' => $grupo->id,
            'acepto_requisitos' => true,
        ])
            ->assertCreated()
            ->assertJsonPath('estudiante.documento', '99887766')
            ->assertJsonPath('message', fn (string $mensaje) => str_contains($mensaje, 'Se creó su cuenta con la contraseña temporal: '));

        $ana = User::where('documento', '99887766')->firstOrFail();
        $this->assertTrue($ana->esEstudiante());
        $this->assertSame(EstadoMatricula::Activa, $ana->matriculas()->sole()->estado);
    }

    public function test_inscribir_a_una_cohorte_crea_una_matricula_por_grupo(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $alumno = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);
        $cohorte = Cohorte::factory()->create();
        Grupo::factory()->count(2)->enConvocatoria()->create(['cohorte_id' => $cohorte->id]);

        $this->postJson('/api/v1/inscripciones', [
            'documento' => $alumno->documento,
            'tipo' => 'cohorte',
            'cohorte_id' => $cohorte->id,
            'acepto_requisitos' => true,
        ])->assertCreated();

        $this->assertSame(2, $alumno->matriculas()->count());
        $this->getJson('/api/v1/matriculas')->assertJsonPath('data.0.programa_completo', true);
    }

    public function test_la_inscripcion_valida_en_espanol(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->postJson('/api/v1/inscripciones', ['documento' => 'nuevo-123', 'tipo' => 'grupo'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'grupo_id' => 'Elige el grupo.',
                'acepto_requisitos' => 'La persona debe aceptar los requisitos del módulo para inscribirse.',
                'name' => 'La persona no está registrada: el nombre es obligatorio.',
                'email' => 'La persona no está registrada: el correo es obligatorio.',
            ]);
    }

    public function test_una_regla_de_negocio_rota_responde_422_con_el_motivo(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $alumno = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);
        $grupo = Grupo::factory()->create(['estado' => EstadoGrupo::Planificado]);

        $this->postJson('/api/v1/inscripciones', [
            'documento' => $alumno->documento,
            'tipo' => 'grupo',
            'grupo_id' => $grupo->id,
            'acepto_requisitos' => true,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('message', fn (string $mensaje) => str_starts_with($mensaje, 'No se realizó la inscripción.'));

        $this->assertSame(0, Matricula::count());
    }

    public function test_activar_retirar_con_motivo_y_transicion_invalida(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $matricula = Matricula::factory()->create();

        $this->patchJson("/api/v1/matriculas/{$matricula->id}/retirar", ['motivo_retiro' => 'Se mudó de ciudad'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'No se puede pasar la matrícula de Reservada a Retirada.');

        $this->patchJson("/api/v1/matriculas/{$matricula->id}/activar")
            ->assertOk()
            ->assertJsonPath('data.estado', 'activa');

        $this->patchJson("/api/v1/matriculas/{$matricula->id}/retirar", [])
            ->assertJsonValidationErrors(['motivo_retiro' => 'El retiro exige un motivo.']);

        $this->patchJson("/api/v1/matriculas/{$matricula->id}/retirar", ['motivo_retiro' => 'Se mudó de ciudad'])
            ->assertOk()
            ->assertJsonPath('data.estado', 'retirada');

        $this->assertSame('Se mudó de ciudad', $matricula->fresh()->motivo_retiro);
    }

    public function test_anular_una_matricula_vigente(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $matricula = Matricula::factory()->activa()->create();

        $this->patchJson("/api/v1/matriculas/{$matricula->id}/anular")->assertOk();

        $this->assertSame(EstadoMatricula::Anulada, $matricula->fresh()->estado);
    }

    public function test_reubica_de_un_grupo_cancelado_a_otro_del_mismo_modulo(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $cancelado = Grupo::factory()->create(['estado' => EstadoGrupo::Cancelado]);
        $destino = Grupo::factory()->enConvocatoria()->create(['modulo_id' => $cancelado->modulo_id, 'version' => 2]);
        $otroModulo = Grupo::factory()->enConvocatoria()->create();
        $matricula = Matricula::factory()->create(['grupo_id' => $cancelado->id, 'estado' => EstadoMatricula::Anulada]);

        $this->getJson("/api/v1/matriculas/{$matricula->id}/alternativas")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $destino->id);

        $this->postJson("/api/v1/matriculas/{$matricula->id}/reubicar", ['grupo_id' => $otroModulo->id])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Solo se puede reubicar en un grupo del mismo módulo.');

        $this->postJson("/api/v1/matriculas/{$matricula->id}/reubicar", ['grupo_id' => $destino->id])
            ->assertCreated();

        $this->assertSame(EstadoMatricula::Anulada, $matricula->fresh()->estado);
        $this->assertTrue(Matricula::where('user_id', $matricula->user_id)->where('grupo_id', $destino->id)->exists());
    }

    public function test_busca_estudiantes_y_entrega_opciones_de_inscripcion(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $ana = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE, ['name' => 'Ana María', 'apellidos' => 'Rios']);
        $abierto = Grupo::factory()->enConvocatoria()->create();
        Grupo::factory()->create(['estado' => EstadoGrupo::Planificado]);

        $this->getJson('/api/v1/matriculas/estudiantes?buscar=ana rios')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ana->id);

        $this->getJson('/api/v1/matriculas/estudiantes?buscar=a')
            ->assertJsonValidationErrors(['buscar' => 'Escribe al menos 2 caracteres para buscar.']);

        $this->getJson('/api/v1/matriculas/opciones')
            ->assertOk()
            ->assertJsonCount(1, 'grupos_abiertos')
            ->assertJsonPath('grupos_abiertos.0.id', $abierto->id)
            ->assertJsonPath('grupos_abiertos.0.modulo', $abierto->modulo->nombre);
    }

    public function test_busca_la_persona_por_documento_exacto(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $docente = $this->crearUsuarioConRol(User::ROL_DOCENTE, ['documento' => '7788990']);

        $this->getJson('/api/v1/matriculas/persona?documento=7788990')
            ->assertOk()
            ->assertJsonPath('data.id', $docente->id)
            ->assertJsonPath('data.es_estudiante', false)
            ->assertJsonPath('data.activo', true);

        $this->getJson('/api/v1/matriculas/persona?documento=778899')
            ->assertOk()
            ->assertJsonPath('data', null);

        $this->getJson('/api/v1/matriculas/persona')
            ->assertJsonValidationErrors(['documento' => 'Escribe el documento de la persona.']);
    }

    public function test_la_lista_trae_el_color_y_la_descripcion_del_estado(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Matricula::factory()->create(['crm_lead_id' => 'LEAD-1']);

        $this->getJson('/api/v1/matriculas')
            ->assertOk()
            ->assertJsonPath('data.0.estado_color', EstadoMatricula::Reservada->color())
            ->assertJsonPath('data.0.estado_descripcion', EstadoMatricula::Reservada->descripcion())
            ->assertJsonPath('data.0.crm_lead_id', 'LEAD-1');
    }
}
