<?php

namespace Tests\Feature;

use App\Enums\EstadoComercial;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\Modulo;
use App\Models\Programa;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * API del catalogo: programas y su estructura de modulos (/api/v1/programas).
 */
class ApiProgramasTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    /**
     * @return array<string, array{0: string}>
     */
    public static function rolesSinPermiso(): array
    {
        return [
            'docente' => [User::ROL_DOCENTE],
            'estudiante' => [User::ROL_ESTUDIANTE],
        ];
    }

    #[DataProvider('rolesSinPermiso')]
    public function test_sin_catalogo_gestionar_responde_403(string $rol): void
    {
        $this->actuarComo($rol);
        $programa = Programa::factory()->create();

        $this->getJson('/api/v1/programas')->assertForbidden();
        $this->postJson('/api/v1/programas', $this->datosPrograma())->assertForbidden();
        $this->putJson("/api/v1/programas/{$programa->id}/modulos", ['modulos' => []])->assertForbidden();
        $this->patchJson("/api/v1/programas/{$programa->id}/estado", ['estado_comercial' => 'abierto'])->assertForbidden();
    }

    public function test_sin_sesion_responde_401(): void
    {
        $this->getJson('/api/v1/programas')->assertUnauthorized();
    }

    public function test_lista_con_busqueda_y_filtro_de_estado(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Programa::factory()->create(['codigo' => 'DEV-01', 'nombre' => 'Desarrollo web']);
        Programa::factory()->abierto()->create(['codigo' => 'DEV-02', 'nombre' => 'Desarrollo móvil']);
        Programa::factory()->create(['codigo' => 'ADM-01', 'nombre' => 'Administración']);

        $this->getJson('/api/v1/programas?buscar=desarrollo')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 2);

        $this->getJson('/api/v1/programas?buscar=dev&estado=abierto')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.codigo', 'DEV-02');

        $this->getJson('/api/v1/programas?estado=inventado')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['estado' => 'El estado no es válido.']);
    }

    public function test_crea_el_programa_con_modulos_existentes_y_nuevos_en_orden(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $existente = Modulo::factory()->create();

        $respuesta = $this->postJson('/api/v1/programas', $this->datosPrograma([
            'codigo' => 'prg-01',
            'modulos' => [
                ['codigo' => 'nuevo-1', 'nombre' => 'Nuevo', 'horas' => 20, 'precio' => 300],
                ['id' => $existente->id],
            ],
        ]));

        $respuesta->assertCreated()
            ->assertJsonPath('data.codigo', 'PRG-01')
            ->assertJsonPath('data.estado_comercial', 'borrador')
            ->assertJsonPath('data.cantidad_modulos', 2)
            ->assertJsonPath('data.modulos.0.codigo', 'NUEVO-1')
            ->assertJsonPath('data.modulos.0.orden', 1)
            ->assertJsonPath('data.modulos.1.id', $existente->id)
            ->assertJsonPath('data.modulos.1.orden', 2);
    }

    public function test_valida_el_programa_con_mensajes_en_espanol(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Programa::factory()->create(['codigo' => 'PRG-01']);

        $this->postJson('/api/v1/programas', ['codigo' => 'prg-01', 'nombre' => '', 'precio_contado' => -5])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'codigo' => 'Ya existe un programa con ese código.',
                'nombre' => 'El nombre del programa es obligatorio.',
                'precio_contado' => 'El precio no puede ser negativo.',
            ]);
    }

    public function test_muestra_el_programa_con_sus_modulos_ordenados(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = Programa::factory()->create();
        [$primero, $segundo] = Modulo::factory()->count(2)->create();
        $programa->modulos()->attach($segundo->id, ['orden' => 2]);
        $programa->modulos()->attach($primero->id, ['orden' => 1]);

        $this->getJson("/api/v1/programas/{$programa->id}")
            ->assertOk()
            ->assertJsonPath('data.modulos.0.id', $primero->id)
            ->assertJsonPath('data.modulos.1.id', $segundo->id)
            ->assertJsonPath('data.modulos.0.tiene_inscritos', false)
            ->assertJsonPath('data.transiciones.0.valor', 'abierto');
    }

    public function test_muestra_el_programa_con_sus_cohortes_y_grupos(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = Programa::factory()->create();
        $cohorte = Cohorte::factory()->for($programa)->create(['nombre' => 'Versión 1, marzo 2027']);
        Grupo::factory()->count(2)->create(['cohorte_id' => $cohorte->id]);

        $this->getJson("/api/v1/programas/{$programa->id}")
            ->assertOk()
            ->assertJsonPath('data.estado_color', 'secondary')
            ->assertJsonPath('data.cohortes.0.nombre', 'Versión 1, marzo 2027')
            ->assertJsonPath('data.cohortes.0.estado_etiqueta', 'Planificado')
            ->assertJsonPath('data.cohortes.0.fecha_inicio', '01/03/2027')
            ->assertJsonPath('data.cohortes.0.grupos_count', 2);
    }

    public function test_editar_los_datos_no_toca_los_modulos(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = Programa::factory()->create(['codigo' => 'PRG-01']);
        $modulo = Modulo::factory()->create();
        $programa->modulos()->attach($modulo->id, ['orden' => 1]);

        $this->putJson("/api/v1/programas/{$programa->id}", $this->datosPrograma(['codigo' => 'PRG-01', 'nombre' => 'Renombrado']))
            ->assertOk()
            ->assertJsonPath('data.nombre', 'Renombrado')
            ->assertJsonCount(1, 'data.modulos');
    }

    public function test_la_estructura_agrega_quita_y_reordena_modulos(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = Programa::factory()->create();
        [$a, $b, $c] = Modulo::factory()->count(3)->create();
        $programa->modulos()->attach($a->id, ['orden' => 1]);
        $programa->modulos()->attach($b->id, ['orden' => 2]);

        $this->putJson("/api/v1/programas/{$programa->id}/modulos", ['modulos' => [['id' => $c->id], ['id' => $a->id]]])
            ->assertOk()
            ->assertJsonPath('data.cantidad_modulos', 2)
            ->assertJsonPath('data.modulos.0.id', $c->id)
            ->assertJsonPath('data.modulos.1.id', $a->id);

        $this->assertDatabaseMissing('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $b->id]);
    }

    public function test_la_estructura_rechaza_modulos_repetidos(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = Programa::factory()->create();
        $modulo = Modulo::factory()->create();

        $this->putJson("/api/v1/programas/{$programa->id}/modulos", ['modulos' => [['id' => $modulo->id], ['id' => $modulo->id]]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['modulos.0.id' => 'Hay un módulo repetido en la lista.']);
    }

    /** RN 2.8 */
    public function test_no_se_quita_un_modulo_con_alumnos_inscritos(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = Programa::factory()->create();
        $modulo = Modulo::factory()->create();
        $programa->modulos()->attach($modulo->id, ['orden' => 1]);
        $cohorte = Cohorte::factory()->create(['programa_id' => $programa->id]);
        $grupo = Grupo::factory()->create(['cohorte_id' => $cohorte->id, 'modulo_id' => $modulo->id]);
        Matricula::factory()->create(['grupo_id' => $grupo->id]);

        $this->getJson("/api/v1/programas/{$programa->id}")->assertJsonPath('data.modulos.0.tiene_inscritos', true);

        $this->putJson("/api/v1/programas/{$programa->id}/modulos", ['modulos' => []])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('modulos');

        $this->assertDatabaseHas('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $modulo->id]);
    }

    /** RN 2.5 */
    public function test_no_se_abre_con_la_estructura_incompleta(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = Programa::factory()->create(['cantidad_modulos' => 2]);

        $this->patchJson("/api/v1/programas/{$programa->id}/estado", ['estado_comercial' => 'abierto'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['estado_comercial' => 'No se puede abrir el programa: tiene 0 de 2 módulos asignados. Completa la estructura primero.']);

        $this->assertSame(EstadoComercial::Borrador, $programa->fresh()->estado_comercial);
    }

    public function test_al_abrir_el_programa_se_abren_sus_modulos_en_borrador(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = Programa::factory()->create(['cantidad_modulos' => 1]);
        $modulo = Modulo::factory()->create();
        $programa->modulos()->attach($modulo->id, ['orden' => 1]);

        $this->patchJson("/api/v1/programas/{$programa->id}/estado", ['estado_comercial' => 'abierto'])
            ->assertOk()
            ->assertJsonPath('data.estado_comercial', 'abierto')
            ->assertJsonPath('message', 'Programa ahora en estado Abierto. También se abrieron 1 módulo(s) que estaban en borrador.');

        $this->assertSame(EstadoComercial::Abierto, $modulo->fresh()->estado_comercial);
    }

    public function test_rechaza_una_transicion_de_estado_invalida(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = Programa::factory()->create();

        $this->patchJson("/api/v1/programas/{$programa->id}/estado", ['estado_comercial' => 'cerrado'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['estado_comercial' => 'No se puede pasar de Borrador a Cerrado.']);

        $this->patchJson("/api/v1/programas/{$programa->id}/estado", ['estado_comercial' => 'otro'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['estado_comercial' => 'Estado no válido.']);
    }

    /** RN 2.6 */
    public function test_no_vuelve_a_borrador_si_tiene_cohortes(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = Programa::factory()->abierto()->create();
        Cohorte::factory()->create(['programa_id' => $programa->id]);

        $this->patchJson("/api/v1/programas/{$programa->id}/estado", ['estado_comercial' => 'borrador'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['estado_comercial' => 'No se puede volver a borrador: el programa ya tiene cohortes abiertas.']);
    }

    /**
     * @param  array<string, mixed>  $cambios
     * @return array<string, mixed>
     */
    private function datosPrograma(array $cambios = []): array
    {
        return [
            'codigo' => 'PRG-99',
            'nombre' => 'Programa de prueba',
            'descripcion' => 'Descripción',
            'precio_contado' => 4500,
            ...$cambios,
        ];
    }
}
