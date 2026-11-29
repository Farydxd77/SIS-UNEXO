<?php

namespace Tests\Feature;

use App\Models\Cohorte;
use App\Models\Modulo;
use App\Models\Programa;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * Busqueda global: GET /api/v1/buscar?q= respetando la matriz RBAC.
 */
class ApiBusquedaTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_la_busqueda_valida_el_largo_en_espanol(): void
    {
        $this->actuarComo(User::ROL_ESTUDIANTE);

        $this->getJson('/api/v1/buscar?q=a')
            ->assertUnprocessable()
            ->assertJsonPath('errors.q.0', 'Escribe al menos 2 caracteres para buscar.');

        $this->getJson('/api/v1/buscar')
            ->assertUnprocessable()
            ->assertJsonPath('errors.q.0', 'Escribe algo para buscar.');

        $this->getJson('/api/v1/buscar?q='.str_repeat('x', 101))
            ->assertUnprocessable()
            ->assertJsonPath('errors.q.0', 'La búsqueda no puede superar los 100 caracteres.');
    }

    public function test_sin_sesion_responde_401(): void
    {
        $this->getJson('/api/v1/buscar?q=sql')->assertUnauthorized();
    }

    public function test_el_estudiante_ve_solo_la_oferta_abierta_y_nunca_usuarios(): void
    {
        $this->actuarComo(User::ROL_ESTUDIANTE);
        Programa::factory()->abierto()->create(['nombre' => 'Diplomado en Datos']);
        Programa::factory()->create(['nombre' => 'Datos en borrador']);
        Modulo::factory()->abierto()->create(['nombre' => 'Bases de datos']);
        $this->crearUsuarioConRol(User::ROL_DOCENTE, ['name' => 'Datos', 'email' => 'datos@unexo.test']);

        $grupos = collect($this->getJson('/api/v1/buscar?q=datos')->assertOk()->json('grupos'))->keyBy('tipo');

        $this->assertEqualsCanonicalizing(['programa', 'modulo'], $grupos->keys()->all());
        $this->assertSame(['Diplomado en Datos'], collect($grupos['programa']['resultados'])->pluck('titulo')->all());
        $this->assertSame('/oferta', $grupos['programa']['resultados'][0]['ruta']);
        $this->assertSame('modulo', $grupos['modulo']['resultados'][0]['tipo']);
    }

    public function test_el_admin_encuentra_usuarios_programas_y_cohortes_con_su_ruta(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $ana = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE, ['name' => 'Ana', 'apellidos' => 'Quispe', 'email' => 'ana.quispe@unexo.test']);
        $programa = Programa::factory()->create(['nombre' => 'Diplomado Quispe']);
        $cohorte = Cohorte::factory()->create(['programa_id' => $programa->id]);

        $grupos = collect($this->getJson('/api/v1/buscar?q=quispe')->assertOk()->json('grupos'))->keyBy('tipo');

        $usuario = $grupos['usuario']['resultados'][0];
        $this->assertSame($ana->nombre_completo, $usuario['titulo']);
        $this->assertSame('/usuarios?buscar=ana.quispe%40unexo.test', $usuario['ruta']);
        $this->assertSame("/catalogo/programas/{$programa->id}", $grupos['programa']['resultados'][0]['ruta']);
        $this->assertSame("/cohortes/{$cohorte->id}", $grupos['cohorte']['resultados'][0]['ruta']);
    }

    public function test_los_comodines_de_like_se_buscan_literalmente(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Programa::factory()->create(['nombre' => 'Programa cualquiera']);

        $this->getJson('/api/v1/buscar?q=%25%25')
            ->assertOk()
            ->assertJsonPath('total', 0);
    }
}
