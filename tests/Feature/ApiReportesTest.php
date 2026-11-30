<?php

namespace Tests\Feature;

use App\Enums\EstadoCuota;
use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Enums\OrigenMatricula;
use App\Models\Cohorte;
use App\Models\Cuota;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\Pago;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * CU09 - Reportes: GET /api/v1/reportes/{matriculas|pagos|grupos}, en JSON o CSV.
 */
class ApiReportesTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    public function test_sin_permiso_de_analitica_responde_403(): void
    {
        $this->actuarComo(User::ROL_DOCENTE);

        foreach (['opciones', 'matriculas', 'pagos', 'grupos'] as $reporte) {
            $this->getJson("/api/v1/reportes/{$reporte}")->assertForbidden();
        }
    }

    public function test_sin_sesion_responde_401(): void
    {
        $this->getJson('/api/v1/reportes/matriculas')->assertUnauthorized();
    }

    public function test_el_reporte_de_matriculas_filtra_por_cohorte_estado_y_origen(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $cohorte = Cohorte::factory()->create();
        $grupo = Grupo::factory()->create(['cohorte_id' => $cohorte->id]);
        $buscada = Matricula::factory()->activa()->create(['grupo_id' => $grupo->id, 'origen' => OrigenMatricula::Api]);
        Matricula::factory()->create(['grupo_id' => $grupo->id, 'origen' => OrigenMatricula::Api]);
        Matricula::factory()->activa()->create(['origen' => OrigenMatricula::Api]);

        $respuesta = $this->getJson('/api/v1/reportes/matriculas?'.http_build_query([
            'cohorte_id' => $cohorte->id,
            'estado' => EstadoMatricula::Activa->value,
            'origen' => OrigenMatricula::Api->value,
        ]))->assertOk();

        $respuesta->assertJsonCount(1, 'filas')
            ->assertJsonPath('filas.0.estudiante', $buscada->estudiante->nombre_completo)
            ->assertJsonPath('filas.0.programa', $cohorte->programa->nombre)
            ->assertJsonPath('filas.0.estado', 'Activa')
            ->assertJsonPath('filas.0.origen', 'API (CRM)')
            ->assertJsonPath('resumen.0', ['etiqueta' => 'Matrículas', 'valor' => 1, 'tipo' => 'numero']);
    }

    public function test_el_reporte_de_pagos_suma_solo_los_aprobados_del_rango(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Pago::factory()->create(['monto' => 300]);
        Pago::factory()->create(['monto' => 200]);
        Pago::factory()->rechazado()->create(['monto' => 999]);
        Pago::factory()->create(['monto' => 700, 'created_at' => now()->subYear()]);
        Cuota::factory()->create(['monto' => 150, 'fecha_vencimiento' => today()->subDay()]);

        $respuesta = $this->getJson('/api/v1/reportes/pagos?desde='.today()->subMonth()->toDateString())->assertOk();

        $resumen = collect($respuesta->json('resumen'))->pluck('valor', 'etiqueta');
        $respuesta->assertJsonCount(3, 'filas');
        $this->assertEquals(500, $resumen['Total recaudado']);
        $this->assertSame(2, $resumen['Pagos aprobados']);
        $this->assertSame(1, $resumen['Pagos rechazados']);
        $this->assertEquals(150, $resumen['Pendiente en cuotas']);
        $this->assertSame(1, $resumen['Cuotas vencidas']);
        $this->assertDatabaseHas('cuotas', ['estado' => EstadoCuota::Vencida->value]);
    }

    public function test_el_reporte_de_grupos_calcula_inscritos_libres_y_ocupacion(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $grupo = Grupo::factory()->create(['estado' => EstadoGrupo::EnConvocatoria, 'cupo_minimo' => 5, 'cupo_maximo' => 10]);
        Matricula::factory()->count(3)->create(['grupo_id' => $grupo->id]);
        Matricula::factory()->create(['grupo_id' => $grupo->id, 'estado' => EstadoMatricula::Anulada]);
        Grupo::factory()->create(['estado' => EstadoGrupo::Cancelado]);

        $this->getJson('/api/v1/reportes/grupos?estado='.EstadoGrupo::EnConvocatoria->value)
            ->assertOk()
            ->assertJsonCount(1, 'filas')
            ->assertJsonPath('filas.0.programa', 'Módulo suelto')
            ->assertJsonPath('filas.0.inscritos', 3)
            ->assertJsonPath('filas.0.libres', 7)
            ->assertJsonPath('filas.0.ocupacion', 30)
            ->assertJsonPath('resumen.4.valor', 30);
    }

    public function test_el_reporte_se_descarga_en_csv_para_excel(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);
        Pago::factory()->create(['monto' => 1234.5, 'concepto' => 'Matrícula de Programación']);

        $respuesta = $this->get('/api/v1/reportes/pagos?formato=csv')->assertOk();

        $this->assertStringContainsString('text/csv', $respuesta->headers->get('Content-Type'));
        $this->assertStringContainsString('reporte-pagos-'.now()->format('Y-m-d').'.csv', $respuesta->headers->get('Content-Disposition'));
        $contenido = $respuesta->streamedContent();
        $this->assertStringStartsWith("\xEF\xBB\xBF", $contenido);
        $this->assertStringContainsString('Fecha;Estudiante;Documento;Concepto;Tipo;Método;Estado;"Monto (Bs)"', $contenido);
        $this->assertStringContainsString('"Matrícula de Programación";"Pago único"', $contenido);
        $this->assertStringContainsString('1234,50', $contenido);
    }

    public function test_rechaza_filtros_invalidos(): void
    {
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->getJson('/api/v1/reportes/matriculas?desde=2026-05-01&hasta=2026-04-01&estado=inventado')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['hasta', 'estado']);
    }
}
