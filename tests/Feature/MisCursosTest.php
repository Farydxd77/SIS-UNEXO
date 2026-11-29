<?php

namespace Tests\Feature;

use App\Enums\EstadoMatricula;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\Modulo;
use App\Models\Rol;
use App\Models\User;
use Database\Seeders\PermisoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * "Mis cursos": lo que cursa y lo que imparte, filtrado por fechas.
 */
class MisCursosTest extends TestCase
{
    use RefreshDatabase;

    private User $alumno;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-10-05');

        $rol = Rol::create(['nombre' => User::ROL_ESTUDIANTE]);
        $this->alumno = User::factory()->create();
        $this->alumno->update(['rol_id' => $rol->id]);
        $this->seed(PermisoSeeder::class);

        $this->matricular('Módulo En Curso', '2026-09-21', '2026-10-18');
        $this->matricular('Módulo Futuro', '2026-11-02', '2026-11-29');
        $this->matricular('Módulo Pasado', '2026-06-01', '2026-06-28', EstadoMatricula::Finalizada);
    }

    public function test_filtra_en_progreso_futuros_y_pasados_por_fechas(): void
    {
        Sanctum::actingAs($this->alumno);

        // Se mira la lista de la pagina: el cajon lateral tambien nombra los cursos en marcha.
        $this->assertSame(['Módulo En Curso'], $this->nombres(['filtro' => 'en-progreso']));
        $this->assertSame(['Módulo Futuro'], $this->nombres(['filtro' => 'futuros']));
        $this->assertSame(['Módulo Pasado'], $this->nombres(['filtro' => 'pasados']));
    }

    public function test_la_busqueda_filtra_por_nombre(): void
    {
        Sanctum::actingAs($this->alumno);

        $this->assertSame(['Módulo Futuro'], $this->nombres(['buscar' => 'futuro']));
    }

    /**
     * @param  array<string, string>  $consulta
     * @return list<string>
     */
    private function nombres(array $consulta): array
    {
        return collect($this->getJson(route('api.v1.cursos.index', $consulta))
            ->assertOk()
            ->json('cursando'))
            ->pluck('grupo.modulo')
            ->all();
    }

    private function matricular(string $modulo, string $inicio, string $fin, EstadoMatricula $estado = EstadoMatricula::Activa): void
    {
        Matricula::factory()->create([
            'user_id' => $this->alumno->id,
            'estado' => $estado,
            'grupo_id' => Grupo::factory()->create([
                'modulo_id' => Modulo::factory()->create(['nombre' => $modulo])->id,
                'fecha_inicio' => $inicio,
                'fecha_fin' => $fin,
            ])->id,
        ]);
    }
}
