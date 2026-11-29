<?php

namespace Tests\Feature;

use App\Actions\Matriculas\InscribirEstudiante;
use App\Enums\EstadoCohorte;
use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Enums\OrigenMatricula;
use App\Exceptions\ReglaDeNegocioException;
use App\Mail\MatriculaCreada;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\Modulo;
use App\Models\Rol;
use App\Models\User;
use Database\Seeders\PermisoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

/**
 * MODULO 4: inscripcion, estados de la matricula y registro de notas.
 */
class MatriculaNotaTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $docente;

    private User $alumno;

    private Rol $rolEstudiante;

    protected function setUp(): void
    {
        parent::setUp();

        $rolAdmin = Rol::create(['nombre' => User::ROL_ADMINISTRADOR]);
        $rolDocente = Rol::create(['nombre' => User::ROL_DOCENTE]);
        $this->rolEstudiante = Rol::create(['nombre' => User::ROL_ESTUDIANTE]);

        $this->admin = User::factory()->create();
        $this->admin->update(['rol_id' => $rolAdmin->id]);

        $this->docente = User::factory()->create();
        $this->docente->update(['rol_id' => $rolDocente->id]);

        $this->alumno = User::factory()->create();
        $this->alumno->update(['rol_id' => $this->rolEstudiante->id]);

        // Matriz RBAC: el administrador necesita matriculas.gestionar para la API.
        $this->seed(PermisoSeeder::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Inscripcion
    |--------------------------------------------------------------------------
    */

    public function test_persona_existente_sin_rol_recibe_el_rol_estudiante(): void
    {
        $sinRol = User::factory()->create();

        $this->inscribirA($sinRol, Grupo::factory()->enConvocatoria()->create())->assertCreated();

        $this->assertTrue($sinRol->fresh()->esEstudiante());
    }

    /** Un usuario tiene un solo rol: un docente no se matricula con su cuenta. */
    public function test_un_docente_no_puede_matricularse_como_estudiante(): void
    {
        $grupo = Grupo::factory()->enConvocatoria()->create();

        $this->inscribirA($this->docente, $grupo)->assertUnprocessable();

        $this->assertFalse($this->docente->fresh()->esEstudiante());
        $this->assertSame(0, Matricula::where('user_id', $this->docente->id)->count());
    }

    public function test_no_se_inscribe_en_un_grupo_planificado(): void
    {
        $grupo = Grupo::factory()->create(); // planificado

        $this->inscribir($grupo)->assertUnprocessable();

        $this->assertSame(0, Matricula::count());
    }

    public function test_se_inscribe_en_un_grupo_en_curso(): void
    {
        $grupo = Grupo::factory()->create(['estado' => EstadoGrupo::EnCurso]);

        $this->inscribir($grupo)->assertCreated();

        $this->assertSame(1, $grupo->matriculas()->count());
    }

    public function test_no_se_inscribe_en_un_grupo_finalizado(): void
    {
        $grupo = Grupo::factory()->create(['estado' => EstadoGrupo::Finalizado]);

        $this->inscribir($grupo)->assertUnprocessable()->assertJsonPath('message', fn ($m) => str_contains($m, 'Finalizado'));

        $this->assertSame(0, Matricula::count());
    }

    public function test_no_se_inscribe_en_una_cohorte_con_todos_sus_modulos_finalizados(): void
    {
        $cohorte = Cohorte::factory()->create(['estado' => EstadoCohorte::EnCurso]);
        Grupo::factory()->create(['cohorte_id' => $cohorte->id, 'estado' => EstadoGrupo::Finalizado]);

        $this->inscribirACohorte($cohorte)->assertUnprocessable();

        $this->assertSame(0, Matricula::count());
    }

    /*
    |--------------------------------------------------------------------------
    | Correo de aviso
    |--------------------------------------------------------------------------
    */

    public function test_a_una_persona_existente_el_correo_no_incluye_contrasena(): void
    {
        Mail::fake();

        $this->inscribir(Grupo::factory()->enConvocatoria()->create());

        Mail::assertSent(MatriculaCreada::class, fn (MatriculaCreada $correo) => $correo->hasTo($this->alumno->email)
            && $correo->passwordTemporal === null);
    }

    public function test_si_falla_el_correo_la_matricula_igual_se_guarda_y_se_avisa_al_admin(): void
    {
        Exceptions::fake();
        Mail::shouldReceive('to')->andThrow(new RuntimeException('Servidor SMTP caido'));
        $grupo = Grupo::factory()->enConvocatoria()->create();

        $this->inscribir($grupo)
            ->assertCreated()->assertJsonPath('message', fn ($m) => str_contains($m, 'No se pudo enviar el correo'));

        $this->assertSame(1, $grupo->matriculas()->count());
        Exceptions::assertReported(fn (RuntimeException $e) => $e->getMessage() === 'Servidor SMTP caido');
    }

    public function test_el_correo_de_matricula_muestra_el_modulo_y_la_contrasena_temporal(): void
    {
        $matricula = Matricula::factory()->create(['user_id' => $this->alumno->id]);

        (new MatriculaCreada($this->alumno, collect([$matricula]), 'Temporal123'))
            ->assertSeeInHtml($matricula->grupo->modulo->nombre)
            ->assertSeeInHtml('Temporal123')
            ->assertSeeInHtml($this->alumno->email);
    }

    public function test_no_se_matricula_dos_veces_en_el_mismo_grupo(): void
    {
        $grupo = Grupo::factory()->enConvocatoria()->create();

        $this->inscribir($grupo)->assertCreated();
        $this->inscribir($grupo)->assertUnprocessable();

        $this->assertSame(1, Matricula::count());
    }

    public function test_no_se_supera_el_cupo_maximo(): void
    {
        $grupo = Grupo::factory()->enConvocatoria()->create(['cupo_minimo' => 1, 'cupo_maximo' => 1]);
        Matricula::factory()->create(['grupo_id' => $grupo->id]);

        $this->inscribir($grupo)->assertUnprocessable()->assertJsonPath('message', fn ($m) => str_contains($m, 'cupo máximo'));
    }

    public function test_el_mismo_lead_del_crm_no_se_inscribe_dos_veces_en_el_mismo_grupo(): void
    {
        $grupo = Grupo::factory()->enConvocatoria()->create();
        Matricula::factory()->create(['crm_lead_id' => 'LEAD-1', 'grupo_id' => $grupo->id]);

        $this->expectException(ReglaDeNegocioException::class);

        (new InscribirEstudiante)->ejecutar(
            ['documento' => $this->alumno->documento],
            collect([$grupo]),
            OrigenMatricula::Api,
            'LEAD-1',
        );
    }

    public function test_por_api_del_crm_la_matricula_nace_activa(): void
    {
        $grupo = Grupo::factory()->enConvocatoria()->create();

        $resultado = (new InscribirEstudiante)->ejecutar(
            ['documento' => $this->alumno->documento],
            collect([$grupo]),
            OrigenMatricula::Api,
            'LEAD-PAGADO',
        );

        $this->assertSame(EstadoMatricula::Activa, $resultado['matriculas']->sole()->estado);
    }

    public function test_la_inscripcion_manual_tambien_nace_activa(): void
    {
        $grupo = Grupo::factory()->enConvocatoria()->create();

        $this->inscribir($grupo)->assertCreated();

        $this->assertSame(EstadoMatricula::Activa, Matricula::sole()->estado);
    }

    /*
    |--------------------------------------------------------------------------
    | Estados de la matricula
    |--------------------------------------------------------------------------
    */

    /*
    |--------------------------------------------------------------------------
    | Notas
    |--------------------------------------------------------------------------
    */

    private function inscribirACohorte(Cohorte $cohorte)
    {
        return $this->inscribirComoAdmin([
            'documento' => $this->alumno->documento,
            'tipo' => 'cohorte',
            'cohorte_id' => $cohorte->id,
            'acepto_requisitos' => '1',
        ]);
    }

    /**
     * Inscripcion manual del administrador por la API (POST /api/v1/inscripciones).
     *
     * @param  array<string, mixed>  $datos
     */
    private function inscribirComoAdmin(array $datos): TestResponse
    {
        Sanctum::actingAs($this->admin);

        return $this->postJson(route('api.v1.inscripciones.store'), $datos);
    }

    private function inscribir(Grupo $grupo)
    {
        return $this->inscribirA($this->alumno, $grupo);
    }

    private function inscribirA(User $persona, Grupo $grupo)
    {
        return $this->inscribirComoAdmin([
            'documento' => $persona->documento,
            'tipo' => 'grupo',
            'grupo_id' => $grupo->id,
            'acepto_requisitos' => '1',
        ]);
    }
}
