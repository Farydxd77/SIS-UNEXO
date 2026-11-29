<?php

namespace Tests\Feature;

use App\Models\MetodoPago;
use App\Models\PlanPago;
use App\Models\User;
use App\Services\ProcesadorPagos;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * Planes de pago: creacion por el administrador, pago de cuotas y cancelacion.
 */
class ApiPlanesPagoTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    private function crearPlan(User $estudiante, float $monto = 1000, int $cuotas = 3): PlanPago
    {
        return app(ProcesadorPagos::class)->crearPlan([
            'user_id' => $estudiante->id,
            'concepto' => 'Diplomado',
            'monto_total' => $monto,
            'cantidad_cuotas' => $cuotas,
            'fecha_inicio' => today()->toDateString(),
        ]);
    }

    public function test_el_administrador_crea_un_plan_y_la_ultima_cuota_ajusta_el_redondeo(): void
    {
        $estudiante = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $respuesta = $this->postJson('/api/v1/pagos/planes', [
            'user_id' => $estudiante->id,
            'concepto' => 'Diplomado en datos',
            'monto_total' => 1000,
            'cantidad_cuotas' => 3,
            'fecha_inicio' => '2026-01-31',
        ])->assertCreated();

        $cuotas = $respuesta->json('data.cuotas');
        $this->assertSame([333.33, 333.33, 333.34], array_column($cuotas, 'monto'));
        $this->assertSame(['2026-01-31', '2026-02-28', '2026-03-31'], array_column($cuotas, 'fecha_vencimiento'));
    }

    public function test_no_se_crea_un_plan_para_quien_no_es_estudiante(): void
    {
        $docente = $this->crearUsuarioConRol(User::ROL_DOCENTE);
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->postJson('/api/v1/pagos/planes', [
            'user_id' => $docente->id,
            'concepto' => 'Plan',
            'monto_total' => 100,
            'cantidad_cuotas' => 2,
            'fecha_inicio' => today()->toDateString(),
        ])->assertJsonValidationErrors(['user_id' => 'El usuario elegido no es un estudiante.']);
    }

    public function test_pagar_todas_las_cuotas_completa_el_plan(): void
    {
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $metodo = MetodoPago::factory()->for($estudiante, 'usuario')->create();
        $plan = $this->crearPlan($estudiante, 500, 2);
        [$primera, $segunda] = $plan->cuotas->all();

        $this->postJson("/api/v1/pagos/cuotas/{$primera->id}/pagar", ['metodo_pago_id' => $metodo->id])
            ->assertCreated()
            ->assertJsonPath('data.estado', 'aprobado');
        $this->assertSame('vigente', $plan->fresh()->estado->value);

        $this->postJson("/api/v1/pagos/cuotas/{$segunda->id}/pagar", ['metodo_pago_id' => $metodo->id])->assertCreated();

        $this->assertSame('completado', $plan->fresh()->estado->value);
        $this->assertSame('pagada', $segunda->fresh()->estado->value);
        $this->getJson('/api/v1/pagos/resumen')
            ->assertJsonPath('total_pagado', 500)
            ->assertJsonPath('total_pendiente', 0)
            ->assertJsonPath('proxima_cuota', null);
    }

    public function test_las_cuotas_se_pagan_en_orden_y_un_rechazo_no_las_marca(): void
    {
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $sinFondos = MetodoPago::factory()->fondosInsuficientes()->for($estudiante, 'usuario')->create();
        $plan = $this->crearPlan($estudiante);
        [$primera, $segunda] = $plan->cuotas->all();

        $this->postJson("/api/v1/pagos/cuotas/{$segunda->id}/pagar", ['metodo_pago_id' => $sinFondos->id])
            ->assertJsonValidationErrors(['cuota' => 'Primero debes pagar la cuota 1.']);

        $this->postJson("/api/v1/pagos/cuotas/{$primera->id}/pagar", ['metodo_pago_id' => $sinFondos->id])
            ->assertCreated()
            ->assertJsonPath('data.estado', 'rechazado');

        $this->assertSame('pendiente', $primera->fresh()->estado->value);
        $this->getJson('/api/v1/pagos/resumen')
            ->assertJsonPath('proxima_cuota.id', $primera->id)
            ->assertJsonPath('total_pendiente', 1000);
    }

    public function test_no_puede_pagar_ni_ver_cuotas_de_otro_estudiante(): void
    {
        $ajeno = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);
        $planAjeno = $this->crearPlan($ajeno);

        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $metodo = MetodoPago::factory()->for($estudiante, 'usuario')->create();

        $this->getJson('/api/v1/pagos/mis-planes')->assertOk()->assertJsonCount(0, 'data');
        $this->postJson("/api/v1/pagos/cuotas/{$planAjeno->cuotas->first()->id}/pagar", ['metodo_pago_id' => $metodo->id])
            ->assertNotFound();
        $this->assertDatabaseCount('pagos', 0);
    }

    public function test_un_plan_cancelado_no_admite_pagos(): void
    {
        $estudiante = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);
        $metodo = MetodoPago::factory()->for($estudiante, 'usuario')->create();
        $plan = $this->crearPlan($estudiante);

        $this->actuarComo(User::ROL_ADMINISTRADOR);
        $this->patchJson("/api/v1/pagos/planes/{$plan->id}/cancelar")->assertOk()->assertJsonPath('data.estado', 'cancelado');
        $this->patchJson("/api/v1/pagos/planes/{$plan->id}/cancelar")
            ->assertJsonValidationErrors(['plan' => 'Solo se pueden cancelar planes vigentes.']);
        $this->getJson("/api/v1/pagos/planes?user_id={$estudiante->id}")->assertJsonCount(1, 'data');

        $this->actingAs($estudiante, 'sanctum');
        $this->postJson("/api/v1/pagos/cuotas/{$plan->cuotas->first()->id}/pagar", ['metodo_pago_id' => $metodo->id])
            ->assertJsonValidationErrors(['cuota' => 'El plan de pagos no está vigente.']);
    }

    public function test_solo_el_administrador_gestiona_planes(): void
    {
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $plan = $this->crearPlan($estudiante);

        $this->getJson('/api/v1/pagos/planes')->assertForbidden();
        $this->postJson('/api/v1/pagos/planes', [])->assertForbidden();
        $this->patchJson("/api/v1/pagos/planes/{$plan->id}/cancelar")->assertForbidden();

        $this->actuarComo(User::ROL_DOCENTE);
        $this->getJson('/api/v1/pagos/mis-planes')->assertForbidden();
    }
}
