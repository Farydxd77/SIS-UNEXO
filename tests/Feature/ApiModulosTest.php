<?php

namespace Tests\Feature;

use App\Enums\EstadoComercial;
use App\Models\Grupo;
use App\Models\Modulo;
use App\Models\Programa;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * API del catalogo: modulos (/api/v1/modulos).
 */
class ApiModulosTest extends TestCase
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
        $modulo = Modulo::factory()->create();

        $this->getJson('/api/v1/modulos')->assertForbidden();
        $this->getJson('/api/v1/modulos/opciones')->assertForbidden();
        $this->postJson('/api/v1/modulos', $this->datosModulo())->assertForbidden();
        $this->putJson("/api/v1/modulos/{$modulo->id}", $this->datosModulo())->assertForbidden();
        $this->patchJson("/api/v1/modulos/{$modulo->id}/estado", ['estado_comercial' => 'abierto'])->assertForbidden();
    }

    public function test_lista_con_busqueda_y_filtro_de_estado(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Modulo::factory()->create(['codigo' => 'SQL-01', 'nombre' => 'SQL básico']);
        Modulo::factory()->abierto()->create(['codigo' => 'SQL-02', 'nombre' => 'SQL avanzado']);
        Modulo::factory()->create(['codigo' => 'PHP-01', 'nombre' => 'PHP']);

        $this->getJson('/api/v1/modulos?buscar=sql')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/modulos?buscar=sql&estado=abierto')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.codigo', 'SQL-02');
    }

    public function test_crea_un_modulo_en_borrador_con_codigo_en_mayusculas(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->postJson('/api/v1/modulos', $this->datosModulo(['codigo' => 'sql-01']))
            ->assertCreated()
            ->assertJsonPath('data.codigo', 'SQL-01')
            ->assertJsonPath('data.estado_comercial', 'borrador');
    }

    public function test_con_programa_id_se_agrega_al_final_del_programa(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $programa = Programa::factory()->create();
        $programa->modulos()->attach(Modulo::factory()->create()->id, ['orden' => 1]);

        $id = $this->postJson('/api/v1/modulos', $this->datosModulo(['programa_id' => $programa->id]))
            ->assertCreated()
            ->assertJsonPath('data.programas.0.orden', 2)
            ->json('data.id');

        $this->assertDatabaseHas('programa_modulo', ['programa_id' => $programa->id, 'modulo_id' => $id, 'orden' => 2]);
    }

    public function test_valida_el_modulo_con_mensajes_en_espanol(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Modulo::factory()->create(['codigo' => 'SQL-01']);

        $this->postJson('/api/v1/modulos', ['codigo' => 'sql-01', 'nombre' => '', 'horas' => 0, 'precio' => -1])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'codigo' => 'Ya existe un módulo con ese código.',
                'nombre' => 'El nombre del módulo es obligatorio.',
                'horas' => 'Las horas deben ser mayores que cero.',
                'precio' => 'El precio no puede ser negativo.',
            ]);
    }

    public function test_edita_el_modulo_conservando_su_propio_codigo(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $modulo = Modulo::factory()->create(['codigo' => 'SQL-01']);
        Modulo::factory()->create(['codigo' => 'PHP-01']);

        $this->putJson("/api/v1/modulos/{$modulo->id}", $this->datosModulo(['codigo' => 'SQL-01', 'nombre' => 'SQL renovado']))
            ->assertOk()
            ->assertJsonPath('data.nombre', 'SQL renovado');

        $this->putJson("/api/v1/modulos/{$modulo->id}", $this->datosModulo(['codigo' => 'php-01']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['codigo' => 'Ya existe otro módulo con ese código.']);
    }

    public function test_muestra_el_modulo_con_sus_programas(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $modulo = Modulo::factory()->create();
        $programa = Programa::factory()->create();
        $programa->modulos()->attach($modulo->id, ['orden' => 1]);

        $this->getJson("/api/v1/modulos/{$modulo->id}")
            ->assertOk()
            ->assertJsonPath('data.programas.0.id', $programa->id)
            ->assertJsonPath('data.programas_count', 1);
    }

    public function test_muestra_los_grupos_abiertos_del_modulo(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $modulo = Modulo::factory()->create();
        Grupo::factory()->for($modulo)->create(['version' => 3]);

        $this->getJson("/api/v1/modulos/{$modulo->id}")
            ->assertOk()
            ->assertJsonPath('data.grupos.0.version', 3)
            ->assertJsonPath('data.grupos.0.estado_etiqueta', 'Planificado')
            ->assertJsonPath('data.grupos.0.fecha_inicio', '01/03/2027')
            ->assertJsonPath('data.grupos.0.fecha_fin', '28/03/2027')
            ->assertJsonPath('data.grupos.0.docente', null)
            ->assertJsonPath('data.grupos.0.horario', '');
    }

    public function test_un_modulo_completo_se_abre(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $modulo = Modulo::factory()->create();

        $this->patchJson("/api/v1/modulos/{$modulo->id}/estado", ['estado_comercial' => 'abierto'])
            ->assertOk()
            ->assertJsonPath('data.estado_comercial', 'abierto')
            ->assertJsonPath('message', 'Módulo ahora en estado Abierto.');
    }

    /** RN 2.4 */
    public function test_un_modulo_sin_horas_no_se_abre(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $modulo = Modulo::factory()->create(['horas' => 0]);

        $this->patchJson("/api/v1/modulos/{$modulo->id}/estado", ['estado_comercial' => 'abierto'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['estado_comercial' => 'Para abrir el módulo falta: horas.']);

        $this->assertSame(EstadoComercial::Borrador, $modulo->fresh()->estado_comercial);
    }

    /** RN 2.6 */
    public function test_no_vuelve_a_borrador_si_esta_en_un_programa(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $modulo = Modulo::factory()->abierto()->create();
        Programa::factory()->create()->modulos()->attach($modulo->id, ['orden' => 1]);

        $this->patchJson("/api/v1/modulos/{$modulo->id}/estado", ['estado_comercial' => 'borrador'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['estado_comercial' => 'No se puede volver a borrador: el módulo ya está en programas o tiene grupos abiertos.']);
    }

    /**
     * @param  array<string, mixed>  $cambios
     * @return array<string, mixed>
     */
    private function datosModulo(array $cambios = []): array
    {
        return [
            'codigo' => 'MOD-99',
            'nombre' => 'Módulo de prueba',
            'horas' => 32,
            'precio' => 850,
            'se_oferta_por_separado' => true,
            ...$cambios,
        ];
    }
}
