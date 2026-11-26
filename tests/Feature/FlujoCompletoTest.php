<?php

namespace Tests\Feature;

use App\Enums\EstadoCohorte;
use App\Enums\EstadoComercial;
use App\Models\Cohorte;
use App\Models\Programa;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * El recorrido del administrador de punta a punta, tal como lo hace en las
 * pantallas: programa con sus modulos -> abrir -> cohorte -> docentes -> alumno.
 */
class FlujoCompletoTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_administrador_lanza_un_programa_y_inscribe_a_un_alumno_sin_pasos_extra(): void
    {
        Mail::fake();
        Notification::fake();

        $admin = User::factory()->create();
        $admin->roles()->sync([Rol::create(['nombre' => User::ROL_ADMINISTRADOR])->id]);
        $docente = User::factory()->create();
        $docente->roles()->sync([Rol::create(['nombre' => User::ROL_DOCENTE])->id]);
        Rol::create(['nombre' => User::ROL_ESTUDIANTE]);

        $this->actingAs($admin);

        // 1. Una sola pantalla: el programa y dos modulos nuevos, sin escribir la cantidad.
        $this->post(route('programas.store'), [
            'codigo' => 'FLU-01',
            'nombre' => 'Programa de punta a punta',
            'precio_contado' => 1500,
            'modulos_enviados' => '1',
            'modulos' => [
                ['codigo' => 'FLU-M1', 'nombre' => 'Primer módulo', 'horas' => 20, 'precio' => 500],
                ['codigo' => 'FLU-M2', 'nombre' => 'Segundo módulo', 'horas' => 20, 'precio' => 500],
            ],
        ])->assertSessionHasNoErrors();

        $programa = Programa::where('codigo', 'FLU-01')->firstOrFail();
        $this->assertSame(2, $programa->cantidad_modulos);

        // 2. Abrir el programa abre tambien sus modulos.
        $this->patch(route('programas.estado', $programa), ['estado_comercial' => EstadoComercial::Abierto->value])
            ->assertSessionHas('exito');

        // 3. La cohorte genera un grupo por modulo, sin tener que abrir nada mas.
        $this->post(route('cohortes.store'), [
            'programa_id' => $programa->id,
            'nombre' => 'FLU - Versión 1',
            'fecha_inicio' => now()->addMonth()->toDateString(),
            'semanas_por_modulo' => 4,
        ])->assertSessionHasNoErrors();

        $cohorte = Cohorte::where('programa_id', $programa->id)->firstOrFail();
        $this->assertSame(2, $cohorte->grupos()->count());

        // 4. Docente, Meet y horario de todos los grupos, y a convocatoria.
        $fila = fn (int $grupoId): array => [
            'docente_id' => $docente->id,
            // Cada grupo necesita su propia sala.
            'enlace_meet' => "https://meet.google.com/sala-{$grupoId}",
            'horarios' => [['dia_semana' => 1, 'hora_inicio' => '19:00', 'hora_fin' => '21:00']],
        ];

        $this->put(route('cohortes.asignar.guardar', $cohorte), [
            'abrir_convocatoria' => '1',
            'grupos' => $cohorte->grupos()->pluck('id')->mapWithKeys(fn (int $id) => [$id => $fila($id)])->all(),
        ])->assertSessionHasNoErrors()->assertSessionHas('exito');

        $this->assertSame(EstadoCohorte::EnConvocatoria, $cohorte->fresh()->estado);

        // 5. Inscribir a una persona nueva al programa completo.
        $this->post(route('matriculas.store'), [
            'documento' => '88776655',
            'name' => 'Alumna',
            'apellidos' => 'De Prueba',
            'email' => 'alumna@example.com',
            'telefono' => '70000000',
            'tipo' => 'cohorte',
            'cohorte_id' => $cohorte->id,
            'acepto_requisitos' => '1',
        ])->assertSessionHasNoErrors()->assertSessionHas('exito');

        $alumna = User::where('documento', '88776655')->firstOrFail();
        $this->assertSame(2, $alumna->matriculas()->count());
    }
}
