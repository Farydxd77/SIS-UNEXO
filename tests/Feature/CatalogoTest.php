<?php

namespace Tests\Feature;

use App\Enums\EstadoComercial;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\Modulo;
use App\Models\Programa;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * MODULO 2 - Catalogo academico: modulos, programas y su estructura.
 */
class CatalogoTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create();
        $this->admin->roles()->sync([
            Rol::create(['nombre' => User::ROL_ADMINISTRADOR])->id,
        ]);

        $this->actingAs($this->admin);
    }

    /*
    |--------------------------------------------------------------------------
    | Modulos
    |--------------------------------------------------------------------------
    */

    public function test_se_puede_crear_un_modulo_y_nace_en_borrador(): void
    {
        $this->post(route('modulos.store'), [
            'codigo' => 'sql-01',
            'nombre' => 'SQL',
            'descripcion' => 'Consultas relacionales.',
            'requisitos' => 'Nociones de bases de datos',
            'temario' => "1. SELECT\n2. JOINs",
            'horas' => 32,
            'precio' => 850,
            'se_oferta_por_separado' => '1',
        ])->assertRedirect();

        // prepareForValidation pasa el codigo a mayusculas.
        $this->assertDatabaseHas('modulos', [
            'codigo' => 'SQL-01',
            'estado_comercial' => EstadoComercial::Borrador->value,
        ]);
    }

    public function test_un_modulo_creado_desde_la_estructura_se_agrega_al_programa(): void
    {
        $programa = Programa::factory()->create();
        $programa->modulos()->attach(Modulo::factory()->create()->id, ['orden' => 1]);

        $this->get(route('modulos.create', ['programa' => $programa->id]))
            ->assertOk()
            ->assertSee('name="programa_id" value="'.$programa->id.'"', false);

        $this->post(route('modulos.store'), $this->datosModulo(['codigo' => 'NUEVO-01', 'programa_id' => $programa->id]))
            ->assertRedirect(route('programas.edit', $programa));

        $nuevo = Modulo::where('codigo', 'NUEVO-01')->firstOrFail();
        $this->assertDatabaseHas('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $nuevo->id, 'orden' => 2]);
    }

    /** RN 2.1: el codigo de modulo es unico. */
    public function test_el_codigo_de_modulo_es_unico(): void
    {
        Modulo::factory()->create(['codigo' => 'SQL-01']);

        $this->post(route('modulos.store'), $this->datosModulo(['codigo' => 'SQL-01']))
            ->assertSessionHasErrors('codigo');
    }

    /** RN 2.10: horas > 0 y precio >= 0. */
    public function test_rechaza_horas_cero_y_precio_negativo(): void
    {
        $this->post(route('modulos.store'), $this->datosModulo(['horas' => 0]))
            ->assertSessionHasErrors('horas');

        $this->post(route('modulos.store'), $this->datosModulo(['precio' => -1]))
            ->assertSessionHasErrors('precio');
    }

    /** RN 2.4: la descripcion es opcional, no bloquea la apertura. */
    public function test_un_modulo_sin_descripcion_si_se_puede_abrir(): void
    {
        $modulo = Modulo::factory()->create(['descripcion' => null]);

        $this->patch(route('modulos.estado', $modulo), ['estado_comercial' => 'abierto'])
            ->assertSessionHas('exito');

        $this->assertSame(EstadoComercial::Abierto, $modulo->fresh()->estado_comercial);
    }

    /** RN 2.4: el mensaje nombra solo el dato que falta. */
    public function test_un_modulo_sin_horas_no_se_puede_abrir_y_el_mensaje_dice_que_falta(): void
    {
        $modulo = Modulo::factory()->create(['horas' => 0]);

        $this->patch(route('modulos.estado', $modulo), ['estado_comercial' => 'abierto'])
            ->assertSessionHas('error', 'Para abrir el módulo falta: horas.');

        $this->assertSame(EstadoComercial::Borrador, $modulo->fresh()->estado_comercial);
    }

    public function test_un_modulo_completo_si_se_puede_abrir(): void
    {
        $modulo = Modulo::factory()->create(['descripcion' => 'Tiene descripción.']);

        $this->patch(route('modulos.estado', $modulo), ['estado_comercial' => 'abierto'])
            ->assertSessionHas('exito');

        $this->assertSame(EstadoComercial::Abierto, $modulo->fresh()->estado_comercial);
    }

    public function test_no_admite_una_transicion_de_estado_invalida(): void
    {
        $modulo = Modulo::factory()->create(['estado_comercial' => EstadoComercial::Borrador]);

        // borrador -> cerrado no existe en la maquina de estados.
        $this->patch(route('modulos.estado', $modulo), ['estado_comercial' => 'cerrado'])
            ->assertSessionHas('error');

        $this->assertSame(EstadoComercial::Borrador, $modulo->fresh()->estado_comercial);
    }

    /** RN 2.7: no se elimina un modulo con relaciones. */
    public function test_no_se_elimina_un_modulo_que_esta_en_un_programa(): void
    {
        $programa = Programa::factory()->create(['cantidad_modulos' => 1]);
        $modulo = Modulo::factory()->create();
        $programa->modulos()->attach($modulo->id, ['orden' => 1]);

        $this->delete(route('modulos.destroy', $modulo))->assertSessionHas('error');

        $this->assertDatabaseHas('modulos', ['id' => $modulo->id]);
    }

    /*
    |--------------------------------------------------------------------------
    | Programas y estructura
    |--------------------------------------------------------------------------
    */

    public function test_al_crear_un_programa_se_queda_en_su_misma_pantalla(): void
    {
        $this->post(route('programas.store'), [
            'codigo' => 'dae-2025',
            'nombre' => 'Data Analysis Expert',
            'descripcion' => 'Seis módulos de análisis de datos.',
            'cantidad_modulos' => 6,
            'precio_contado' => 4200,
        ])->assertRedirect(route('programas.edit', Programa::where('codigo', 'DAE-2025')->first()));

        $this->assertDatabaseHas('programas', ['codigo' => 'DAE-2025', 'cantidad_modulos' => 6]);
    }

    public function test_al_crear_un_programa_se_asignan_modulos_existentes_y_se_crean_los_nuevos_en_orden(): void
    {
        $existente = Modulo::factory()->create();

        $this->post(route('programas.store'), $this->datosPrograma([
            'cantidad_modulos' => 2,
            'modulos' => [
                ['codigo' => 'nuevo-01', 'nombre' => 'Módulo nuevo', 'horas' => 24, 'precio' => 700],
                ['id' => $existente->id],
            ],
        ]))->assertRedirect(route('programas.edit', Programa::where('codigo', 'PRG-01')->firstOrFail()));

        $programa = Programa::where('codigo', 'PRG-01')->firstOrFail();
        $nuevo = Modulo::where('codigo', 'NUEVO-01')->firstOrFail();

        $this->assertSame(EstadoComercial::Borrador, $nuevo->estado_comercial);
        $this->assertDatabaseHas('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $nuevo->id, 'orden' => 1]);
        $this->assertDatabaseHas('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $existente->id, 'orden' => 2]);
    }

    public function test_al_guardar_el_programa_sus_modulos_quedan_como_en_la_lista_enviada(): void
    {
        $programa = Programa::factory()->create(['codigo' => 'PRG-01', 'cantidad_modulos' => 3]);
        $seQueda = Modulo::factory()->create();
        $seQuita = Modulo::factory()->create();
        $programa->modulos()->attach($seQuita->id, ['orden' => 1]);
        $programa->modulos()->attach($seQueda->id, ['orden' => 2]);

        $this->put(route('programas.update', $programa), $this->datosPrograma([
            'modulos_enviados' => '1',
            'modulos' => [
                ['id' => $seQueda->id],
                ['codigo' => 'NUEVO-01', 'nombre' => 'Módulo nuevo', 'horas' => 24, 'precio' => 700],
            ],
        ]))->assertRedirect(route('programas.edit', $programa));

        $nuevo = Modulo::where('codigo', 'NUEVO-01')->firstOrFail();

        $this->assertDatabaseHas('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $seQueda->id, 'orden' => 1]);
        $this->assertDatabaseHas('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $nuevo->id, 'orden' => 2]);
        $this->assertDatabaseMissing('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $seQuita->id]);
    }

    public function test_actualizar_solo_los_datos_no_toca_los_modulos(): void
    {
        $programa = Programa::factory()->create(['codigo' => 'PRG-01']);
        $modulo = Modulo::factory()->create();
        $programa->modulos()->attach($modulo->id, ['orden' => 1]);

        $this->put(route('programas.update', $programa), $this->datosPrograma(['nombre' => 'Nombre corregido']))
            ->assertRedirect(route('programas.edit', $programa));

        $this->assertSame('Nombre corregido', $programa->fresh()->nombre);
        $this->assertDatabaseHas('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $modulo->id, 'orden' => 1]);
    }

    /** RN 2.8: tampoco desde la pantalla unica se quita un modulo con inscritos. */
    public function test_al_guardar_no_se_quita_un_modulo_con_alumnos_inscritos(): void
    {
        $programa = Programa::factory()->create(['codigo' => 'PRG-01']);
        $modulo = Modulo::factory()->create();
        $programa->modulos()->attach($modulo->id, ['orden' => 1]);

        $cohorte = Cohorte::factory()->create(['programa_id' => $programa->id]);
        $grupo = Grupo::factory()->create(['cohorte_id' => $cohorte->id, 'modulo_id' => $modulo->id]);
        Matricula::factory()->create(['grupo_id' => $grupo->id]);

        $this->put(route('programas.update', $programa), $this->datosPrograma(['modulos_enviados' => '1']))
            ->assertSessionHasErrors('modulos');

        $this->assertDatabaseHas('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $modulo->id]);
    }

    /** RN 2.1: tampoco se duplica el codigo al crear el modulo desde el programa. */
    public function test_no_se_crea_el_programa_si_un_modulo_nuevo_repite_un_codigo(): void
    {
        Modulo::factory()->create(['codigo' => 'SQL-01']);

        $this->post(route('programas.store'), $this->datosPrograma([
            'modulos' => [['codigo' => 'sql-01', 'nombre' => 'SQL', 'horas' => 24, 'precio' => 700]],
        ]))->assertSessionHasErrors('modulos.0.codigo');

        $this->assertDatabaseMissing('programas', ['codigo' => 'PRG-01']);
    }

    public function test_un_modulo_nuevo_incompleto_no_crea_el_programa(): void
    {
        $this->post(route('programas.store'), $this->datosPrograma([
            'modulos' => [['codigo' => 'NUEVO-01', 'nombre' => 'Sin horas ni precio']],
        ]))->assertSessionHasErrors(['modulos.0.horas', 'modulos.0.precio']);

        $this->assertDatabaseMissing('programas', ['codigo' => 'PRG-01']);
        $this->assertDatabaseMissing('modulos', ['codigo' => 'NUEVO-01']);
    }

    public function test_se_agregan_modulos_al_programa_en_orden_creciente(): void
    {
        $programa = Programa::factory()->create(['cantidad_modulos' => 3]);
        $a = Modulo::factory()->create(['nombre' => 'Excel']);
        $b = Modulo::factory()->create(['nombre' => 'Power BI']);

        $this->post(route('programas.modulos.agregar', $programa), ['modulo_id' => $a->id]);
        $this->post(route('programas.modulos.agregar', $programa), ['modulo_id' => $b->id]);

        $this->assertDatabaseHas('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $a->id, 'orden' => 1]);
        $this->assertDatabaseHas('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $b->id, 'orden' => 2]);
    }

    /** RN 2.2: un modulo no se agrega dos veces al mismo programa. */
    public function test_no_se_agrega_el_mismo_modulo_dos_veces(): void
    {
        $programa = Programa::factory()->create(['cantidad_modulos' => 2]);
        $modulo = Modulo::factory()->create();

        $this->post(route('programas.modulos.agregar', $programa), ['modulo_id' => $modulo->id]);
        $this->post(route('programas.modulos.agregar', $programa), ['modulo_id' => $modulo->id])
            ->assertSessionHas('error');

        $this->assertSame(1, $programa->modulos()->count());
    }

    /** RN 2.3: dos modulos no ocupan la misma posicion. */
    public function test_mover_un_modulo_intercambia_el_orden(): void
    {
        $programa = Programa::factory()->create(['cantidad_modulos' => 3]);
        $a = Modulo::factory()->create(['nombre' => 'Primero']);
        $b = Modulo::factory()->create(['nombre' => 'Segundo']);

        $programa->modulos()->attach($a->id, ['orden' => 1]);
        $programa->modulos()->attach($b->id, ['orden' => 2]);

        $this->patch(route('programas.modulos.mover', [$programa, $b]), ['direccion' => 'arriba'])
            ->assertSessionHas('exito');

        $this->assertDatabaseHas('programa_modulo', ['modulo_id' => $b->id, 'orden' => 1]);
        $this->assertDatabaseHas('programa_modulo', ['modulo_id' => $a->id, 'orden' => 2]);
    }

    public function test_quitar_un_modulo_recompacta_el_orden(): void
    {
        $programa = Programa::factory()->create(['cantidad_modulos' => 3]);
        $a = Modulo::factory()->create();
        $b = Modulo::factory()->create();
        $c = Modulo::factory()->create();

        $programa->modulos()->attach($a->id, ['orden' => 1]);
        $programa->modulos()->attach($b->id, ['orden' => 2]);
        $programa->modulos()->attach($c->id, ['orden' => 3]);

        $this->delete(route('programas.modulos.quitar', [$programa, $b]))->assertSessionHas('exito');

        // Sin huecos: el tercero pasa a ser el segundo.
        $this->assertDatabaseHas('programa_modulo', ['modulo_id' => $a->id, 'orden' => 1]);
        $this->assertDatabaseHas('programa_modulo', ['modulo_id' => $c->id, 'orden' => 2]);
        $this->assertDatabaseMissing('programa_modulo', ['modulo_id' => $b->id]);
    }

    /** RN 2.5: un programa NO puede abrirse con la estructura incompleta. */
    public function test_un_programa_con_estructura_incompleta_no_se_puede_abrir(): void
    {
        $programa = Programa::factory()->create([
            'cantidad_modulos' => 6,
            'descripcion' => 'Completa.',
        ]);
        $programa->modulos()->attach(Modulo::factory()->create()->id, ['orden' => 1]);

        $this->patch(route('programas.estado', $programa), ['estado_comercial' => 'abierto'])
            ->assertSessionHas('error');

        $this->assertSame(EstadoComercial::Borrador, $programa->fresh()->estado_comercial);
    }

    public function test_un_programa_con_estructura_completa_si_se_abre(): void
    {
        $programa = Programa::factory()->create([
            'cantidad_modulos' => 2,
            'descripcion' => 'Completa.',
        ]);
        $programa->modulos()->attach(Modulo::factory()->create()->id, ['orden' => 1]);
        $programa->modulos()->attach(Modulo::factory()->create()->id, ['orden' => 2]);

        $this->patch(route('programas.estado', $programa), ['estado_comercial' => 'abierto'])
            ->assertSessionHas('exito');

        $this->assertSame(EstadoComercial::Abierto, $programa->fresh()->estado_comercial);
    }

    public function test_abrir_el_programa_abre_tambien_sus_modulos_en_borrador(): void
    {
        $programa = Programa::factory()->create(['cantidad_modulos' => 1, 'estado_comercial' => EstadoComercial::Borrador]);
        $propio = Modulo::factory()->create(['estado_comercial' => EstadoComercial::Borrador]);
        $ajeno = Modulo::factory()->create(['estado_comercial' => EstadoComercial::Borrador]);
        $programa->modulos()->attach($propio->id, ['orden' => 1]);

        $this->patch(route('programas.estado', $programa), ['estado_comercial' => 'abierto'])
            ->assertSessionHas('exito');

        $this->assertSame(EstadoComercial::Abierto, $propio->fresh()->estado_comercial);
        $this->assertSame(EstadoComercial::Borrador, $ajeno->fresh()->estado_comercial);
    }

    public function test_no_se_abre_el_programa_si_un_modulo_en_borrador_esta_incompleto(): void
    {
        $programa = Programa::factory()->create(['cantidad_modulos' => 1, 'estado_comercial' => EstadoComercial::Borrador]);
        $incompleto = Modulo::factory()->create(['horas' => 0, 'estado_comercial' => EstadoComercial::Borrador]);
        $programa->modulos()->attach($incompleto->id, ['orden' => 1]);

        $this->patch(route('programas.estado', $programa), ['estado_comercial' => 'abierto'])
            ->assertSessionHas('error');

        $this->assertSame(EstadoComercial::Borrador, $programa->fresh()->estado_comercial);
        $this->assertSame(EstadoComercial::Borrador, $incompleto->fresh()->estado_comercial);
    }

    /*
    |--------------------------------------------------------------------------
    | Las pantallas cargan
    |--------------------------------------------------------------------------
    */

    public function test_todas_las_pantallas_del_catalogo_cargan(): void
    {
        $modulo = Modulo::factory()->create(['nombre' => 'Módulo Visible']);
        $programa = Programa::factory()->create(['nombre' => 'Programa Visible', 'cantidad_modulos' => 2]);
        $programa->modulos()->attach($modulo->id, ['orden' => 1]);

        $this->get(route('modulos.index'))->assertOk()->assertSee('Módulo Visible');
        $this->get(route('modulos.create'))->assertOk()->assertSee('Nuevo módulo');
        $this->get(route('modulos.show', $modulo))->assertOk()->assertSee('Módulo Visible');
        $this->get(route('modulos.edit', $modulo))->assertOk()->assertSee('Módulo Visible');

        $this->get(route('programas.index'))->assertOk()->assertSee('Programa Visible');
        $this->get(route('programas.create'))->assertOk()->assertSee('Nuevo programa');
        $this->get(route('programas.show', $programa))->assertOk()->assertSee('Programa Visible');
        $this->get(route('programas.edit', $programa))->assertOk()->assertSee('Programa Visible');
        $this->get(route('programas.edit', $programa))->assertSee('Módulos disponibles');
        $this->get(route('programas.estructura', $programa))->assertRedirect(route('programas.edit', $programa));
    }

    public function test_un_docente_no_entra_al_catalogo(): void
    {
        $docente = User::factory()->create();
        $docente->roles()->sync([Rol::create(['nombre' => User::ROL_DOCENTE])->id]);

        $this->actingAs($docente);

        $this->get(route('modulos.index'))->assertForbidden();
        $this->get(route('programas.index'))->assertForbidden();
    }

    private function datosPrograma(array $cambios = []): array
    {
        return array_merge([
            'codigo' => 'PRG-01',
            'nombre' => 'Programa nuevo',
            'cantidad_modulos' => 1,
            'precio_contado' => 4200,
        ], $cambios);
    }

    private function datosModulo(array $cambios = []): array
    {
        return array_merge([
            'codigo' => 'NEW-01',
            'nombre' => 'Módulo nuevo',
            'descripcion' => 'Una descripción.',
            'horas' => 24,
            'precio' => 700,
            'se_oferta_por_separado' => '1',
        ], $cambios);
    }
}
